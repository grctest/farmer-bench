# Stage 2 — Draw

**Verdict: Functional — one litre per tick is debited from persisted colony state.**

## Design intent

`lat.md/livestock.md#Apiary` describes the colony ration; `lat.md/weather.md#Daily weather` supplies heat/drought.

## What works

- [source-verified] `COLONY_WATER_L_PER_TICK = 1` and `COLONY_WATER_DEFAULT_L = 4` (`bees.ts:71,73`); `consumeColonyWater` (`:115-125`) draws `min(max(0,reserve), 1)` and returns the remaining litres.
- [source-verified] The apiary Night tick calls it for every colony and writes `waterL` into the colony state before update (`bees.ts:1104-1107`).
- [runtime-probed] An empty colony returns `{waterL:0, nectarFactor:0.5, healthLoss:0.5, stressed:true}`; a full reserve draws exactly 1 L with neutral factors.

## What is broken or missing for the agent

- [source-verified] The default reserve of 4 L means an unwatered colony becomes stressed after four ticks (one day) with no recorded action; this is a fast fail-closed default, not a gap (not a finding).
- [source-verified] The draw is constant across temperature; hot conditions do not increase litres per tick (calibration note, low, folded into H-03).

## How to fix

- Optionally scale the draw by heat for the hot-dry lens, keeping `COLONY_WATER_L_PER_TICK` as the baseline.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: consumeColonyWater (:118) debits the documented litres from persisted state.
