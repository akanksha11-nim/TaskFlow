const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRIORITIES = ["Low", "Medium", "High"];
const STATUSES = ["Pending", "In Progress", "Completed"];

const normalizeEmail = (email) => (
  typeof email === "string" ? email.trim().toLowerCase() : ""
);

const isValidEmail = (email) => (
  typeof email === "string" &&
  email.length <= 254 &&
  EMAIL_PATTERN.test(email)
);

const validatePassword = (password) => {
  if (typeof password !== "string") {
    return "Password must be a string";
  }

  if (password.length < 12) {
    return "Password must be at least 12 characters";
  }

  if (password.length > 128) {
    return "Password must be no more than 128 characters";
  }

  if (!/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)) {
    return "Password must include uppercase and lowercase letters, a number, and a symbol";
  }

  return null;
};

const validateName = (name) => (
  typeof name === "string" &&
  name.trim().length > 0 &&
  name.trim().length <= 100
);

const validateTaskTitle = (title) => (
  typeof title === "string" &&
  title.trim().length > 0 &&
  title.trim().length <= 120
);

const validateTaskDescription = (description) => (
  typeof description === "string" &&
  description.length <= 2000
);

module.exports = {
  PRIORITIES,
  STATUSES,
  isValidEmail,
  normalizeEmail,
  validateName,
  validatePassword,
  validateTaskDescription,
  validateTaskTitle
};
