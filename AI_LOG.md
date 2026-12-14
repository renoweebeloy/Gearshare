# AI Usage Log — GearShare

> Record at least 8 honest entries across Activities 1–6, including at least one entry where the AI's answer was wrong, incomplete, or needed modification.

| # | Activity | Member | AI Tool | What We Asked | What the AI Gave | Kept / Changed / Rejected | Why |
| :- | :- | :- | :- | :- | :- | :- | :- |
| 1 | Activity 1 | [Name] | Gemini | Design a semantic HTML5 layout and responsive CSS grid for a campus gear rental board | Provided `index.html` and `style.css` with hero media, two-column grid, and form styles | Changed | Adjusted colors and breakpoints for mobile viewports |
| 2 | Activity 2 | [Name] | Gemini | Write pure JS functions for rental cost, refundable deposit, late fee penalty, and PHP/date formatting | Generated `public/js/logic.js` using `Intl.NumberFormat` and `Intl.DateTimeFormat` | Kept | Clean pure functions with zero DOM references |
| 3 | Activity 3 | [Name] | Gemini | Refactor into MVC with a base `View` class (`render`, `renderError`, `renderSpinner`) | Created `View.js` and four child views using Publisher-Subscriber handlers | Changed | Added `aria-live="polite"` to `.error-slot` for accessibility |
| 4 | Activity 4 | [Name] | Gemini | Audit the MVC files for stray globals, DOM code in logic, and input focus loss | Identified search focus reset and leftover starter script | Kept | Removed dead code and preserved search input focus |
| 5 | Activity 5 | [Name] | Gemini | Build an Express ES module REST API with ordered middleware and `requests.http` | Generated `server/app.js`, `logger.js`, `errorHandler.js`, and `routes/gears.js` | Changed | Reused `validateGearInput` from `logic.js` so client and server share validation rules |
| 6 | Activity 5 | [Name] | Gemini | Connect `public/js/model.js` to `/api/gears` using `fetch()` | Generated `apiFetch` helper handling 204 responses and JSON error messages | Kept | Properly surfaces server 400/404 errors to views |
| 7 | Activity 6 | [Name] | Gemini | Set up SQLite with two related tables (`users`, `gears`), seed script, `bcrypt`, and JWT auth | Created `db.js`, `seed.js`, `auth.js`, and `requireAuth` middleware | Changed | Added `PRAGMA foreign_keys = ON` and masked password fields in `requestLogger` |
| 8 | Activity 6 | [Name] | Gemini | Enforce record ownership on PUT and DELETE `/api/gears/:id` | Added `existing.owner_id !== req.user.id` check returning `403 Forbidden` | Kept | Verified with Bob's token against Alice's listing in `requests.http` |

## What the AI Got Wrong (Required for Section 10.1)
- **Example:** [Describe one real issue you encountered while testing—for example, forgetting `gear-condition.mp4` or an initial path/port mismatch—and explain how your team caught and fixed it.]
