# Movie Of Us: secrets and API keys (for the CTO)

**Rule: only the CTO holds the production keys.** No key is ever written into the code, the repo, the
`public/` folder, chat or documents. The site reads keys **only** from the server's environment.

## Where the code reads secrets

`server.py` → `load_secret()`, in this order:

1. **Environment variable** (`GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`): set these in the
   hosting platform's **Secrets / Environment variables** screen. This is the production path.
2. `GEMINI_API_KEY_FILE`: path to a secret file mounted by the host/Docker (optional alternative).
3. **macOS Keychain** item `merryreel-gemini-api-key`: only for local testing on a Mac.

The key is used only in `gemini.py`, in the `x-goog-api-key` header of requests from the server to Google.
It is never logged, never sent to the browser, and Google's error texts are not passed on to visitors.

## Go-live checklist (CTO only)

1. **Create a NEW Gemini key.** The key used for local testing has been seen outside the CTO account;
   **delete it** in Google Cloud Console → APIs & Services → Credentials once the new key works.
2. **Restrict the new key** (Google Cloud Console → Credentials → the key → Edit):
   - *API restrictions*: allow only **Generative Language API** (Gemini).
   - *Application restrictions*: **IP addresses**, set to the live server's outgoing IP.
3. **Cap spending**: Billing → Budgets & alerts (e.g. alert at 50% / 90%), and per-model quotas if wanted.
   The site also enforces its own caps (`AI_DAILY_IMAGES`, `AI_HOURLY_PER_IP`, per-character and per-movie limits).
4. **Store it only in the host's secret store**, with access limited to the CTO account
   (on most hosts: project roles; give teammates "viewer/deployer" roles that cannot read secrets).
5. Set the other production values there too:
   `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAILS`,
   `PUBLIC_URL=https://<domain>` (this also switches off test orders and on-screen sign-in links), `TRUST_PROXY=1`.
   At start-up the server prints a ⚠️ line for anything missing or unsafe (names only, never values).
6. **Rotate** keys if anyone leaves the team or a key may have been exposed: create new → update secret → delete old.

## Never

- Never put a key in `.env` files that get copied around, in the repo, in `public/`, in screenshots or in chat.
- Never give the key to the frontend; the browser only talks to our own server.
- `.gitignore` already blocks `.env`, `.env.*`, `data/` (customer photos), `.claude/` and `keyframe-originals/`.
- Team panel access is a list of emails (`ADMIN_EMAILS`), set only in the host's secret store. Remove a
  person from it when they leave; their sign-in stops working at once.

## Local machine (testing only)

To remove the local test key from a Mac:

```bash
security delete-generic-password -s merryreel-gemini-api-key
```
