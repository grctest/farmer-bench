# Gate 2 — Immediate and stateful (winter_wheat)

Verdict: **Pass (source-derived; not re-probed).**

- `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) persists the autumn `cropStand` with `vernalizationHours` accumulated by `vernalizationProgress` (`src/farmbench/engine/phenology.ts:1063`).
- An unmet chill requirement holds the stand vegetative through `vernalizationSatisfied` (`phenology.ts:1085`); this is persisted stage state, not a notice.
- Winterkill/frost mutates stand status/quality through `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Harvest completion (`applyHarvestCompletion`, `src/farmbench/engine/crop-completion-harvest.ts:589`) mints the grain lot and, because `winter_wheat` carries `straw_yielding`, a `straw-bedding` lot (`crop-completion-harvest.ts:574-585`).
- Skipped Feekes spray leaves `advancePestPressure` (`src/farmbench/engine/agronomy.ts:940`) writing `infectionPressure`/DON risk.

Evidence: source-verified.
