# Gate 5 — Persistent (soybean)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing), and an existing stand blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- N credit is banked once per crop-year (`legumeNCreditForCrop`, `src/farmbench/engine/crop-zones.ts:1505`); rotation history is the last four seasons (`src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`/`refinedRotationQualityFactor`).
- Pathogen pressure, seedbank, lot grade/moisture and debts persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `soybean` entry, so a never-harvested soybean year writes no carry-over marker and the successor's `unharvestedCarryoverFitnessFactor` is exactly 1. The prompt's "unharvested stand must not become a phantom credit" check passes only in the sense that no credit is minted; the promised horizon marker is missing.

Evidence: source-verified.
