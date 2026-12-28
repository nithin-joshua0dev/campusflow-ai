# CampusFlow AI

Turns college announcements into personalized checklists, deadlines and relevance decisions with React + TypeScript, FastAPI and Gemini.

## Live demo

[Launch CampusFlow AI](https://campusflow-ai-pi.vercel.app)

Explore all three sample scenarios and see personalized relevance decisions, deadlines, and interactive checklists. No API key or access code is required for public sample mode.

## Public demo and protected live AI

The public demo has three sample announcements with prewritten extraction data. The actual Python relevance and checklist services calculate results for a saved student profile (or a sample profile); no Gemini call is made. Sample and live output are visibly labeled.

Live AI accepts arbitrary announcement text, requires a server-validated access code and calls Gemini for structured extraction. The student profile is not sent to Gemini. Do not submit sensitive announcements. The access code is held in browser memory only; it is not saved to localStorage. Share the code only with trusted testers and rotate it when needed. Provider quota limits still apply; this is a protected portfolio demo, not production account authentication.

## Deploy to Vercel

1. Import this repository with root directory `./` and Services preset. The root `vercel.json` routes /api to FastAPI and everything else to Vite.
2. Public sample mode needs no environment variables.
3. To enable live AI, set the following **server-only** environment variables in Vercel Production (never prefix them with VITE_):
   - `GEMINI_API_KEY`: a dedicated Gemini API key
   - `GEMINI_MODEL`: a model available to that key with structured JSON output
   - `LIVE_ACCESS_CODE`: a random secret of at least 32 characters (generate with `python -c "import secrets; print(secrets.token_urlsafe(32))"`)
4. Use a provider project with restricted quotas, monitor consumption and avoid enabling billing if you want to avoid unexpected API charges. Redeploy after changing variables.
5. Verify /api/health, all three demo scenarios, rejected missing/wrong access codes, and a valid live AI request using sample text.

## Local development

Use Node 22+ and Python 3.11+. In separate terminals:

```sh
cd backend
pip install -r requirements.txt
# Optional: copy .env.example to .env and configure live AI
uvicorn main:app --reload
```

```sh
cd frontend
npm ci
npm run dev
```

The frontend development proxy routes /api to localhost:8000. For another backend origin, set VITE_API_BASE_URL and configure CORS_ORIGIN on the backend. API keys and access codes must never be committed. Sample demos work without any secrets.
