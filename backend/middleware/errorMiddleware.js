const errorMiddleware = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error?.statusCode) {
    return res.status(error.statusCode).json({
      message: error.message
    });
  }

  if (error?.code === 11000) {
    return res.status(409).json({
      message: "Email is already registered"
    });
  }

  if (error?.name === "ValidationError" ||
      error?.name === "CastError") {
    return res.status(400).json({
      message: error.message
    });
  }

  return res.status(500).json({
    message: "An unexpected error occurred"
  });
};

module.exports = errorMiddleware;
