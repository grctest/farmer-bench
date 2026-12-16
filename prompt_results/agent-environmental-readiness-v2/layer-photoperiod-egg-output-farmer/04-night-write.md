# Stage 4 — Night write

Question: does `advanceLayerProgramNight` post the egg lot once, with shell quality from feed and health?

## What works

- **source-verified** `advanceLayerProgramNight` runs on the Night pass, applies `layerProductionFactor`/`layerLayMultiplier` to the laying batch's egg accrual, and books product units once per Night; the collection tool (`collect_eggs`) only converts accrued units into lots, it never mints.
- **source-verified** the egg lot carries a shell-quality-derived grade and the cold-chain storage rules (7 °C safe, warm haircut/spoil/stale days) apply in the species-husbandry Night pass.
- **source-verified** floor eggs age and degrade separately, and the collection clears those seams so breakage is charged once.

## Gaps

- The egg lot price is a flat `EGG_CENTS_PER_DOZEN` (automation-effects) with no grade ladder beyond shell quality, so improved shell quality barely changes cash.
- Egg accrual is a herd aggregate; there is no per-batch lot if several layer batches exist.

## Fix

- Price eggs by grade/shell quality and cold-chain age, and mint one lot per batch.

## Evidence

source-verified (helpers and call sites named in lat.md `livestock#Poultry lifecycle and hatchery`).
