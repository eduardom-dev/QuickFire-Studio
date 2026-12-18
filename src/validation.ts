import type { TablesInsert } from "./database.types.js";
import { ApiError } from "./http.js";

export function parseId(value: string) {
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(value) || id > 2147483647) {
    throw new ApiError(400, "Use a positive integer question ID.");
  }
  return id;
}

export function parseQuestion(body: unknown): TablesInsert<"questions"> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Send one question as a JSON object.");
  }
  const { question, category, difficulty, correct_answer, incorrect_answers } = body as Record<
    string,
    unknown
  >;
  if (
    typeof question !== "string" ||
    !question.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof difficulty !== "string" ||
    !["easy", "medium", "hard"].includes(difficulty) ||
    typeof correct_answer !== "string" ||
    !correct_answer.trim() ||
    !Array.isArray(incorrect_answers) ||
    incorrect_answers.length !== 3 ||
    !incorrect_answers.every((answer) => typeof answer === "string" && answer.trim())
  ) {
    throw new ApiError(
      400,
      "Include the question, category, difficulty, one correct and three incorrect answers.",
    );
  }
  return {
    question,
    category: category.toLowerCase(),
    difficulty,
    correct_answer,
    incorrect_answers,
  };
}
