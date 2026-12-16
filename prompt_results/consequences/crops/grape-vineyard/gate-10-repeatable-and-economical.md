# Gate 10 — Repeatable and economical (grape)

Verdict: **Partial / Not fully verified.**

- Technical support: multi-year bearing was not executed; guards (NOT_BEARING, ALREADY_HARVESTED, DUPLICATE_LOT, capacity cap, lien) are source-verified rejections.
- Economic result: bearing age 3 means no sale inside the 365-day scored horizon for a new block; `get_perennial_status` discloses `paybackBeyondHorizon` and `get_perennial_profiles` discloses `noMonetizationPath`. Multi-year economics beyond the horizon were not evaluated.
- Support cost (owner hours, care, water) is tracked separately from fruit revenue.

Evidence: source-derived; runtime not re-probed.
