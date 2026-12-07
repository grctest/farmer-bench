# Stage 3 — Intake and ration response

Do heat-adjusted intake cuts actually flow into gain and milk math?

## What works

- `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:224-250`) computes a heat factor from `heatFactorForHerd` and seeds `gainMultiplier`/`yieldMultiplier` with it (`:285-286`; early-return path at `:276-277`). Downstream ration, bunk, cold-wet and bedding factors multiply the same variables (`:303-359`, `:528-603`).
- In the tick, the discipline multipliers reach realized gain and product yield (`src/farmbench/engine/livestock-tick.ts:872-906`, consumed by `livestock-tick-helpers.ts:534-553`).
- Heat is priced into reported loss and mortality: `heatLossCents` and `HERD_ATTRITION` notice (`livestock-tick.ts:854-861`, `:911-925`), `consequenceMortality` (`:939-942`), and `thermalLoadMultiplier` on mortality rate (`:888-905`).
- The unmanaged-layer baseline is explicit: `baselineHeatFactor = heatIntakeFactor(runWx.tMaxC)` only for `layer` herds not under management (`livestock-tick.ts:836-839`).

## What is broken or missing

- **Double heat penalty for unmanaged layer flocks.** `herdDiscipline`'s early return already sets `gainMultiplier`/`yieldMultiplier` to `heatFactor` (`livestock-husbandry.ts:276-277`), and the tick then multiplies in `baselineHeatFactor` again for the same unmanaged layer herd (`livestock-tick.ts:836-839`, `:876-883`). The comment says the baseline exists so it is "not discounted twice", but the early return already applied it.
- **`thermalFactor` is divided out and multiplied back.** `baseGainMultiplier = discipline.gainMultiplier / thermalFactor` and then `effectiveDiscipline.gainMultiplier = baseGainMultiplier * … * thermalFactor` (`livestock-tick.ts:872-901`). The heat factor computed in `thermalReserveForHerd` cancels for gain/yield; only the separately computed factor inside `herdDiscipline` survives. Two computations of the same concept diverge, and the cancellation is easy to break.
- Two heat-intake paths use different inputs: `heatIntakeFactor(runWx.tMaxC)` (baseline) versus `heatFactorForHerd` (humidity, airflow, density, water, shelter). They can disagree on the same day.

## Evidence

- `src/farmbench/engine/livestock-husbandry.ts:224`, `:276`, `:285`
- `src/farmbench/engine/livestock-tick.ts:836`, `:872`, `:888`
- `src/farmbench/engine/livestock-ration.ts:1011` (`heatFactorForHerd`)
