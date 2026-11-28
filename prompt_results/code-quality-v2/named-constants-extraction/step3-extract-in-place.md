# Step 3 — Extract in place (proposed, not applied)

- **`SPRAY_DRIFT_REENTRY_DAYS = 21`** in `engine/agronomy.ts` (module-private). Purpose — re-entry guard after a drift-flagged spray (`:468-490`). Owner — `engine/agronomy.ts`. Sync — unit: days in crop-year coordinates; keep `<=` semantics and the fold order at `:483-489`. [source-verified]
- **`MAX_SEED_CHARS = 128`** in `cli/args.ts`, referenced from `cli/commands/run.ts:19` and `cli/commands/smoke.ts:17`. Keep both files' distinct error-message text and the argument-shape guards. [source-verified]
- **`MAX_OWNER_OPERATOR_HOURS_PER_DAY = 24`** in `catalog/labour.ts` (hours/day), and **`OPENING_LEASE_ACRES = 40`** in `catalog/loader.ts` (acres, frozen opening-scenario authority). Both stay in their catalog modules. [source-verified]
- **`DAYS_PER_CROP_YEAR`** — reference the existing owner at all five `agronomy.ts` sites; do not create a new local constant. [source-verified]

No value is invented, rounded or relocated across an architecture boundary. Catalog values tagged `estimate`/`low` keep their provenance blocks and are never promoted to truth. [source-verified]
