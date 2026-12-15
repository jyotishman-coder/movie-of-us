# Movie Of Us

Personalised animated Christmas movies. A customer answers a short quiz about the people they love. They see their cast drawn by AI and a movie poster, pay, and approve a script. Our team then makes the movie and delivers it to the customer's private page.

- **Customer site:** `/`, quiz `/create`, preview, checkout, movie page `/movie/<id>`, "My movies" `/account`
- **Team panel:** `/admin`, for team emails only (orders, production, video upload, delivery, reviews, activity log)

**Stack:** Python 3.9+ standard library only. There are no packages and no build step. The front end is plain HTML, CSS and JavaScript. Data is a JSON file plus files on disk.

> **Secrets:** read [SECURITY.md](SECURITY.md) before deploying. No key is in this repo, and none may ever be added to it or to `public/`.

---

## Start here (2 minutes, nothing to install)

You only need Python 3, which every Mac already has.

1. Get the code: click the green **Code** button on this page, then **Download ZIP**, and unzip it. (Or run `git clone https://github.com/jyotishman-coder/movie-of-us.git`.)
2. Open a terminal in that folder and run (put your own email in it):

   ```bash
   ADMIN_EMAILS=you@company.com python3 server.py
   ```

3. Open **http://localhost:8080** for the website and **http://localhost:8080/admin** for the team panel. Sign in to the panel with the email from step 2; the sign-in link appears on screen.

