# Gate 2 — Immediate and stateful (potato)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed pieces.
- Blight pressure is persisted through `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) and `potatoBlightPressure` (`src/farmbench/engine/crop-quality.ts:65`), then folded into lot quality.
- Cure/cellar outcomes are persisted on the lot (`potatoCureOutcome`, `src/farmbench/engine/crop-quality.ts:139`; `potatoCellarRotSharePct`; `rootHoldingDays:361`).
- Harvest mints the lot with bruise/grade in `harvestToInventory` (`src/farmbench/engine/harvest.ts`) on the root handling profile.
- Excess N caps grade via `potatoExcessNitrogenGradeFactor` (200 lb/ac reference, 1.12085 kg/ha, max 8% only above 1.5×).

Evidence: source-verified.
