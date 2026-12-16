# Gate 2 — Immediate and stateful (barley)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Protein is a persisted/derived lot property from effective N (`barleyProteinPctFromNitrogen`, `src/farmbench/engine/crop-nutrients.ts`); `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1930`) turns it into a grade decision.
- DON and germination decay are stamped on the lot (`donAdjustedMycotoxinRisk`, `germinationDecayPctPer30Days`, `src/farmbench/engine/crop-quality.ts`) and read at sale.
- Wet holding and heating are persisted through `advanceWetHoldingClocks` and `siloHeatingRisk` (Night callers in `src/farmbench/engine/market-system.ts`).
- Harvest mints the lot with moisture/grade/test weight in `harvestToInventory` (`src/farmbench/engine/harvest.ts`) on the 48 lb/bu profile.

Evidence: source-verified.
