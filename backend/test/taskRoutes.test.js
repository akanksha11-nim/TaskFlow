const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const Task = require("../models/Task");
const User = require("../models/User");
const taskRoutes = require("../routes/taskRoutes");
const jwtConfig = require("../config/jwt");
const errorMiddleware = require("../middleware/errorMiddleware");

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "task-routes-test-secret";

test.after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

const withTaskServer = async (run) => {
  const originalFindById = User.findById;
  User.findById = async (id) => ({ _id: id });
  const app = express();
  app.use(express.json());
  app.use("/api/tasks", taskRoutes);
  app.use(errorMiddleware);

  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();

  try {
    await run(`http://127.0.0.1:${port}/api/tasks`);
  } finally {
    User.findById = originalFindById;
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
};

const postTask = (url, token, body) => fetch(url, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  },
  body: JSON.stringify(body)
});

const putTask = (url, token, id, body) => fetch(`${url}/${id}`, {
  method: "PUT",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  },
  body: JSON.stringify(body)
});

const createToken = (id = "507f1f77bcf86cd799439011") => (
  jwt.sign({ id }, process.env.JWT_SECRET, {
    algorithm: jwtConfig.algorithm,
    audience: jwtConfig.audience,
    expiresIn: jwtConfig.expiresIn,
    issuer: jwtConfig.issuer
  })
);

test("task creation trims title and assigns the authenticated owner", async () => {
  const originalCreate = Task.create;
  let createdTask;
  Task.create = async (fields) => {
    createdTask = { _id: "507f1f77bcf86cd799439012", ...fields };
    return createdTask;
  };

  try {
    await withTaskServer(async (baseUrl) => {
      const response = await postTask(baseUrl, createToken(), {
        title: "  Write tests  "
      });

      assert.equal(response.status, 201);
      assert.equal(createdTask.title, "Write tests");
      assert.equal(createdTask.user, "507f1f77bcf86cd799439011");
    });
  } finally {
    Task.create = originalCreate;
  }
});

test("creating a completed task records a server completion timestamp", async () => {
  const originalCreate = Task.create;
  let createdTask;
  Task.create = async (fields) => {
    createdTask = fields;
    return fields;
  };
  const beforeRequest = new Date();

  try {
    await withTaskServer(async (baseUrl) => {
      const response = await postTask(baseUrl, createToken(), {
        title: "Already finished",
        status: "Completed"
      });

      const afterRequest = new Date();
      assert.equal(response.status, 201);
      assert.ok(createdTask.completedAt instanceof Date);
      assert.ok(createdTask.completedAt >= beforeRequest);
      assert.ok(createdTask.completedAt <= afterRequest);
    });
  } finally {
    Task.create = originalCreate;
  }
});

test("task creation rejects a whitespace-only title", async () => {
  const originalCreate = Task.create;
  let createCalled = false;
  Task.create = async () => {
    createCalled = true;
  };

  try {
    await withTaskServer(async (baseUrl) => {
      const response = await postTask(baseUrl, createToken(), {
        title: "   "
      });

      assert.equal(response.status, 400);
      assert.equal(createCalled, false);
    });
  } finally {
    Task.create = originalCreate;
  }
});

test("task creation rejects invalid types and field length violations", async () => {
  await withTaskServer(async (baseUrl) => {
    const token = createToken();
    const invalidTitle = await postTask(baseUrl, token, {
      title: 123
    });
    assert.equal(invalidTitle.status, 400);

    const longDescription = await postTask(baseUrl, token, {
      title: "Valid title",
      description: "a".repeat(2001)
    });
    assert.equal(longDescription.status, 400);

    const invalidPriority = await postTask(baseUrl, token, {
      title: "Valid title",
      priority: "Urgent"
    });
    assert.equal(invalidPriority.status, 400);

    const invalidStatus = await postTask(baseUrl, token, {
      title: "Valid title",
      status: "Blocked"
    });
    assert.equal(invalidStatus.status, 400);
  });
});

