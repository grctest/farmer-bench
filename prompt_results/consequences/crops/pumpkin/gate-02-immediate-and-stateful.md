# Gate 2 — Immediate and stateful (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the stand and debits seed.
- Frost and chilling mutate persisted lot quality: `pumpkinFrostInjuryPct` (`src/farmbench/engine/crop-quality.ts:2166`) and the chilling share stamped by `produceHoldingLoss` (784-840) inside `harvestQualityOverlay` (1415) and the storage tool (3145).
- Hand-pick completion mints a produce lot through `harvestToInventory` (`src/farmbench/engine/harvest.ts`) with bruise/grade stamps.
- `postharvestProduceGrade` (`src/farmbench/engine/postharvest.ts:651`) caps grade by persisted storage loss, bruise and chilling.

No notice-only effect is counted. Evidence: source-verified.
