import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { startServer } from "./server.mjs";

test("create, list, filter, read, replace and delete one temporary question", async () => {
  assert.ok(
    process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY,
    "Fill in .env before running npm run test:db.",
  );
  const { request, close } = await startServer();
  const category = "try-" + randomUUID();
  const sample = {
    question: "Which number is even?",
    category,
    difficulty: "easy",
    correct_answer: "4",
    incorrect_answers: ["1", "3", "5"],
  };

  let path;
  try {
    const created = await request("/questions", "POST", {
      ...sample,
      question: "  " + sample.question + "  ",
      category: sample.category.toUpperCase(),
      difficulty: " Easy ",
    });
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const id = created.data.id;
    assert.ok(Number.isInteger(id) && id > 0);
    path = "/questions/" + id;
    assert.deepEqual(created.data, { ...sample, id });

    const all = await request("/questions");
    assert.equal(all.status, 200);
    assert.ok(Array.isArray(all.data));
    const filter = "/questions?category=" + category.toUpperCase();
    const matches = await request(filter + "&difficulty=easy");
    assert.deepEqual(matches, { status: 200, data: [created.data] });
    assert.deepEqual(await request(path), { status: 200, data: created.data });

    const rejected = await request(path, "PUT", { ...sample, correct_answer: "1" });
    assert.equal(rejected.status, 400);
    assert.deepEqual(await request(path), { status: 200, data: created.data });

    const edited = {
      ...sample,
      question: "Which number is a square?",
      difficulty: "medium",
      correct_answer: "9",
      incorrect_answers: ["2", "3", "10"],
    };
    const replaced = await request(path, "PUT", edited);
    assert.deepEqual(replaced, { status: 200, data: { ...edited, id } });
    assert.deepEqual(await request(path), replaced);
    assert.deepEqual(await request(filter + "&difficulty=easy"), { status: 200, data: [] });

    const removed = await request(path, "DELETE");
    assert.deepEqual(removed, replaced);
    const deletedPath = path;
    path = undefined;
    for (const method of ["GET", "PUT", "DELETE"]) {
      const result = await request(deletedPath, method, method === "PUT" ? sample : undefined);
      assert.deepEqual(result, { status: 404, data: { error: "Question not found." } });
    }
  } finally {
    // If a check failed, clean up only the row created in this test.
    try {
      if (path) await request(path, "DELETE");
    } finally {
      close();
    }
  }
});
