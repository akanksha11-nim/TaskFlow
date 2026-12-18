const assert = require("node:assert/strict");
const test = require("node:test");
const Task = require("../models/Task");
const User = require("../models/User");

test("User requires name, email, and password", async () => {
  await assert.rejects(new User({}).validate(), (error) => {
    assert.deepEqual(
      Object.keys(error.errors).sort(),
      ["email", "name", "password"]
    );
    return true;
  });
});

test("User normalizes email by trimming and lowercasing", async () => {
  const user = new User({
    name: "Ada",
    email: "  ADA@example.com ",
    password: "hashed-password"
  });

  await user.validate();
  assert.equal(user.email, "ada@example.com");
});

test("User rejects malformed and overlong email values", async () => {
  const malformed = new User({
    name: "Ada",
    email: "not-an-email",
    password: "hashed-password"
  });

  await assert.rejects(malformed.validate(), (error) => (
    Boolean(error.errors.email)
  ));

  const overlong = new User({
    name: "Ada",
    email: `${"a".repeat(245)}@example.com`,
    password: "hashed-password"
  });

  await assert.rejects(overlong.validate(), (error) => (
    Boolean(error.errors.email)
  ));
});

test("Task requires an owner and title", async () => {
  await assert.rejects(new Task({}).validate(), (error) => {
    assert.ok(error.errors.user);
    assert.ok(error.errors.title);
    return true;
  });
});

test("Task rejects priorities and statuses outside the supported enums", async () => {
  const task = new Task({
    user: "507f1f77bcf86cd799439011",
    title: "Plan project",
    priority: "Urgent",
    status: "Blocked"
  });

  await assert.rejects(task.validate(), (error) => {
    assert.ok(error.errors.priority);
    assert.ok(error.errors.status);
    return true;
  });
});

test("Task defaults priority, status, and due date", async () => {
  const task = new Task({
    user: "507f1f77bcf86cd799439011",
    title: "Plan project"
  });

  await task.validate();
  assert.equal(task.priority, "Medium");
  assert.equal(task.status, "Pending");
  assert.equal(task.dueDate, null);
});

test("Task rejects title and description length violations", async () => {
  const longTitle = new Task({
    user: "507f1f77bcf86cd799439011",
    title: "a".repeat(121)
  });

  await assert.rejects(longTitle.validate(), (error) => (
    Boolean(error.errors.title)
  ));

  const longDescription = new Task({
    user: "507f1f77bcf86cd799439011",
    title: "Plan project",
    description: "a".repeat(2001)
  });

  await assert.rejects(longDescription.validate(), (error) => (
    Boolean(error.errors.description)
  ));
});
