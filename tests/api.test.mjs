import { after, test } from "node:test";
import assert from "node:assert/strict";
import { startServer } from "./server.mjs";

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
