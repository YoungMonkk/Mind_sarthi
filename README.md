# Mind-Saarthi

Mind-Saarthi now uses:

- `Convex` for auth, profile, assessment, dashboard data
- `Flask` for AI, voice, geocode, emergency, and legacy endpoints

## Files

- `convex/`: Convex schema, functions, HTTP routes
- `src/`: React frontend
- `backend/app.py`: Flask service for AI features

## 1. Frontend + Convex

```bash
cd mind-saarthi
npm install
cp .env.example .env.local
```

Set this in `.env.local`:

```env
VITE_CONVEX_SITE_URL=https://your-deployment.convex.site
```

Then start Convex:

```bash
npm run convex:dev
```

Important:

- first run may ask you to log into Convex
- after deploy, use the Convex site URL in `.env.local`

## 2. Flask Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python3 app.py
```

Flask env is only for AI/voice/emergency features now.

## 3. Run App

Terminal 1:

```bash
cd mind-saarthi
npm run convex:dev
```

Terminal 2:

```bash
cd mind-saarthi/backend
source .venv/bin/activate
python3 app.py
```

Terminal 3:

```bash
cd mind-saarthi
npm run dev
```

## 4. What Convex Handles

- signup
- login
- user profile
- dashboard data
- assessment questions
- assessment submit
- assessment history
- daily progress

## 5. Notes

- Vite proxies Convex routes and Flask routes separately.
- If `VITE_CONVEX_SITE_URL` is missing, Convex routes will fail.
- If Flask is down, chat/voice/doctor/emergency features will fail, but Convex auth/profile data can still work.
