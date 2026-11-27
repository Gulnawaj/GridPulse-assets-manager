export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (process.env.NODE_ENV === "production") {
    console.error({ message: "Unhandled request error", status });
  } else {
    console.error(err);
  }
  const message =
    process.env.NODE_ENV === "production" && status >= 500
      ? "Internal server error"
      : err.message || "Internal server error";

  res.status(status).json({ error: { message } });
}