test("task lookup scopes queries to the authenticated user", async () => {
  const originalFindOne = Task.findOne;
  let query;
  Task.findOne = async (filter) => {
    query = filter;
    return null;
  };

  try {
    await withTaskServer(async (baseUrl) => {
      const response = await fetch(
        `${baseUrl}/507f1f77bcf86cd799439012`,
        { headers: { Authorization: `Bearer ${createToken()}` } }
      );

      assert.equal(response.status, 404);
      assert.deepEqual(query, {
        _id: "507f1f77bcf86cd799439012",
        user: "507f1f77bcf86cd799439011"
      });
    });
  } finally {
    Task.findOne = originalFindOne;
  }
});

test("transitioning a task to completed sets completedAt and scopes the update", async () => {
  const originalFindOne = Task.findOne;
  const originalFindOneAndUpdate = Task.findOneAndUpdate;
  let lookup;
  let update;
  let options;
  Task.findOne = async (query) => {
    lookup = query;
    return { status: "Pending" };
  };
  Task.findOneAndUpdate = async (query, updates, updateOptions) => {
    update = { query, updates };
    options = updateOptions;
    return { ...updates };
  };

  try {
    await withTaskServer(async (baseUrl) => {
      const beforeRequest = new Date();
      const response = await putTask(
        baseUrl,
        createToken(),
        "507f1f77bcf86cd799439012",
        { status: "Completed" }
      );
      const afterRequest = new Date();

      assert.equal(response.status, 200);
      assert.deepEqual(lookup, {
        _id: "507f1f77bcf86cd799439012",
        user: "507f1f77bcf86cd799439011"
      });
      assert.deepEqual(update.query, lookup);
      assert.equal(update.updates.status, "Completed");
      assert.ok(update.updates.completedAt instanceof Date);
      assert.ok(update.updates.completedAt >= beforeRequest);
      assert.ok(update.updates.completedAt <= afterRequest);
      assert.equal(options.runValidators, true);
    });
  } finally {
    Task.findOne = originalFindOne;
    Task.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("reopening a completed task clears completedAt", async () => {
  const originalFindOne = Task.findOne;
  const originalFindOneAndUpdate = Task.findOneAndUpdate;
  let updates;
  Task.findOne = async () => ({
    status: "Completed",
    completedAt: new Date("2026-01-01T10:00:00.000Z")
  });
  Task.findOneAndUpdate = async (_query, nextUpdates) => {
    updates = nextUpdates;
    return nextUpdates;
  };

  try {
    await withTaskServer(async (baseUrl) => {
      const response = await putTask(
        baseUrl,
        createToken(),
        "507f1f77bcf86cd799439012",
        { status: "Pending" }
      );

      assert.equal(response.status, 200);
      assert.equal(updates.status, "Pending");
      assert.equal(updates.completedAt, null);
    });
  } finally {
    Task.findOne = originalFindOne;
    Task.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("editing an already completed task without a status change preserves its timestamp", async () => {
  const originalFindOne = Task.findOne;
  const originalFindOneAndUpdate = Task.findOneAndUpdate;
  let updates;
  let lookupCalled = false;
  Task.findOne = async () => {
    lookupCalled = true;
    return { status: "Completed" };
  };
  Task.findOneAndUpdate = async (_query, nextUpdates) => {
    updates = nextUpdates;
    return nextUpdates;
  };

  try {
    await withTaskServer(async (baseUrl) => {
      const response = await putTask(
        baseUrl,
        createToken(),
        "507f1f77bcf86cd799439012",
        { title: "Updated title" }
      );

      assert.equal(response.status, 200);
      assert.equal(updates.title, "Updated title");
      assert.equal(Object.hasOwn(updates, "completedAt"), false);
      assert.equal(lookupCalled, false);
    });
  } finally {
    Task.findOne = originalFindOne;
    Task.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
