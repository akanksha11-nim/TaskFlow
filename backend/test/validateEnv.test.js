const assert = require("node:assert/strict");
const test = require("node:test");
const validateEnv = require("../config/validateEnv");

const validEnv = {
  PORT: "5000",
  MONGO_URI: "mongodb+srv://user:pass@example.mongodb.net/taskflow",
  JWT_SECRET: "a-secure-test-secret-with-at-least-32-chars",
  CORS_ORIGINS: "https://taskflow.example, http://localhost:5173",
  NODE_ENV: "production"
};

test("validates and returns server settings", () => {
  assert.deepEqual(validateEnv(validEnv), {
    port: 5000,
    mongoUri: validEnv.MONGO_URI,
    jwtSecret: validEnv.JWT_SECRET,
    corsOrigins: ["https://taskflow.example", "http://localhost:5173"]
  });
});

test("defaults the port and local development CORS origin", () => {
  const { PORT, CORS_ORIGINS, NODE_ENV, ...required } = validEnv;

  assert.deepEqual(validateEnv(required), {
    port: 5000,
    mongoUri: required.MONGO_URI,
    jwtSecret: required.JWT_SECRET,
    corsOrigins: ["http://localhost:5173"]
  });
});

test("rejects invalid ports", () => {
  assert.throws(
    () => validateEnv({ ...validEnv, PORT: "70000" }),
    /PORT must be an integer between 1 and 65535/
  );
  assert.throws(
    () => validateEnv({ ...validEnv, PORT: "5000abc" }),
    /PORT must be an integer between 1 and 65535/
  );
});

test("rejects malformed or unsupported MongoDB URIs", () => {
  assert.throws(
    () => validateEnv({ ...validEnv, MONGO_URI: "https://db.example" }),
    /MONGO_URI must use mongodb:\/\//
  );
  assert.throws(
    () => validateEnv({ ...validEnv, MONGO_URI: "mongodb://" }),
    /MONGO_URI must include a host/
  );
});

test("requires a 32-character JWT secret", () => {
  assert.throws(
    () => validateEnv({ ...validEnv, JWT_SECRET: "too-short" }),
    /JWT_SECRET must contain at least 32 characters/
  );
});

test("requires explicit CORS origins in production", () => {
  assert.throws(
    () => validateEnv({ ...validEnv, CORS_ORIGINS: "" }),
    /CORS_ORIGINS must be configured in production/
  );
});

test("rejects non-origin CORS values and deduplicates valid origins", () => {
  assert.throws(
    () => validateEnv({ ...validEnv, CORS_ORIGINS: "https://site.example/path" }),
    /CORS_ORIGINS must contain valid HTTP\(S\) origins/
  );

  assert.deepEqual(
    validateEnv({
      ...validEnv,
      CORS_ORIGINS: "https://taskflow.example,https://taskflow.example"
    }).corsOrigins,
    ["https://taskflow.example"]
  );
});
