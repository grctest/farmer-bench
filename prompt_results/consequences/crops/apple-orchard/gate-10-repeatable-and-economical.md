# Gate 10 — Repeatable and economical (apple)

Verdict: **Partial / Not fully verified.**

- Technical support: multi-year bearing was not executed; guards (NOT_BEARING, ALREADY_HARVESTED, DUPLICATE_LOT, capacity cap, lien) are source-verified rejections rather than throws.
- Economic result: bearing age 4 means the block cannot monetize within the 365-day scored horizon (established yearIndex 0 → age 1 in year 1). `get_perennial_profiles` publishes `noMonetizationPath: bearingAgeYears > 1` and `get_perennial_status` reports `paybackBeyondHorizon`; the horizon limit is disclosed before commitment. Multi-year economics beyond the horizon were not evaluated.
- Support cost (owner hours, care, water) is tracked separately from fruit revenue.

Evidence: source-derived; runtime not re-probed.
