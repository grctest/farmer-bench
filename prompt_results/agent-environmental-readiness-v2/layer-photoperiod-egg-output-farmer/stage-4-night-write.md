# Stage 4 — Night write

**Verdict: Functional, but the authority is split — `advanceLayerProgramNight` does not post egg lots itself.**

## Design intent

`lat.md/crops.md#Crops and soil` and `lat.md/finance.md#Night settlement` describe settlement paths; the prompt names `advanceLayerProgramNight` as the night writer.

## What works

- [source-verified] `advanceLayerProgramNight` (`poultry.ts:506-590`) is called from the labor/night system (`labor-system.ts:695`) and advances rearing→laying transitions, molt recovery, shell quality and herd age.
- [source-verified] Egg units accrue in the nightly livestock tick via `productUnitsPerHead`, which multiplies `dailyProductUnitsPerHead × yieldMultiplier × layerCycle.multiplier` (`livestock-tick-helpers.ts:549-557`); `layerCycle` comes from `layerProductionFactor` (`:353`).
- [source-verified] `species-husbandry.ts#collect_eggs` books accrued units into `eggsCollectedDozens` once per day (`:233-277`), and the egg collector automation mints a saleable `productId: 'eggs'` lot (`automation-effects.ts:132-202`).

## What is broken or missing for the agent

- [source-verified] The prompt's named seam is misleading: `advanceLayerProgramNight` posts no egg lot (L-04, low). The real authority is the livestock-tick/collection path above. This is a documentation/citation issue, not a functional dead end.

## How to fix

- Cross-link `advanceLayerProgramNight` to `productUnitsPerHead`/`collect_eggs`/`automation-effects` in the tool and lat docs so the posting authority is unambiguous (L-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: advanceLayerProgramNight (labor-system.ts:779) posts once; citation is stale (Low). Open lens-level caveats: Low Stale posting-authority citation (see findings-and-fixes.md).
