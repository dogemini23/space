# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Korean-language student anonymous bulletin board (자유게시판). Two-process architecture: FastAPI backend serves a REST API on port 8000, Next.js frontend consumes it on port 3000.

## Development Commands

### Backend (Python)
```bash
cd backend
python -m venv venv          # first time only
source venv/Scripts/activate # Windows bash
pip install fastapi uvicorn google-genai python-dotenv
uvicorn main:app --reload    # starts on http://localhost:8000
```

### Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev      # starts on http://localhost:3000
npm run build    # production build
npm run lint     # eslint
```

## Architecture

```
ai/
├── backend/
│   ├── main.py          # All backend code: FastAPI app, DB, routes
│   ├── .env             # GEMINI_API_KEY (do not commit)
│   └── board.db         # SQLite database (auto-created)
└── frontend/
    └── app/
        ├── layout.tsx    # Root layout with header
        ├── page.tsx      # Post list (home)
        ├── write/page.tsx    # New post form
        └── post/[id]/page.tsx # Post detail + delete
```

**Backend** (`backend/main.py`): Single-file FastAPI app with SQLite (via `sqlite3` stdlib). Tables: `posts` and `comments`. Password-based post deletion (plain text comparison). Includes a `/chat` endpoint proxied to Google Gemini 2.0 Flash via the `google-genai` SDK.

**Frontend**: Next.js 16 App Router with `"use client"` pages. All pages fetch directly from `http://localhost:8000` (no API route proxying). Tailwind CSS 4 with dark theme (gray-800/900 palette). Korean UI text throughout.

## Key Conventions

- All UI text is in Korean — keep it that way.
- Frontend hardcodes the backend URL as `http://localhost:8000` in every fetch call.
- The Next.js version is 16.x, which has breaking changes from earlier versions. Read `node_modules/next/dist/docs/` before modifying Next.js APIs.
- Path alias `@/*` maps to project root in tsconfig.
- No test framework is set up on either side.
