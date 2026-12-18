
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const jwtConfig = require("../config/jwt");

const authMiddleware = async (req, res, next) => {
  let decoded;
  try {
    const authHeader = req.headers.authorization;

    // Check whether token exists
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. Please login first."
      });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: [jwtConfig.algorithm],
      audience: jwtConfig.audience,
      issuer: jwtConfig.issuer
    });

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token. Please login again."
    });
  }

  if (typeof decoded.id !== "string" ||
      !mongoose.isValidObjectId(decoded.id)) {
    return res.status(401).json({
      message: "Invalid or expired token. Please login again."
    });
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return res.status(401).json({
      message: "Invalid or expired token. Please login again."
    });
  }

  req.user = { id: user._id.toString() };
  return next();
};

module.exports = authMiddleware;
