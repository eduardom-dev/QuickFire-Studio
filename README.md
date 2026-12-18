# QuickFire Studio

QuickFire Studio is a REST API for writing and organizing multiple-choice trivia questions. Each question has one correct answer and three alternatives. Express handles requests, Supabase stores the questions, and TypeScript checks the database operations.

**Live URL** — Pending deployment. Replace this line with the public Vercel production URL.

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

Visit [the API overview](http://127.0.0.1:3000/), then [try two filters](http://127.0.0.1:3000/questions?category=geography&difficulty=easy). A seeded database returns the Japan question. Ctrl+C stops the server. To run the compiled version use `npm run build` followed by `npm start`.

`npm test` builds the project and runs the offline tests without Supabase credentials. The overview and health routes also work before you configure Supabase. Use `GET /questions` to check the database connection.

**Use sample data only.** This classroom API has no sign-in. Anyone who can reach the deployed API can read answers, edit questions and delete them. The SQL script limits direct table access to the server role. Keep the secret in `.env` and Vercel's environment settings. Keep it out of browser code, requests, screenshots and Git.

## Try a question

Open [requests.http](requests.http) in VS Code with the REST Client extension. Click **Send Request** above the POST first to populate the example ID. The next three requests will use that ID. You can also copy the JSON into Postman.

| Method | Path | Request body | Success |
| --- | --- | --- | --- |
| GET | `/` | None | 200 with the service name and example paths |
| GET | `/health` | None | 200 `{"status":"ok"}` |
| GET | `/questions` | None | 200 with an array of questions in ID order |
| GET | `/questions/:id` | None | 200 with one question |
| POST | `/questions` | All five fields below | 201 with the new question and ID |
| PUT | `/questions/:id` | All five fields below | 200 with the updated question |
| DELETE | `/questions/:id` | None | 200 with the removed question |

Send `Content-Type: application/json` for POST and PUT. The database assigns the ID. The URL determines which record to replace or delete.

```json
{
  "question": "What is the capital of Peru?",
  "category": "geography",
  "difficulty": "easy",
  "correct_answer": "Lima",
  "incorrect_answers": ["Cusco", "Quito", "Bogotá"]
}
```

Use `GET /questions?category=geography&difficulty=easy` to narrow the list. Either filter works by itself. Valid difficulty levels are `easy`, `medium` and `hard`.

## How the code fits together

- [src/index.ts](src/index.ts) registers middleware and mounts the question router. [local.ts](local.ts) opens a port for local runs.
- [src/questions.ts](src/questions.ts) handles CRUD, including filters and missing records.
- [src/supabase.ts](src/supabase.ts) uses private environment values to create the database client. [src/database.types.ts](src/database.types.ts) is generated from the SQL table with the Supabase CLI.
- [src/validation.ts](src/validation.ts) checks ID and question inputs. [src/http.ts](src/http.ts) logs requests and sends JSON errors.
