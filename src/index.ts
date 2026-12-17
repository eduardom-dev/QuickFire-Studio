import express from "express";
import { handleError, logRequest, notFound } from "./http.js";

const app = express();

app.use(logRequest);
app.use(express.json({ limit: "16kb" }));

app.get("/", (_req, res) => {
  res.json({ name: "QuickFire Studio", health: "/health" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use(notFound);
app.use(handleError);

export default app;