Everything works with no keys: test orders are free, and the AI uses placeholder art. To go live, see [Deploying](#deploying-cto) below.

---

## Run it locally

```bash
python3 server.py
```

Open http://localhost:8080. To test **without real keys**:

- **Payments:** no Stripe key means a free "test order" button is shown and no money moves.
- **Emails:** sign-in links appear on screen and in the terminal, because `DEV_MODE` is on automatically when `PUBLIC_URL` is empty.
- **AI:** off unless a Gemini key is available. Without it, the site uses drawn placeholder art.
- **Team panel:** put your email in `.env` as `ADMIN_EMAILS=you@company.com`, open `/admin`, and use the link shown on screen.

Copy `.env.example` to `.env` for local settings. `.env` is git-ignored.

---

## How an order flows

```
quiz ──► preview (AI cast + poster) ──► email ──► checkout (Stripe) ──► paid
                                                                          │
customer approves the script ◄────────────────────────────────────────────┘
        │  status "approved"  → team panel: "Ready to make"   (due in 24h, express 8h)
        ▼
team: Start production        → "In production" (customer sees a progress tracker)
team: upload TV 16:9 (+ optional phone 9:16) movie
team: Deliver & email         → "Delivered": customer page plays the movie and offers HD download
        ▼
customer can rate it → team publishes or hides the review text → shown on the offer page
```

Draft statuses: `quiz` → `preview` → `script` (paid, waiting for approval) → `approved` → `production` → `delivered`.

## Team panel (`/admin`)

- **Sign-in:** passwordless and one-time. A link is emailed and expires after 1 hour. It only works for emails listed in `ADMIN_EMAILS`. Anyone else gets the same reply, so the list can't be guessed. Every `/api/admin/*` route is checked on the server.
- **Orders:**
  - Stat tiles, filters (ready to make, waiting on script, in production, due in 24h, express, delivered), search, and urgency sorting.
  - Each order shows the approved script with the customer's notes and letter, their answers, the cast and AI pictures, the poster, uploaded photos, the order lines, team notes and its history.
- **Movie upload:**
  - Uses `PUT /api/admin/orders/<id>/movie?format=wide|vertical`.
  - The file is streamed to disk, up to `MOVIE_MAX_MB`.
  - Only real MP4, MOV or WebM files are accepted (checked by their file header).
- **Deliver:** needs the 16:9 file. It emails the customer their link at `PUBLIC_URL/movie/<id>`.
- **Audit log:** every team action is recorded with the person's email and the time (Activity tab). It also records sign-ins, sign-outs and blocked attempts. Blocked attempts show a masked email and the IP address, and repeats from the same address are counted on one line.
- **Team sessions:** access ends after `TEAM_SESSION_HOURS` (default 12). Signing out ends the session on the server, so a copied cookie stops working.

## Deploying (CTO)

It runs anywhere that runs a container or Python: Render, Railway, Fly.io, a VM, and so on.

1. **Build:** use the included `Dockerfile` (`python:3.12-slim`, no installs, runs as a non-root user, health check on `/api/health`).
2. **Persistent disk:** mount a volume at `/data`. Orders, customer photos and movies live there. Back it up daily.
3. **HTTPS:** put the host's TLS or proxy in front. `TRUST_PROXY=1` is already set in the image.
4. **Secrets and settings:** set these in the host's secret store only (see SECURITY.md):

| Setting | Value |
|---|---|
| `PUBLIC_URL` | `https://<domain>`. This turns off test orders and on-screen links. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Live Stripe keys. Webhook: `https://<domain>/api/stripe/webhook` with events `checkout.session.completed` and `checkout.session.async_payment_succeeded` |
| `GEMINI_API_KEY` | A **new**, restricted key (SECURITY.md) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email sending (resend.com, verified domain), e.g. `Movie Of Us <hello@<domain>>` |
| `ADMIN_EMAILS` | Team emails, comma separated |
| Optional | `AI_DAILY_IMAGES` (400), `AI_HOURLY_PER_IP` (30), `MOVIE_MAX_MB` (2048), `PHOTO_DAYS` (30), `TEAM_SESSION_HOURS` (12) |

5. **Start it.** The server prints a ⚠️ line for every missing or unsafe setting. It prints names only, never values. Fix each one until no ⚠️ lines remain.
6. **Smoke test:**
   - Place a real order with a small amount and refund it.
   - Sign in to `/admin`.
   - Upload a short MP4 and press Deliver.
   - Check that the email arrives and the movie plays.

For a large upload volume, put the movie files on object storage (S3 or R2) behind the same `/uploads/...` paths. A long-lived disk is fine to start.

## Privacy

- Photos are only visible through the order's private draft id. They are never listed or indexed (`/admin` is `noindex`, and `data/` is outside `public/`).
- **30-day deletion:** this is promised on the site and runs automatically every 6 hours.
  - Uploaded photos are deleted `PHOTO_DAYS` days after upload.
  - Unpaid drafts left untouched that long have their whole folder deleted.
  - Paid orders keep their AI cast, poster and movie (the product).
- Reviews are only shown after a team member publishes them. Policy: publish every genuine review whatever its stars, and hide text only for its content. There is also a CLI: `python3 reviews.py list | publish <id> | hide <id>`.

## Files

| Path | What |
|---|---|
| `server.py` | All routes: pages, drafts, uploads, Stripe, sign-in, AI jobs, reviews, team panel, privacy clean-up |
| `gemini.py` | Calls to Google Gemini (AI cast, posters, scripts). Backend only. |
| `reviews.py` | Command-line review moderation |
| `public/*.html` | Pages: `index`, `create`, `preview`, `checkout`, `movie`, `account`, `admin` |
| `public/assets/` | `common.js` (helpers, prices shown), `flow.js` (quiz, cast, story), `quiz.js`, `preview.js`, `art.js` (drawing, poster, reel), `glimpse.js` (animated poster preview), `admin.js` and `admin.css` (team panel), `app.css`, images and videos |
| `data/` | **Not in git.** `db.json` plus `uploads/<draftId>/` (photos, AI art, movies) |
| `docs/REFERENCE-NOTES.md` | Planning notes on the reference funnel |

**Prices** (USD cents) live in `PRICES` in `server.py`, which is what Stripe charges, and in `MR.PRICES` in `public/assets/common.js`, which is what customers see. Keep both in sync:
- Lengths: 1:30 $39.90 · 2:00 $59.90 · 3:00 $69.90
- Add-ons: song $24.90 · picture book $14.90 · letter $9.90 · all three $39.90 · express $9.90
- Each child: $4.90

## Known next steps

- **Data at scale:** JSON-file storage is fine for launch traffic (one server process). Move to Postgres plus object storage before running more than one server.
- **Legal pages:** terms, privacy and refunds need the company name, address and support email.
- **Domain, favicon and share image:** not chosen yet.
