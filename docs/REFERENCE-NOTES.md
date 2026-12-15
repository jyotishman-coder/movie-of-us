# Reference notes (internal)

How the reference funnel works, noted while planning the build. Our site uses its own brand, copy and art.

## What the reference site does (reverse-engineered on 14 Dec 2026)

**Stack:** Next.js (App Router, `_next/static`, `?_rsc=` requests) and Supabase storage (signed URLs under `storage/v1/object/sign/gen/drafts/<id>/characters/...`). Images are AI-generated in a 3D storybook style.

**Sign-in:** there's no sign-in up front. The funnel is anonymous and tied to a **draft UUID** in the URL plus a `resumeToken`. The "account" is just an **email capture**:
- During generation: "Don't want to wait? Save your preview link" (email → private link)
- After the poster: "Where should we send your poster & 6-chapter story?" This is a hard gate with an optional marketing opt-in.

There's no password. It works as a passwordless or magic-link style account.

**URLs:**
| Stage | URL |
|---|---|
| Landing | `/en-us/christmas` |
| Step 1 | `/en-us/christmas/create` |
| Quiz (steps 2+) | `/en-us/quiz/<draftId>` |
| Generation, characters, poster, email, story | `/en-us/preview/<draftId>` |

**APIs seen in the network log:**
- `PATCH /api/drafts/<id>`: autosaves every answer ("Progress saves automatically")
- `POST /api/funnel/event`: analytics event for each step
- `POST /api/drafts/<id>/generate-characters` and `GET ...?prewarm=1`: starts generation, then the client polls
- `POST /api/drafts/<id>/generate-poster`: starts as soon as the characters show ("Pre-painting your poster in the background…")

**Draft data model** (from the API response):
`{ id, resumeToken, occasion:"christmas", preset:"partner_f", recipientGender, locale, marketCode, status:"preview", answers:{ recipientName, coupleYears, coupleHowMet, coupleMetDetail, coupleLoveMost, coupleQuirk, photoMode:"skipped", appearance:{buyer,recipient}, extraCast:{dog:{breed,name,enabled}, kids:[]}, movieFeel, setting, mustHave, buyerName, selectedTier:"90", selectedAddons:[] }, characters:[{key, role, name, species, appearance, sheetStorageKey, redrawCount}], posterUrl, previewClipUrl, storyRecap, customerEmail }`

**The steps (re-checked 15 Dec 2026).** Step 1 shows "Step 1 of 12"; the total changes once you pick who the movie is for. Every path has the same tail after its story questions: **"Imagine, that's you."** (sample-movie card → "Design my characters"), photos, one "Quick look" per person without a photo, extra cast, feel, world, must-have, your first name. Progress is 6% on step 1, then `(n−1)/(total+2)`, at least 10%, capped at 82%.

| Path | Total | Story questions |
|---|---|---|
| Wife / husband | 16 | First name · how long together · how you met · first impression · what you love most · charming habit (skippable) |
| Child / grandchild | 14 | First name · pronouns · age · obsessed with · proud of |
| Mom / Dad | 14 | What do you call Mom/Dad? (chip) · who it's from (daughter/son/kids/grandkids) · superpower · memory that must be in it |
| Parents / grandparents | 14 | Two names (grandparents get Grandma/Nana/Grandpa/Papa chips) · who it's from · superpower · memory |
| Close friend | 13 | First name · pronouns · moment that always brings a smile |
| Whole family | 12 | Family name · moment that always brings a smile |

Extra cast: dog (8 breed tiles: Golden / Lab, Dachshund, French Bulldog, Poodle / Doodle, Border Collie, Cocker Spaniel, Shepherd / Husky, Corgi / Small), cat (6: Ginger tabby, Grey tabby, Black, White, Black & white, Fluffy longhair), each with name + optional photo; kids +$4.90 each with Girl/Boy + optional photo.

**After the quiz:**
1. Drawing characters, with a progress bar for each character (~30–40s)
2. "Meet Emma, Max and Their Dog": one free **Adjust** per character, with quick tweaks or free text
3. Painting the poster
4. Poster reveal, then the **email gate**
5. 6-chapter story and an animated preview clip
6. Choose a length: 90s $39.90 / 2 min $59.90 / 3 min $69.90. Add-ons: song $24.90, picture book $14.90, letter read aloud $9.90, bedtime audio $12.90
7. Pay (Apple Pay, Klarna, Visa)
8. Approve the script, then the movie is delivered within 24h

