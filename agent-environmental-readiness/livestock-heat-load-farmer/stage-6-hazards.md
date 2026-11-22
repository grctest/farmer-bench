# Stage 6 — Hazards

Heat hazards do land real damage: the tick's thermal health penalty flows into `healthPct`, `stressLoad` and `conditionDrift`, so a hot spell erodes condition and eventually health. But there is no heat-specific hazard trigger or warning — the only heat notice is a free-text husbandry notice at Night, the documented `feedHazardTrigger` helper has no callers, and the observation's only attrition alert waits until health has already fallen below 40. Warnings therefore do not precede losses for this persona.

## What works

- Thermal health damage is applied twice: directly to `healthPct` via `adjustedHealthPct` (`thermal: thermalHealthPenalty`, `src/farmbench/engine/livestock-tick.ts:241,903-917`) and indirectly through `stressLoad = min(1, thermalHealthPenalty/4 + disease + overstock*0.25)` (`:822-827`) into `updateLivestock` (`src/farmbench/engine/livestock.ts:188,257`). [[lat.md/nutrient-herd-detail#Body condition and hazards]]
- `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts:130`, called at `livestock.ts:252-260`) moves `conditionScore` and `healthPct` using `thermalStress`; `bodyConditionScore` is computed in the tick (`livestock-tick.ts:714-720`) and `bcsTrend` is exposed by tool handlers (`src/farmbench/tools/registry/animal-care.ts`, `foundation.ts`).
- The `THERMAL_SHELTERED` notice (`livestock-tick.ts:171-179`) does confirm when shade cut the load, and a generic high-severity `attrition_risk` alert fires when `healthPct < 40` or disease is active (`src/farmbench/engine/observe.ts:2042-2052`). [[lat.md/tools#Observations]]
- Heat-driven *mortality* exists in code but cannot fire in a one-year run (stage 2, F-03), so the observable hazard is condition/health drift rather than deaths.

## What is broken or missing for an AI agent

- **No heat hazard trigger/warning before damage.** `feedHazardTrigger` (`src/farmbench/engine/livestock-depth.ts`) is defined but has **no production caller** — the tick's feed-hazard downgrade uses a different helper, `feedHazard` (`livestock-tick.ts:674-708`). Nothing evaluates "heat hazard" as an event with a lead time; the intake/health/condition haircut is simply applied.
- **The only heat notice is late, generic and capped.** `herdDiscipline`'s string notice (`livestock-husbandry.ts:344-350`) is copied only at Night and after `notices.slice(0,3)` (`livestock-tick.ts:369-380`; stage 3), and `buildObservation` has no heat alert or `enablingTool`. The agent learns heat hurt only from the resulting `healthPct`/`avgWeightKg` deltas, which it must compare across days itself.
- **Condition drift is not called out.** `conditionScore` changes silently in `updateLivestock` (`livestock.ts:252-260`); `HerdObservation` does not even include `conditionScore` (`observe.ts:193-210`), so the leading indicator of heat damage is invisible in the daily view.
- **The attrition alert is reactive, not preventive.** `healthPct < 40` (`observe.ts:2042-2052`) is far below the level at which shade would have helped; by the time it fires, condition and gain are already lost.

## How to fix

- Add `conditionScore` and `conditionTrend` to `HerdObservation` (`observe.ts:193-210,708-748`) and a `heatRisk` alert at the 32 °C crossing with `enablingTool: 'manage_livestock'`, `action: 'shelter'`, so the warning precedes the drift.
- Wire or retire `feedHazardTrigger`: if it is meant to be the heat/feed hazard signal, call it from `herdDiscipline` and feed its result into `buildObservation` alerts; otherwise delete it to remove the false documentation promise in [[lat.md/nutrient-herd-detail#Body condition and hazards]].
- Make the `HUSBANDRY_DISCIPLINE` heat notice its own code (e.g. `HEAT_INTAKE_CUT`) with structured data (`tMaxC`, multiplier) and stop gating it on Night so daytime heat cuts are visible the same phase they apply.
- Recalibrate the mortality leg (F-03) so a hot day can also produce a named loss event, and assert in a seeded test that warnings precede the health/condition drop.

## Evidence

Source-verified: `livestock-reserves.ts:130`; `src/farmbench/engine/livestock.ts:188,252-260`; `livestock-tick.ts:241,674-708,714-720,822-827,903-917`; `livestock-husbandry.ts:344-355`; `livestock-depth.ts` (`feedHazardTrigger` defined, no callers); `observe.ts:193-210,2042-2052`; `tools/registry/animal-care.ts`, `tools/registry/foundation.ts` (`bcsTrend`). Runtime probe blocked by EIO. See folder README.
