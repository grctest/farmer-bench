# Gate 2 — Immediate and stateful (corn)

Verdict: **Pass (source-derived; not re-probed).**

The first material effect of a planting/late-planting/frost event is persisted, not advisory:

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) creates the `cropStand` through `createCropStand` (`src/farmbench/engine/phenology.ts`) and debits seed/inputs; a stand is a persisted field record.
- Planting fitness (date, herbicide carry-over, unharvested carry-over) is folded into the same persisted planting-fitness product (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`).
- Frost/drown/hail/heat kills resolve through the ordered verdict `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`), which mutates stand status/quality; a failed stand is persisted.
- Skip-spray: `advancePestPressure` writes `infectionPressure` on the stand (`src/farmbench/engine/agronomy.ts:940`), and `dailyQualityProduct` (`src/farmbench/engine/phenology.ts`) folds stress into the cumulative quality product each day.
- Harvest: `harvestToInventory` (`src/farmbench/engine/harvest.ts`) is the single lot-mint choke point; it stamps moisture, grade, test weight, bruise/sprout/variety identity.

Persisted state: `cropStand` (stage, `growthGdd`, `cumulativeQuality`, `infectionPressure`), field soil pools, inventory lot. No notice-only effect is counted as a consequence.

Evidence: source-verified.
