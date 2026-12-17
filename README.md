# QuickFire Studio

An Express API for a multiple-choice trivia question bank. This first version provides a service overview, a health check, request logging and JSON errors.

## Run locally

With Node.js 22.13+ and npm installed, open a terminal in the folder containing `package.json`.

```sh
npm ci
npm test
npm run dev
```

Visit [the API](http://127.0.0.1:3000/) in your browser. The request list in `requests.http` also works with the REST Client extension for VS Code. Press Ctrl+C to stop the development server. To run compiled code, use `npm run build` followed by `npm start`.

| Method | Path | Body | Example response |
| --- | --- | --- | --- |
| GET | `/` | None | 200 `{"name":"QuickFire Studio","health":"/health"}` |
| GET | `/health` | None | 200 `{"status":"ok"}` |

The logger records the method, path, response status and elapsed time. An unknown path returns 404 with `{"error":"Route not found."}`. The error middleware catches invalid JSON before it reaches a route.

`src/index.ts` exports the Express app. Only `local.ts` starts the development server, which keeps the app reusable by tests and Vercel.
