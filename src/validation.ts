import type { TablesInsert } from "./database.types.js";
import { ApiError } from "./http.js";

export function parseId(value: string) {
  const id = Number(value);
  // PostgreSQL's integer column can hold values up to 2,147,483,647.
  if (!/^[1-9]\d*$/.test(value) || id > 2147483647) {
    throw new ApiError(400, "Use a whole-number ID from 1 to 2147483647.");
  }
  return id;
}

function text(value: unknown, name: string, max: number) {
  if (typeof value !== "string" || !value.trim() || value.includes("\0")) {
    throw new ApiError(400, `${name} must be non-empty text.`);
  }
  const cleaned = value.trim();
  if (cleaned.length > max) {
    throw new ApiError(400, `${name} must be at most ${max} characters.`);
  }
  return cleaned;
}

function parseCategory(value: unknown) {
  const lower = typeof value === "string" ? value.toLowerCase() : value;
  return text(lower, "category", 40);
}

function parseDifficulty(value: unknown) {
  const level = text(value, "difficulty", 20).toLowerCase();
  if (!["easy", "medium", "hard"].includes(level)) {
    throw new ApiError(400, "difficulty must be easy, medium or hard.");
  }
  return level;
}

export function parseFilters(query: Record<string, unknown>) {
  const invalid = Object.keys(query).some((key) => key !== "category" && key !== "difficulty");
  if (invalid) throw new ApiError(400, "Filter by category or difficulty.");

  return {
    category: query.category === undefined ? undefined : parseCategory(query.category),
    difficulty: query.difficulty === undefined ? undefined : parseDifficulty(query.difficulty),
  };
}

// POST and PUT both take a complete question. The database supplies the ID.
export function parseQuestion(body: unknown): TablesInsert<"questions"> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Send one JSON object with Content-Type: application/json.");
  }
  const input = body as Record<string, unknown>;
  const fields = ["question", "category", "difficulty", "correct_answer", "incorrect_answers"];
  const extra = Object.keys(input).find((key) => !fields.includes(key));
  if (extra !== undefined) {
    throw new ApiError(400, `Unexpected field "${extra}". Send only the five question fields.`);
  }

  const question = text(input.question, "question", 280);
  const category = parseCategory(input.category);
  const difficulty = parseDifficulty(input.difficulty);
  const correct = text(input.correct_answer, "correct_answer", 120);
  if (!Array.isArray(input.incorrect_answers) || input.incorrect_answers.length !== 3) {
    throw new ApiError(400, "incorrect_answers must contain exactly three answers.");
  }
  const incorrect = input.incorrect_answers.map((answer, index) =>
    text(answer, `incorrect_answers[${index}]`, 120),
  );

  const uniqueAnswers = new Set([correct, ...incorrect].map((answer) => answer.toLowerCase()));
  if (uniqueAnswers.size !== 4) {
    throw new ApiError(400, "All four answers must be different.");
  }

  return { question, category, difficulty, correct_answer: correct, incorrect_answers: incorrect };
}
