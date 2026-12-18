import { Router } from "express";
import type { Tables, TablesInsert } from "./database.types.js";
import { ApiError } from "./http.js";
import { getSupabase } from "./supabase.js";
import { parseId, parseQuestion } from "./validation.js";

const questions = Router();

function questionOr404(row: Tables<"questions"> | null) {
  if (!row) throw new ApiError(404, "Question not found.");
  return row;
}

questions.get("/", async (req, res) => {
  const { category, difficulty } = req.query;
  let query = getSupabase().from("questions").select("*").order("id");

  if (typeof category === "string") query = query.eq("category", category.toLowerCase());
  if (typeof difficulty === "string") query = query.eq("difficulty", difficulty.toLowerCase());

  const { data, error } = await query;
  if (error) throw error;
  res.json(data);
});

questions.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { data, error } = await getSupabase()
    .from("questions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  res.json(questionOr404(data));
});

questions.post("/", async (req, res) => {
  const input: TablesInsert<"questions"> = parseQuestion(req.body);
  const { data, error } = await getSupabase().from("questions").insert(input).select().single();

  if (error) throw error;
  res.location(`/questions/${data.id}`).status(201).json(data);
});

questions.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  // A PUT replaces all five editable fields. The ID stays in the URL.
  const input: TablesInsert<"questions"> = parseQuestion(req.body);
  const { data, error } = await getSupabase()
    .from("questions")
    .update(input)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) throw error;
  res.json(questionOr404(data));
});

questions.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { data, error } = await getSupabase()
    .from("questions")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) throw error;
  res.json(questionOr404(data));
});

export default questions;
