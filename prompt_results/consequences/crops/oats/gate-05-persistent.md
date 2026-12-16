# Gate 5 — Persistent (oats)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- Seedbank, pathogen pressure, lot moisture/grade and debts persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `oats` entry, so an unharvested oat year writes no carry-over marker and `unharvestedCarryoverFitnessFactor` returns 1 for the successor. A nurse-crop termination is a legitimate termination (cover), but a mature unharvested grain stand has no marker.

Evidence: source-verified.
