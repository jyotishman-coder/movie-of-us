"""
Movie Of Us <-> Google Gemini (backend only).

SECURITY
- The API key is read from the environment (the host's "Secrets" on the live site; the macOS Keychain for local testing).
  It is only ever placed in the x-goog-api-key request header to Google. It is never
  logged, never returned to the browser, never written into any file under public/.
- Google's error messages are NOT passed to the browser; callers get a short generic error.
- Spending is capped by server.py (per character, per draft, per visitor, per day).

Standard library only.
"""
import base64
import json
import os
import re
import urllib.error
import urllib.request

API = "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent"


def key():
    return os.environ.get("GEMINI_API_KEY", "").strip()


def enabled():
    return bool(key())


TEXT_MODEL = lambda: os.environ.get("GEMINI_TEXT_MODEL", "gemini-3.5-flash").strip()
IMAGE_MODEL = lambda: os.environ.get("GEMINI_IMAGE_MODEL", "gemini-3.1-flash-image").strip()


class GeminiError(Exception):
    """Safe to show: never contains the key or Google's raw response."""


def _post(model, body, timeout=150):
    if not enabled():
        raise GeminiError("AI is not configured")
    if not re.match(r"^[a-z0-9.\-]+$", model):
        raise GeminiError("Bad model name")
    req = urllib.request.Request(
        API % model, data=json.dumps(body).encode("utf-8"), method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": key()})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        # log only the status + Google's short reason, never headers (they carry the key)
        try:
            msg = (json.loads(e.read()).get("error") or {}).get("status", "")
        except Exception:
            msg = ""
        print("  [gemini] %s -> HTTP %s %s" % (model, e.code, msg), flush=True)
        raise GeminiError("The AI service is busy, please try again")
    except Exception as e:
        print("  [gemini] %s -> %s" % (model, type(e).__name__), flush=True)
        raise GeminiError("The AI service did not answer, please try again")


def text_json(prompt, schema, temperature=0.9):
    """Ask the text model for JSON that matches `schema` (OpenAPI subset)."""
    d = _post(TEXT_MODEL(), {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": temperature, "responseMimeType": "application/json", "responseSchema": schema},
    })
    try:
        txt = "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"])
        return json.loads(txt)
    except Exception:
        raise GeminiError("The story writer returned something unexpected")


def image(prompt, refs=(), aspect="3:4"):
    """Generate one image. refs = [(mime, bytes)] reference pictures. Returns (mime, bytes)."""
    parts = [{"inlineData": {"mimeType": m, "data": base64.b64encode(b).decode()}} for m, b in refs]
    parts.append({"text": prompt})
    d = _post(IMAGE_MODEL(), {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect}},
    })
    try:
        for p in d["candidates"][0]["content"]["parts"]:
            if "inlineData" in p:
                return p["inlineData"].get("mimeType", "image/png"), base64.b64decode(p["inlineData"]["data"])
    except Exception:
        pass
    raise GeminiError("No picture came back, please try again")
