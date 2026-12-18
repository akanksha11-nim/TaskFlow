const DEFAULT_CORS_ORIGINS = ["http://localhost:5173"];

const invalid = (name, reason) => {
  throw new Error(`Invalid environment configuration: ${name} ${reason}`);
};

const validateMongoUri = (value) => {
  if (typeof value !== "string" ||
      !/^mongodb(?:\+srv)?:\/\//.test(value)) {
    invalid("MONGO_URI", "must use mongodb:// or mongodb+srv://");
  }

  let uri;
  try {
    uri = new URL(value);
  } catch {
    invalid("MONGO_URI", "must be a valid MongoDB connection URI");
  }

  if (!uri.hostname) {
    invalid("MONGO_URI", "must include a host");
  }
};

const validateCorsOrigins = (value, nodeEnv) => {
  if (!value && nodeEnv !== "production") {
    return DEFAULT_CORS_ORIGINS;
  }

  if (!value) {
    invalid("CORS_ORIGINS", "must be configured in production");
  }

  const origins = value.split(",").map((origin) => origin.trim());
  if (origins.some((origin) => !origin)) {
    invalid("CORS_ORIGINS", "must be a comma-separated list of origins");
  }

  for (const origin of origins) {
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      invalid("CORS_ORIGINS", "must contain valid HTTP(S) origins");
    }

    if (!["http:", "https:"].includes(parsedOrigin.protocol) ||
        parsedOrigin.origin !== origin ||
        parsedOrigin.username ||
        parsedOrigin.password) {
      invalid("CORS_ORIGINS", "must contain valid HTTP(S) origins");
    }
  }

  return [...new Set(origins)];
};

const validateEnv = (env = process.env) => {
  const rawPort = env.PORT || "5000";
  if (!/^\d+$/.test(rawPort)) {
    invalid("PORT", "must be an integer between 1 and 65535");
  }

  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    invalid("PORT", "must be an integer between 1 and 65535");
  }

  validateMongoUri(env.MONGO_URI);

  if (typeof env.JWT_SECRET !== "string" || env.JWT_SECRET.length < 32) {
    invalid("JWT_SECRET", "must contain at least 32 characters");
  }

  return {
    port,
    mongoUri: env.MONGO_URI,
    jwtSecret: env.JWT_SECRET,
    corsOrigins: validateCorsOrigins(env.CORS_ORIGINS, env.NODE_ENV)
  };
};

module.exports = validateEnv;
