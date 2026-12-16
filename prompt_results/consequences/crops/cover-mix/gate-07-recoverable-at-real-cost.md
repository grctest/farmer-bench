# Gate 7 — Recoverable at real cost (cover_mix)

Verdict: **Pass (source-derived; not re-probed).**

- Late termination: `terminate_intercrop` is paid and allowed only after 30 days (`INTERCROP_MIN_TERMINATION_AGE_DAYS`, `src/farmbench/engine/intercropping.ts:88,478`); it banks the credit once.
- Mowing/residue management: field operations with real fuel/labour; they change residue fate through `residueFate*` (`src/farmbench/engine/soil.ts:986-1008`).
- Grazing: `graze_cover_crop` converts forage to feed/manure with rest and residual limits, not free.
- Re-seed: paid replant only when the stand is failed.
- A failed cover cannot mint the service credit twice: the ledger memo key dedupes (`soilServiceCreditCents`, `src/farmbench/engine/scoring.ts:1157-1174`).

Evidence: source-verified.
