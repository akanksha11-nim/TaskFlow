const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const test = require("node:test");
const bcrypt = require("bcryptjs");
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authRoutes = require("../routes/authRoutes");
const jwtConfig = require("../config/jwt");
const loginRateLimiter = require("../middleware/loginRateLimiter");
const errorMiddleware = require("../middleware/errorMiddleware");

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "auth-routes-test-secret";

test.after(() => {
  if (originalJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalJwtSecret;
  }
});

const withAuthServer = async (run, host = "127.0.0.1") => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", authRoutes);
  app.use(errorMiddleware);

  const server = createServer(app);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, host, resolve);
  });

  const { port } = server.address();

  try {
    await run(`http://${host}:${port}/api/auth`);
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
        password: "Short1!"
      });
      assert.equal(shortPassword.status, 400);

      const malformedEmail = await postJson(`${baseUrl}/register`, {
        name: "Ada",
        email: "not-an-email",
        password: "StrongPass1!"
      });
      assert.equal(malformedEmail.status, 400);

      const weakPassword = await postJson(`${baseUrl}/register`, {
        name: "Ada",
        email: "ada@example.com",
        password: "alllowercase123"
      });
      assert.equal(weakPassword.status, 400);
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
        password: "StrongPass1!"
      });
      const body = await response.json();

      assert.equal(response.status, 201);
      assert.equal(createdUser.name, "Ada");
      assert.equal(createdUser.email, "ada@example.com");
      assert.notEqual(createdUser.password, "StrongPass1!");
      assert.equal(
        await bcrypt.compare("StrongPass1!", createdUser.password),
        true
      );
      assert.equal(
        jwt.verify(body.token, process.env.JWT_SECRET).id,
        createdUser._id
      );
      const claims = jwt.verify(body.token, process.env.JWT_SECRET);
      assert.equal(claims.iss, jwtConfig.issuer);
      assert.equal(claims.aud, jwtConfig.audience);
      assert.ok(claims.exp - claims.iat <= 60 * 60);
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
        password: "StrongPass1!"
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
      const claims = jwt.verify(body.token, process.env.JWT_SECRET);
      assert.equal(claims.id, user._id);
      assert.equal(claims.iss, jwtConfig.issuer);
      assert.equal(claims.aud, jwtConfig.audience);
      assert.ok(claims.exp - claims.iat <= 60 * 60);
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

test("login is rate limited after ten attempts and returns standard headers", async () => {
  const originalFindOne = User.findOne;
  User.findOne = async () => null;
  await loginRateLimiter.resetKey("127.0.0.1");
  await loginRateLimiter.resetKey("127.0.0.2");

  try {
    await withAuthServer(async (baseUrl) => {
      let response;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        response = await postJson(`${baseUrl}/login`, {
          email: "ada@example.com",
          password: "wrong-password"
        });
        assert.equal(response.status, 401);
      }

      response = await postJson(`${baseUrl}/login`, {
        email: "ada@example.com",
        password: "wrong-password"
      });

      assert.equal(response.status, 429);
      assert.equal(
        (await response.json()).message,
        "Too many login attempts. Please try again later."
      );
      assert.equal(response.headers.get("ratelimit-limit"), "10");
      assert.equal(response.headers.get("x-ratelimit-limit"), null);
    }, "127.0.0.2");
  } finally {
    User.findOne = originalFindOne;
  }
});
