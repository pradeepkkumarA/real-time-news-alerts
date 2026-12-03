# Real-Time News Alerts: Project Status and Deployment Plan

_Last checked: 3 Dec 2026_

## ✅ Current status: LIVE and working
- Frontend: https://astonishing-stardust-2a8c14.netlify.app (auto-deploys from `main`; API URL set in `client/netlify.toml`)
- Backend: https://news-alerts-api.onrender.com (`/health` returns ok; auto-deploys from `main` via `render.yaml`)
- Database: MongoDB Atlas cluster `news-app-cluster`, db `news-alerts`
- Push notifications: enabled (VAPID keys set on Render)
- Still optional / to do: Gmail SMTP for real alert emails; UptimeRobot ping on `/health` so the free Render instance does not sleep

Sections 2 to 4 below describe the original problems and how they were fixed.

## 1. What this project is

A **MERN** web app that collects news from many sources and sends each user alerts based on what they like.

| Part | Folder | Tech | Where it is meant to run |
| --- | --- | --- | --- |
| Frontend (website) | `client/` | React + Vite + TailwindCSS + Socket.io client | **Netlify** (`https://astonishing-stardust-2a8c14.netlify.app`) |
| Backend (API) | `server/` | Node.js + Express + Socket.io + node-cron | **Render** (blueprint in `render.yaml`) |
| Database | n/a | MongoDB | **MongoDB Atlas** (cloud) |

GitHub repo: `https://github.com/pradeepkkumarA/real-time-news-alerts` (branch `main`)

### Features
- Register / login (JWT)
- Choose categories (politics, sports, technology, business, health, general), sources, and how often to get alerts (immediate / hourly / daily)
- Every 5 minutes the server fetches news (BBC, Guardian, NPR, TechCrunch, ESPN RSS, plus NewsAPI if a key is given), removes duplicates and saves it
- New stories show up live in the browser (Socket.io), with a toast pop-up
- Alerts by **email** (needs SMTP) and **browser push** (needs VAPID keys)
- Alert history with search and read / unread

### How it works
```
 Browser (Netlify)  ── HTTPS /api/* ──►  Express API (Render)  ──►  MongoDB Atlas
        ▲                                     │
        └──────── Socket.io (live news) ──────┘
                                              │ every 5 min (node-cron)
                                              ▼
                                   RSS feeds / NewsAPI
```

## 2. Why it works locally but NOT when published

I checked the live site. These are the real causes:

### Problem 1: the live website calls `http://localhost:5000` (main cause)
The JavaScript bundle on Netlify has `http://localhost:5000` baked in as the API address.
Vite puts `VITE_API_URL` into the code **at build time**. Netlify did not have `VITE_API_URL` set, so it used the default `localhost:5000`.
On a visitor's computer, "localhost" is their own machine, so every login or news call fails.

**Fix:** set `VITE_API_URL=https://<your-render-service>.onrender.com` in Netlify's environment variables and **redeploy**.

### Problem 2: there is no backend running on Render
`https://news-alerts-api.onrender.com/health` returns **404 Not Found**, so the API service either was never created or has a different name or URL.

**Fix:** create the Render web service from `render.yaml` (Blueprint) and confirm `/health` returns `{"status":"ok"}`.

### Problem 3: the database is local only
`server/.env` uses a **local** MongoDB (`mongodb://127.0.0.1...`). Render cannot reach your laptop.

**Fix:** create a free **MongoDB Atlas** cluster and put its `mongodb+srv://...` URI into Render's `MONGO_URI`. In Atlas → Network Access, allow `0.0.0.0/0`, because Render has no fixed IP on the free plan.

### Problem 4: CORS must match exactly
The server only accepts requests from the origins in `CLIENT_URL`. It must be exactly `https://astonishing-stardust-2a8c14.netlify.app`, with no trailing slash. It is already set like that in `render.yaml`. If the Netlify site name changes, update it there too.

### Problem 5 (smaller): Render free plan sleeps
A free Render service sleeps after about 15 minutes with no traffic. While it sleeps the 5-minute news fetch stops, and the first request takes about 30 to 60 seconds.
**Fix:** use a free uptime pinger (for example UptimeRobot) that calls `/health` every 10 minutes, or use a paid instance.

## 3. What I need from you

Please **do not paste passwords or keys into the chat** if you can avoid it. Put them into `server/.env` yourself (it is git-ignored), or straight into the Render or Netlify dashboard. Then tell me "done".

| # | What | Required? | How to get it |
| --- | --- | --- | --- |
| 1 | **GitHub push access** to `pradeepkkumarA/real-time-news-alerts` | Yes | If this is your account: run `! gh auth login` here. If it is Pradeep's: ask them to add you as a collaborator. |
| 2 | **MongoDB Atlas** connection string | Yes | atlas.mongodb.com → free M0 cluster → Database Access (create a user) → Network Access `0.0.0.0/0` → Connect → Drivers → copy the `mongodb+srv://...` URI |
| 3 | **Render** account (sign in with GitHub) | Yes | render.com. Either you click "New → Blueprint" and choose the repo (I will guide you), or create an API key (Account Settings → API Keys) so I can do it for you |
| 4 | **Netlify** access | Yes | Either you add `VITE_API_URL` under Site configuration → Environment variables and press "Trigger deploy", or create a Personal Access Token (User settings → Applications) so I can do it |
| 5 | Gmail **App Password** (for alert emails) | Optional | Google Account → Security → 2-Step Verification → App passwords. SMTP host `smtp.gmail.com`, port `587`. Without it, emails are only logged, not sent |
| 6 | **NewsAPI** key | Optional | newsapi.org. RSS works without it. Note: the free NewsAPI plan does not work from servers in production, so skipping it is fine |
| 7 | VAPID keys (browser push) | Not needed from you | I can generate them with `npx web-push generate-vapid-keys` |

## 4. The step-by-step plan for a working deployment

1. **Atlas:** create the cluster and copy the URI (item 2 above).
2. **Render:** New → Blueprint → pick this repo → it reads `render.yaml`. Fill in `MONGO_URI`, plus the SMTP and VAPID values if you have them. Deploy.
3. Open `https://<service>.onrender.com/health`. It must show `{"status":"ok"}`. Check the Render logs for `[db] connected` and `[ingest] N new articles`.
4. **Netlify:** set `VITE_API_URL=https://<service>.onrender.com` (no trailing slash), then Deploys → **Trigger deploy → Clear cache and deploy site**.
5. Check the deployed bundle: it must contain the onrender URL and **not** `localhost`.
6. Test on the live site: register → log in → live feed loads → set preferences → wait for the next 5-minute fetch and see the live toast.
7. Add an UptimeRobot ping on `/health` so the cron keeps running.

## 5. Local setup (for reference)

```bash
# backend
cd server && npm install && npm run dev      # needs MongoDB running locally
# frontend (new terminal)
cd client && npm install && npm run dev      # http://localhost:5173
```
Note: locally `client/.env` points to port **5001**, but `server/.env.example` uses **5000**. Keep `PORT` in `server/.env` and `VITE_API_URL` in `client/.env` the same.

## 6. Repo housekeeping notes
- `server/package.json` has uncommitted dependency bumps (`mongoose` 8.24, `dotenv` 16.6). They are safe to commit.
- `real time news app - Shortcut.lnk` is a Windows shortcut. Do not commit it (it could be added to `.gitignore`).
- `instruction.docx` and `Real-time News Application.pdf` are git-ignored on purpose (marked confidential), so they stay out of GitHub.
- `.env` files are git-ignored. Keep it that way: secrets go only in the Render and Netlify dashboards.
