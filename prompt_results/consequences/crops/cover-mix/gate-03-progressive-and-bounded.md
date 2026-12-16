# Gate 3 — Progressive and bounded (cover_mix)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- Biomass, competition and N credit are bounded: competition only 60 days (`intercropFactor`, `src/farmbench/engine/intercropping.ts:494`), termination requires 30 days of age (`INTERCROP_MIN_TERMINATION_AGE_DAYS`, 88), grazing leaves at least 800 kg/ha residual (`MIN_COVER_FORAGE_KG_HA`, 97) and is capped at eight records per field (`MAX_GRAZING_RECORDS`, 85).
- Weed seedbank advance is clamped by `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts`).
- Service credit is idempotent per field-year: `soilServiceCreditCents` deduplicates ledger memos by memo key so a replay cannot double-post the 5,000¢/ac credit (`src/farmbench/engine/scoring.ts:1157-1174`).

Gap: there is no progressive seed-set decay/escape clock for an unterminated cover (see F1); the residue-fate weed factor applies at termination, not while standing.
