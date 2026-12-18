import express from "express";
import { handleError, logRequest, notFound } from "./http.js";
import questions from "./questions.js";

const app = express();

app.use(logRequest);
app.use(express.json({ limit: "16kb" }));

app.get("/", (_req, res) => {
  res.json({
    name: "QuickFire Studio",
    health: "/health",
    questions: "/questions",
    example: "/questions?category=geography&difficulty=easy",
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/questions", questions);

app.use(notFound);
app.use(handleError);

export default app;
