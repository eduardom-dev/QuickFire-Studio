# QuickFire Studio

QuickFire Studio is a REST API for writing and organizing multiple-choice trivia questions. Each question has one correct answer and three alternatives. A quiz editor can filter the bank by category and difficulty. Express handles requests, Supabase stores the questions, and TypeScript checks the database operations.

**Live URL** — https://quick-fire-studio-8j37.vercel.app

## Run locally

1. Install Node.js 22.13 or newer with npm. Open a terminal in the folder containing `package.json`.
2. Create a dedicated [Supabase project](https://supabase.com/dashboard). In the SQL Editor, run [schema.sql](sql/schema.sql) once. Run [seed.sql](sql/seed.sql) to add nine optional questions. When moving to a later version of this same project, keep your existing table.
3. Copy `.env.example` to `.env` in the root folder. In Windows PowerShell, run `Copy-Item .env.example .env` once. On macOS or Linux, use `cp .env.example .env`.
4. In `.env`, set `SUPABASE_URL` to your project URL and `SUPABASE_SECRET_KEY` to a server secret from Supabase's API Keys settings. An existing legacy `service_role` key works in the same variable. Leave `PORT=3000` for local development.
5. Run the following commands. The database test creates a temporary question with a unique category, checks the routes and removes that row.

```sh
npm ci
npm test
npm run test:db
npm run dev
```

After the server starts, visit [the API overview](http://127.0.0.1:3000/), then [try two filters](http://127.0.0.1:3000/questions?category=geography&difficulty=easy). A seeded database returns the Japan question. Ctrl+C stops the server. To run the compiled version use `npm run build` followed by `npm start`.

`npm test` builds the project and runs the offline tests without Supabase credentials. The overview and health routes also work before you configure Supabase. Use `GET /questions` to check the database connection.

**Use sample data only.** This classroom API has no sign-in. Anyone who can reach the deployed API can read answers, edit questions and delete them. The SQL script limits direct table access to the server role. Keep the secret in `.env` and Vercel's environment settings. Keep it out of browser code, requests, screenshots and Git.

## API reference

All responses are JSON. The examples below use a sample ID of `10`. Substitute the ID returned by your own POST. In [requests.http](requests.http), the VS Code REST Client extension fills it in automatically after you send the named `createQuestion` request. Run the requests from top to bottom.

| Method | Path | Body | Example success |
| --- | --- | --- | --- |
| GET | `/` | None | 200 with the overview below |
| GET | `/health` | None | 200 `{"status":"ok"}` |
| GET | `/questions` | None | 200 with the array below, or `[]` for an empty bank |
| GET | `/questions/:id` | None | 200 with the saved question below |
| POST | `/questions` | All five fields | 201 with the saved question and `Location: /questions/10` |
| PUT | `/questions/:id` | All five fields | 200 with the updated question below |
| DELETE | `/questions/:id` | None | 200 with the removed question, shown below |

### GET / and GET /health

The overview gives a starting point for a browser or REST client.

```json
{
  "name": "QuickFire Studio",
  "health": "/health",
  "questions": "/questions",
  "example": "/questions?category=geography&difficulty=easy"
}
```

The health response `{"status":"ok"}` checks Express. A successful questions request checks the database too.

### POST /questions

POST and PUT both accept `Content-Type: application/json` and the same five fields. Here is a complete POST body.

```json
{
  "question": "What is the capital of Peru?",
  "category": "geography",
  "difficulty": "easy",
  "correct_answer": "Lima",
  "incorrect_answers": ["Cusco", "Quito", "Bogotá"]
}
```

| Field | Type | Rules |
| --- | --- | --- |
| `question` | String | 1–280 characters |
| `category` | String | 1–40 characters, stored in lowercase |
| `difficulty` | String | `easy`, `medium` or `hard`, stored in lowercase |
| `correct_answer` | String | 1–120 characters |
| `incorrect_answers` | Array of strings | Exactly three nonempty answers of at most 120 characters each |

The API trims spaces from both ends of each value. All four answers must be distinct even when case is ignored. Extra fields, including `id`, fail validation. The database assigns the ID.

### POST response and GET /questions/10

POST returns 201. A subsequent GET returns 200 with the same saved row.

```json
{
  "id": 10,
  "question": "What is the capital of Peru?",
  "category": "geography",
  "difficulty": "easy",
  "correct_answer": "Lima",
  "incorrect_answers": ["Cusco", "Quito", "Bogotá"]
}
```

### GET /questions

The list is ordered by increasing ID. You can supply `category`, `difficulty` or both. Filters use exact matches after trimming and conversion to lowercase. A valid filter with zero matches returns 200 and `[]`.

For example, `GET /questions?category=geography&difficulty=easy` on a bank containing just the Peru question returns the following array.

```json
[
  {
    "id": 10,
    "question": "What is the capital of Peru?",
    "category": "geography",
    "difficulty": "easy",
    "correct_answer": "Lima",
    "incorrect_answers": ["Cusco", "Quito", "Bogotá"]
  }
]
```

### PUT /questions/10

Use the ID in the path and send a full replacement body.

```json
{
  "question": "Which Peruvian capital borders the Pacific Ocean?",
  "category": "geography",
  "difficulty": "medium",
  "correct_answer": "Lima",
  "incorrect_answers": ["Cusco", "Quito", "Bogotá"]
}
```

### PUT response and DELETE /questions/10

The PUT returns 200 with the edited question. A DELETE of that same ID takes no body and returns 200 with the row it removed.

```json
{
  "id": 10,
  "question": "Which Peruvian capital borders the Pacific Ocean?",
  "category": "geography",
  "difficulty": "medium",
  "correct_answer": "Lima",
  "incorrect_answers": ["Cusco", "Quito", "Bogotá"]
}
```

### Error responses

| Status | Example cause | Example response |
| --- | --- | --- |
| 400 | Broken JSON | `{"error":"Send valid JSON."}` |
| 400 | Duplicate answers | `{"error":"All four answers must be different."}` |
| 400 | Unsupported difficulty | `{"error":"difficulty must be easy, medium or hard."}` |
| 404 | GET, PUT or DELETE with a missing ID | `{"error":"Question not found."}` |
| 404 | Unknown route | `{"error":"Route not found."}` |
| 413 | Body exceeds the JSON limit | `{"error":"Keep the JSON body within 16 KB."}` |
| 415 | Unsupported character encoding | `{"error":"Use UTF-8 JSON."}` |
| 500 | Missing server environment values | `{"error":"Database connection is not configured."}` |
| 500 | Unexpected database or server failure | `{"error":"Internal server error."}` |

## Walk through one edit

1. In [src/index.ts](src/index.ts), the logger records the method, path, status and elapsed time. `express.json()` parses the body. `app.use("/questions", questions)` sends a request for `PUT /questions/10` to the question router.
2. In [src/questions.ts](src/questions.ts), `questions.put("/:id", ...)` reads `req.params.id`. [src/validation.ts](src/validation.ts) checks the ID and all five fields before the query runs. A repeated answer throws `ApiError(400, ...)`, leaving the saved row unchanged.
3. [src/supabase.ts](src/supabase.ts) uses `createClient<Database>`. `TablesInsert<"questions">` describes a complete question for both writes. This catches coding errors at build time. Runtime checks still matter because a client can send any JSON.
4. `.update(input).eq("id", id)` updates one matching record. `.select().maybeSingle()` asks for the saved row or `null` when there is no match. `questionOr404` turns a missing row into a 404. The database holds the changes across server restarts.
5. Express 5 sends thrown errors from async handlers to [src/http.ts](src/http.ts). The four-argument error middleware sends a JSON response. An unexpected failure gets a generic 500 so a client never receives a database stack trace.

**Try it yourself.** Create a question in [requests.http](requests.http). Before deleting it, change one of the incorrect answers in the PUT body to `lima`. Send that PUT, then GET the ID. The API should return 400 for the edit and the original question for the GET. Restore the alternative, send the PUT again, and finish the collection.

## Regenerate the database types

[src/database.types.ts](src/database.types.ts) was generated with the Supabase CLI from a local PostgreSQL database running [schema.sql](sql/schema.sql). It is included so you can compile immediately. After applying the SQL to your Supabase project, you can regenerate the types from your hosted database. Repeat after each schema change.

In PowerShell, replace `YOUR_PROJECT_REF` with the project reference from Supabase. Sign in through the CLI on your own machine.

```powershell
npx supabase@3.6.0 login
npx supabase@3.6.0 gen types typescript --remote=YOUR_PROJECT_REF --schema public | Set-Content -Encoding utf8 database.generated.ts
if ($LASTEXITCODE -eq 0 -and (Select-String -Path database.generated.ts -Pattern 'questions' -Quiet)) {
  Move-Item -Force database.generated.ts src/database.types.ts
  npm test
}
```

Review the output and commit the updated types with the schema change. See [Supabase type generation](https://supabase.com/docs/guides/api/rest/generating-types) for details.

## Deploy to Vercel

1. Run both test commands and try the request collection locally. Check that `.env` is ignored by Git. Commit the source files, including `.env.example` with blank credentials, and push to your GitHub repository.
2. [Import the repository into Vercel](https://vercel.com/new). Use the folder containing `package.json` as the root and leave the default build settings. [src/index.ts](src/index.ts) exports the Express app. Only [local.ts](local.ts) opens a local port.
3. In the project's environment settings, set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` for Production. Deploy or redeploy after saving the variables.
4. Check your GitHub repository, the production base URL and `/questions?category=geography&difficulty=easy` in a private browser window. Look for actual JSON question data after loading the seed.

## Example request

```http
GET https://quick-fire-studio-8j37.vercel.app/questions?category=geography&difficulty=easy
```

See [Express on Vercel](https://vercel.com/docs/frameworks/backend/express) for hosting details.
