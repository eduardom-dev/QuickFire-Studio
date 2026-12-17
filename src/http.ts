import type { ErrorRequestHandler, RequestHandler } from "express";

export const logRequest: RequestHandler = (req, res, next) => {
  const path = req.path;
  const started = Date.now();
  res.on("finish", () => {
    console.log(`${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms`);
  });
  next();
};

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Route not found." });
};

export const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "Send valid JSON." });
    return;
  }
  res.status(500).json({ error: "Internal server error." });
};
