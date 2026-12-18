const assert = require("node:assert/strict");
const test = require("node:test");
const ApiError = require("../utils/ApiError");
const errorMiddleware = require("../middleware/errorMiddleware");

const responseMock = () => ({
  headersSent: false,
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
});

test("central handler preserves intentional ApiError statuses", () => {
  const response = responseMock();

  errorMiddleware(
    new ApiError(404, "Task not found"),
    {},
    response,
    () => {}
  );

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, { message: "Task not found" });
});

test("central handler maps duplicate email key errors to 409", () => {
  const response = responseMock();

  errorMiddleware(
    { code: 11000, keyPattern: { email: 1 } },
    {},
    response,
    () => {}
  );

  assert.equal(response.statusCode, 409);
  assert.equal(response.body.message, "Email is already registered");
});

test("central handler maps Mongoose validation errors to 400", () => {
  const response = responseMock();

  errorMiddleware(
    { name: "ValidationError", message: "Task title is required" },
    {},
    response,
    () => {}
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Task title is required");
});

test("central handler maps Mongoose cast errors to 400", () => {
  const response = responseMock();

  errorMiddleware(
    { name: "CastError", message: "Cast to ObjectId failed" },
    {},
    response,
    () => {}
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Cast to ObjectId failed");
});

test("central handler hides unexpected internal errors", () => {
  const response = responseMock();

  errorMiddleware(
    new Error("database credentials or stack details"),
    {},
    response,
    () => {}
  );

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    message: "An unexpected error occurred"
  });
});
