const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");

const withAuthSecret = (run) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret";

  try {
    run();
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
};

const responseMock = () => {
  const response = {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  return response;
};

test("auth middleware rejects requests without a bearer token", () => {
  const response = responseMock();
  let nextCalled = false;

  authMiddleware({ headers: {} }, response, () => {
    nextCalled = true;
  });

  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("auth middleware rejects invalid JWTs", () => {
  withAuthSecret(() => {
    const response = responseMock();
    let nextCalled = false;

    authMiddleware({
      headers: { authorization: "Bearer not-a-valid-token" }
    }, response, () => {
      nextCalled = true;
    });

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
  });
});

test("auth middleware attaches the verified user ID", () => {
  withAuthSecret(() => {
    const token = jwt.sign({ id: "507f1f77bcf86cd799439011" }, "test-secret");
    const request = {
      headers: { authorization: `Bearer ${token}` }
    };
    const response = responseMock();
    let nextCalled = false;

    authMiddleware(request, response, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(request.user, { id: "507f1f77bcf86cd799439011" });
    assert.equal(response.statusCode, null);
  });
});
