const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const bcrypt = require("bcryptjs");
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authRoutes = require("../routes/authRoutes");

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "auth-routes-test-secret";

test.after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

const withAuthServer = async (run) => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);

  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();

  try {
    await run(`http://127.0.0.1:${port}/api/auth`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
};

const postJson = (url, body) => fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

test("registration rejects missing fields and short passwords", async () => {
  const originalFindOne = User.findOne;

  try {
    await withAuthServer(async (baseUrl) => {
      const missingFields = await postJson(`${baseUrl}/register`, {
        name: "Ada"
      });
      assert.equal(missingFields.status, 400);

      const shortPassword = await postJson(`${baseUrl}/register`, {
        name: "Ada",
        email: "ada@example.com",
        password: "short"
      });
      assert.equal(shortPassword.status, 400);
    });
  } finally {
    User.findOne = originalFindOne;
  }
});

test("registration normalizes email, hashes the password, and returns a JWT", async () => {
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  let createdUser;

  User.findOne = async (query) => {
    assert.equal(query.email, "ada@example.com");
    return null;
  };
  User.create = async (fields) => {
    createdUser = {
      _id: "507f1f77bcf86cd799439011",
      ...fields
    };
    return createdUser;
  };

  try {
    await withAuthServer(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/register`, {
        name: " Ada ",
        email: " ADA@example.com ",
        password: "long-enough-password"
      });
      const body = await response.json();

      assert.equal(response.status, 201);
      assert.equal(createdUser.name, "Ada");
      assert.equal(createdUser.email, "ada@example.com");
      assert.notEqual(createdUser.password, "long-enough-password");
      assert.equal(
        await bcrypt.compare("long-enough-password", createdUser.password),
        true
      );
      assert.equal(
        jwt.verify(body.token, process.env.JWT_SECRET).id,
        createdUser._id
      );
      assert.deepEqual(body.user, {
        id: createdUser._id,
        name: "Ada",
        email: "ada@example.com"
      });
    });
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
  }
});

test("registration rejects an already-registered normalized email", async () => {
  const originalFindOne = User.findOne;
  User.findOne = async () => ({ _id: "existing-user" });

  try {
    await withAuthServer(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/register`, {
        name: "Ada",
        email: " ADA@example.com ",
        password: "long-enough-password"
      });

      assert.equal(response.status, 409);
      assert.equal((await response.json()).message, "Email is already registered");
    });
  } finally {
    User.findOne = originalFindOne;
  }
});

test("login normalizes email and rejects an incorrect password", async () => {
  const originalFindOne = User.findOne;
  const passwordHash = await bcrypt.hash("correct-password", 4);
  User.findOne = async (query) => {
    assert.equal(query.email, "ada@example.com");
    return {
      _id: "507f1f77bcf86cd799439011",
      name: "Ada",
      email: "ada@example.com",
      password: passwordHash
    };
  };

  try {
    await withAuthServer(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/login`, {
        email: " ADA@example.com ",
        password: "incorrect-password"
      });

      assert.equal(response.status, 401);
      assert.equal((await response.json()).message, "Invalid email or password");
    });
  } finally {
    User.findOne = originalFindOne;
  }
});

test("login accepts the correct password and returns a JWT", async () => {
  const originalFindOne = User.findOne;
  const passwordHash = await bcrypt.hash("correct-password", 4);
  const user = {
    _id: "507f1f77bcf86cd799439011",
    name: "Ada",
    email: "ada@example.com",
    password: passwordHash
  };
  User.findOne = async () => user;

  try {
    await withAuthServer(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/login`, {
        email: user.email,
        password: "correct-password"
      });
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(jwt.verify(body.token, process.env.JWT_SECRET).id, user._id);
      assert.deepEqual(body.user, {
        id: user._id,
        name: user.name,
        email: user.email
      });
    });
  } finally {
    User.findOne = originalFindOne;
  }
});
