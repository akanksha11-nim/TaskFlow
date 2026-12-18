const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const Task = require("../models/Task");
const taskRoutes = require("../routes/taskRoutes");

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
  const app = express();
  app.use(express.json());
  app.use("/api/tasks", taskRoutes);

  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();

  try {
    await run(`http://127.0.0.1:${port}/api/tasks`);
  } finally {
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

const createToken = (id = "507f1f77bcf86cd799439011") => (
  jwt.sign({ id }, process.env.JWT_SECRET)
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
