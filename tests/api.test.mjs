import { after, test } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./server.mjs";

// These tests must stay offline even if the shell has Supabase variables.
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SECRET_KEY;
const { request, close } = await startServer();
after(close);

test("the base URL names this API", async () => {
  const result = await request("/");
  assert.equal(result.status, 200);
  assert.equal(result.data.name, "QuickFire Studio");
});

test("health responds without a database", async () => {
  assert.deepEqual(await request("/health"), { status: 200, data: { status: "ok" } });
});

test("unknown paths return a JSON error", async () => {
  assert.deepEqual(await request("/missing"), {
    status: 404,
    data: { error: "Route not found." },
  });
});

test("the JSON parser reports broken syntax", async () => {
  const result = await request("/questions", "POST", '{"broken":');
  assert.equal(result.status, 400);
  assert.match(result.data.error, /JSON/);
});

const valid = {
  question: "What is the capital of Peru?",
  category: "geography",
  difficulty: "easy",
  correct_answer: "Lima",
  incorrect_answers: ["Cusco", "Quito", "Bogotá"],
};

const invalidChanges = [
  [{ question: "  " }, /question/],
  [{ question: "x".repeat(281) }, /280/],
  [{ category: 42 }, /category/],
  [{ category: "x".repeat(41) }, /40/],
  [{ difficulty: "expert" }, /easy, medium or hard/],
  [{ correct_answer: "" }, /correct_answer/],
  [{ correct_answer: "x".repeat(121) }, /120/],
  [{ incorrect_answers: ["Cusco", "Quito"] }, /three/],
  [{ incorrect_answers: ["Cusco", "Quito", null] }, /incorrect_answers/],
  [{ incorrect_answers: ["Cusco", "Quito", " cusco "] }, /different/],
  [{ incorrect_answers: ["Cusco", "Quito", " LIMA "] }, /different/],
  [{ id: 5 }, /Unexpected field/],
];

for (const [method, path] of [
  ["POST", "/questions"],
  ["PUT", "/questions/1"],
]) {
  test(`${method} checks every field before reaching the database`, async () => {
    for (const [change, expected] of invalidChanges) {
      const result = await request(path, method, { ...valid, ...change });
      assert.equal(result.status, 400);
      assert.match(result.data.error, expected);
    }
  });

  test(`${method} rejects a missing, partial or malformed body`, async () => {
    for (const body of [undefined, [], { question: "?" }, '{"question":']) {
      const result = await request(path, method, body);
      assert.equal(result.status, 400);
      assert.ok(result.data.error);
    }
  });
}

test("invalid IDs return a JSON 400", async () => {
  for (const id of ["0", "-1", "1.5", "1abc", "2147483648", "%FF"]) {
    const result = await request("/questions/" + id);
    assert.equal(result.status, 400, id);
    assert.ok(result.data.error);
  }
});

test("invalid, empty and repeated filters are rejected", async () => {
  for (const filter of ["level=easy", "category=", "difficulty=expert", "category=a&category=b"]) {
    const result = await request("/questions?" + filter);
    assert.equal(result.status, 400, filter);
    assert.ok(result.data.error);
  }
});

test("the JSON size limit produces a helpful error", async () => {
  const result = await request("/questions", "POST", { question: "x".repeat(17000) });
  assert.equal(result.status, 413);
  assert.match(result.data.error, /16 KB/);
});

test("missing configuration returns JSON without exposing a stack trace", async () => {
  const result = await request("/questions");
  assert.deepEqual(result, {
    status: 500,
    data: { error: "Database connection is not configured." },
  });
});
