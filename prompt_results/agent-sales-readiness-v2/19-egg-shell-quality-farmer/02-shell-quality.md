# 02 — Shell quality: `eggShellQualityMultiplier` and where shell quality can move

Docs: `lat.md/livestock.md#Poultry lifecycle and hatchery` (layer lighting, molt, shell quality), `lat.md/enterprise-economics.md#Chains and sale paths`.
Source: `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` (line 265), `#eggLotShellMultiplier` (line 258), `#sellLivestockProduct` (lines 743, 1352, 1685), `src/farmbench/engine/poultry.ts#startForcedMolt` (line 614), `#layerLayMultiplier` (line 672), `#advanceLayerProgramNight` (line 889), `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` and `#eggLotGrade`.

## What works

`eggShellQualityMultiplier` is live and changes the payable price.

- `sellLivestockProduct` computes `shellQualityMultiplier = eggShellQualityMultiplier(state)` (line 743), folds it into `settlementStageMultiplier` at line 1352 (`productId === 'eggs' ? shellQualityMultiplier * eggHousingPremium : 1`), and reports it in the sale data (line 1685).
- The helper is a real weighted read of live state:
  - flock part: bird-weighted mean `batch.shellQualityPct` over laying batches, clamped to `[0.5, 1]`;
  - lot part: worst stored egg lot `grade` mapped to `B → 0.6`, `C → 0.5`, else 1;
  - contamination floor: `1 - eggLotContaminationShare(lot)`;
  - final: `max(0.25, min(1, min(flock, lot)))`, capped again by the contamination floor.
- Runtime (seed 1, 78-egg lot): shell 100 / lot grade A → multiplier 1, revenue 2,165 c; shell 70 / lot grade B → multiplier 0.6, revenue 1,169 c; shell 60 / lot grade C → multiplier 0.5, revenue 778 c.
- Shell quality also gates output: `layerLayMultiplier` multiplies by `min(1, shellQualityPct / 100)` (`poultry.ts:683`), so a lower shell value reduces both the number of eggs and their price.

## What is broken or missing

**1. Shell quality never falls naturally.**
Search for every writer of `PoultryBatchState.shellQualityPct` across `src/`: it is written only at:
- `poultry.ts:201` — `registerPoultryCycle` seeds a laying batch at `100`;
- `poultry.ts:517` — `placeChicks` sets `96`;
- `poultry.ts:654` — `startForcedMolt` subtracts `6` (floor 60);
- `poultry.ts:889` — `advanceLayerProgramNight` adds `4` when the 45-day molt recovery elapses.

There is no ageing, feed, heat, calcium or density path that lowers shell quality. The documented shell alert (`poultryAlerts` fires `< 80`) is therefore only reachable by repeated forced molts.

**2. The B-grade band is effectively unreachable inside one 365-day season.**
`eggChoreGrade` / `eggLotGrade` stamp `'B'` only when the weighted flock shell is `< 80`. With `startForcedMolt` −6, 45-day recovery +4 (net −2 per cycle), a fresh 100 % flock needs 9 molts:
- 100 → 94 →(45d)→ 98 → 92 → 96 → 90 → 94 → 88 → 92 → 86 → 90 → 84 → 88 → 82 → 86 → 80 → 84 → 74.
- The first `< 80` reading (74) lands on day ~361 of a 365-day year. Every molt also costs 2,500 c and sets lay to 0.15× for 45 days (`layerProductionFactor`), so the strategy is strictly value-destroying. B-grade shell payoff therefore exists in code and is unreachable as a strategy.

**3. Shell quality has no positive lever either.**
There is no care task, feed additive, photoperiod change or housing action that raises shell quality above the seeded 100 (the 45-day molt recovery only returns +4 up to 100). The `molt` action is the only shell mutation and it lowers the paid price and output for 45 days.

**4. The tier boundary is a cliff on the lot label only.**
`eggShellQualityMultiplier` returns `max(0.5, min(1, avg/100))` for the flock and a *second* grade-based factor (`0.6`/`0.5`) for the lot. A flock at 79 % gets both a ~0.79 productivity factor and a B lot (2 discounts), while 80 % stays grade A. This is a real cliff but its threshold can never be crossed organically.

## Fixes

1. Add a live, discoverable shell-quality lever and a natural decline: e.g. age-related shell decline in `layerAgeFactor`/`advanceLayerProgramNight` (laying hens lose shell quality with age), and a calcium/litter care effect from `CARE_TASK_SPECS` or `manage_litter` that can recover it.
2. Make the shell-grade payoff reachable: either lower the grade threshold to a band the flock can actually hit (e.g. 90/85) or start seeded flocks lower and let care lift them.
3. Keep one shell multiplier source of truth: `eggShellQualityMultiplier` currently multiplies the flock average *and* a duplicated grade haircut (`eggLotShellMultiplier`) on top of `qualityAdjustedPriceCents(grade)` — the B lot pays 0.9 × 0.6 = 0.54. Remove the duplicate so shell Pct and the grade label do not double-count the same signal.
4. Surface `shellQualityPct` and a projected cents/dozen in `eggLay` (see 01-orientation).
