# Stage 3 — Intake and ration response

**Question:** do heat-adjusted intake cuts drive gain and milk math?

## Source-verified caller chain

1. `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:209-249` computes `intake = heatIntakeFactor({ tMaxC, relativeHumidityPct, airflowHours: herd.ventilationAirflowHours, densityRatio: head/housingCap, waterAvailable: waterReserveL>0 })` for every herd at tMax ≥32, then sets `gainMultiplier = heatFactor` and `yieldMultiplier = heatFactor` (`:284-285`).
2. `src/farmbench/engine/livestock-tick.ts:506` multiplies weight gain by `discipline.gainMultiplier`; `livestock-tick.ts:737-742` applies a separate `baselineHeatFactor` for unmanaged layers; `:1239-1240` passes `effectiveYieldMultiplier` into `herdSufficiency`, which drives milk (`lat.md/livestock-systems#Nutrition and growth`).
3. `thermalReserveForHerd` (`livestock-tick.ts:230-253`) also calls `heatIntakeFactor` twice (baseline vs levered) to derive a bounded multiplier on **thermal health penalty and mortality**, not on feed demand. The code comments explicitly state the levers are state-owned, never tool arguments.
4. Ration completeness (`evaluateRation`, `livestock-husbandry.ts:289-324`) multiplies into the same gain/yield multipliers, so a heat-cut and an incomplete ration compound rather than overwrite.

## Gaps / broken

- There are **two heat-intake calls per tick** in different modules with different purposes; they can disagree if one uses herd seams and the other does not. They share `heatIntakeFactor` but not a single computed value.
- `heatIntakeFactor`'s `airflowHours` benefit only applies when `factor < 1` (`livestock-ration.ts:833`), so buying ventilation on a mild day has no effect (intended), and no dedicated `cooling` asset exists beyond `ventilationAirflowHours` and `shelterKind`.

**Verdict:** works — intake cuts reach gain and milk through discipline multipliers. **Runtime-probed: none.**
