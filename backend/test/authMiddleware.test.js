const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");
const User = require("../models/User");
const jwtConfig = require("../config/jwt");

const withAuthSecret = async (run) => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret";

  try {
    await run();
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

test("auth middleware rejects requests without a bearer token", async () => {
  const response = responseMock();
  let nextCalled = false;

  await authMiddleware({ headers: {} }, response, () => {
    nextCalled = true;
  });

  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("auth middleware rejects invalid JWTs", async () => {
  await withAuthSecret(async () => {
    const response = responseMock();
    let nextCalled = false;

    await authMiddleware({
      headers: { authorization: "Bearer not-a-valid-token" }
    }, response, () => {
      nextCalled = true;
    });

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
  });
});

test("auth middleware attaches the verified ID when the user exists", async () => {
  await withAuthSecret(async () => {
    const originalFindById = User.findById;
    User.findById = async (id) => ({ _id: id });
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439011" },
      "test-secret",
      {
        algorithm: jwtConfig.algorithm,
        audience: jwtConfig.audience,
        expiresIn: jwtConfig.expiresIn,
        issuer: jwtConfig.issuer
      }
    );
    const request = {
      headers: { authorization: `Bearer ${token}` }
    };
    const response = responseMock();
    let nextCalled = false;

    try {
      await authMiddleware(request, response, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true);
      assert.deepEqual(request.user, { id: "507f1f77bcf86cd799439011" });
      assert.equal(response.statusCode, null);
    } finally {
      User.findById = originalFindById;
    }
  });
});

test("auth middleware rejects tokens without the required claims", async () => {
  await withAuthSecret(async () => {
    const token = jwt.sign({ id: "507f1f77bcf86cd799439011" }, "test-secret");
    const response = responseMock();
    let nextCalled = false;

    await authMiddleware({
      headers: { authorization: `Bearer ${token}` }
    }, response, () => {
      nextCalled = true;
    });

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
  });
});

test("auth middleware rejects expired tokens", async () => {
  await withAuthSecret(async () => {
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439011" },
      "test-secret",
      {
        algorithm: jwtConfig.algorithm,
        audience: jwtConfig.audience,
        expiresIn: -1,
        issuer: jwtConfig.issuer
      }
    );
    const response = responseMock();
    let nextCalled = false;

    await authMiddleware({
      headers: { authorization: `Bearer ${token}` }
    }, response, () => {
      nextCalled = true;
    });

    assert.equal(response.statusCode, 401);
    assert.equal(nextCalled, false);
  });
});

test("auth middleware rejects malformed user IDs before database lookup", async () => {
  await withAuthSecret(async () => {
    const originalFindById = User.findById;
    let lookupCalled = false;
    User.findById = async () => {
      lookupCalled = true;
      return null;
    };
    const token = jwt.sign(
      { id: "not-an-object-id" },
      "test-secret",
      {
        algorithm: jwtConfig.algorithm,
        audience: jwtConfig.audience,
        expiresIn: jwtConfig.expiresIn,
        issuer: jwtConfig.issuer
      }
    );
    const response = responseMock();

    try {
      await authMiddleware({
        headers: { authorization: `Bearer ${token}` }
      }, response, () => {});

      assert.equal(response.statusCode, 401);
      assert.equal(lookupCalled, false);
    } finally {
      User.findById = originalFindById;
    }
  });
});

test("auth middleware rejects tokens for users that no longer exist", async () => {
  await withAuthSecret(async () => {
    const originalFindById = User.findById;
    User.findById = async () => null;
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439011" },
      "test-secret",
      {
        algorithm: jwtConfig.algorithm,
        audience: jwtConfig.audience,
        expiresIn: jwtConfig.expiresIn,
        issuer: jwtConfig.issuer
      }
    );
    const response = responseMock();
    let nextCalled = false;

    try {
      await authMiddleware({
        headers: { authorization: `Bearer ${token}` }
      }, response, () => {
        nextCalled = true;
      });

      assert.equal(response.statusCode, 401);
      assert.equal(nextCalled, false);
    } finally {
      User.findById = originalFindById;
    }
  });
});
