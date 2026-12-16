# Gate 10 — Repeatable and economical (cherry)

Verdict: **Partial / Not fully verified.**

- Technical support: multi-year bearing was not executed; guards (NOT_BEARING, ALREADY_HARVESTED, DUPLICATE_LOT, capacity cap, lien) are source-verified rejections.
- Economic result: bearing age 5 means no sale inside the 365-day horizon **or a 730-day run**. The limit is disclosed (`noMonetizationPath`, `paybackBeyondHorizon`) rather than faked. Multi-year economics beyond the horizon were not evaluated.
- Support cost (owner hours, care, water) is tracked separately from revenue.

Evidence: source-derived; runtime not re-probed.
