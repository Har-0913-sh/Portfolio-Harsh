# Harsh Soni · Portfolio

A static, no-build-step portfolio website for Harsh Soni — a second-year B.Tech CSE student — featuring a 3D interactive profile card, project showcase, and a set of small "starter-kit" projects. A lightweight Python server (`server.py`) doubles as a local host and an AI-backed flashcard generator endpoint used by the DeckWise starter kit.

## Contents

```
.
├── index.html              # Portfolio landing page
├── style.css               # Portfolio styles
├── script.js               # Portfolio interactivity (3D card, reveal, nav)
├── server.py               # Zero-dependency local server + /api/generate
├── .env.example            # Template for API keys
├── starter-kit/
│   ├── README.md
│   ├── task-tracker/       # Vanilla JS task manager (localStorage)
│   ├── deckwise/           # Flashcard deck builder (uses /api/generate)
│   └── resume-parser/      # Python CLI spec + sample resume
└── *.png                   # Project screenshots used by the portfolio
```

## Features

- **3D interactive profile card** — drag to rotate, hover to inspect, built with vanilla HTML/CSS/JS.
- **Project showcase** — Task Tracker, DeckWise, Resume Parser (in progress), Study Planner (planned).
- **Working ideas section** — scoped, finishable project ideas with rationale.
- **Starter kits** — runnable mini-projects you can open directly in a browser.
- **AI flashcard generation** — `server.py` exposes `POST /api/generate`, backed by FreeLLMAPI (OpenAI-compatible) or Gemini.
- **No build step** — everything runs as static files.

## Getting started

### Option A — open statically

Just open `index.html` in a browser. The portfolio works without a server; the DeckWise AI features require the server (Option B).

### Option B — run the local server

```bash
cd webdev
cp .env.example .env
# edit .env and set FREELLM_API_KEY (or GEMINI_API_KEY)
python3 server.py
```

Then visit:

- Portfolio: http://127.0.0.1:8000/
- DeckWise: http://127.0.0.1:8000/starter-kit/deckwise/deckwise-index.html

The server binds to `127.0.0.1:8000` by default. Override with `PORT=9000 python3 server.py`.

### AI provider configuration

Two providers are supported (see `.env.example`):

| Variable | Description |
| --- | --- |
| `FREELLM_API_KEY` | API key for a FreeLLMAPI router (OpenAI-compatible `/v1/chat/completions`). |
| `FREELLM_BASE_URL` | Router base URL (default `http://localhost:3001/v1`). |
| `FREELLM_MODEL` | Model name (default `auto`). |
| `GEMINI_API_KEY` | Google Gemini API key (alternative provider). |
| `AI_PROVIDER` | Force a provider: `freellm` or `gemini`. If unset, the server picks whichever key is present (FreeLLMAPI first). |

If no key is configured, `/api/generate` returns `503` and DeckWise's AI features are disabled; the rest of the site still works.

## Starter kits

- **Task Tracker** — `starter-kit/task-tracker/` — local-first task manager (add, complete, filter, delete), data persists in the browser via `localStorage`. No backend.
- **DeckWise** — `starter-kit/deckwise/` — flashcard deck builder with study sessions; calls `/api/generate` to create cards from pasted notes.
- **Resume Parser** — `starter-kit/resume-parser/` — spec + sample resume for a Python CLI that extracts resume details to JSON (in progress).

## Security notes

`server.py` blocks direct access to dotfiles and sensitive files (`.env`, `.env.example`, `.env.local`, `.gitignore`, `server.py`) and caps request bodies at 100 KB. It is intended for **local development only** — do not expose it to the public internet.

## Tech stack

- Frontend: HTML, CSS, JavaScript (no framework, no build step)
- Backend: Python 3 standard library only (`http.server`, `urllib`)
- AI: FreeLLMAPI (OpenAI-compatible) or Google Gemini Interactions API

## Contact

- Email: harsoni2013@gmail.com
- GitHub: https://github.com/Har-0913-sh
- LinkedIn: https://www.linkedin.com/in/harsh-soni0913