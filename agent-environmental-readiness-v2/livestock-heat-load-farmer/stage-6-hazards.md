# Stage 6 — Hazards

**Verdict: Partially ready.** Condition/thermal drift is real and shelter notices are posted, but heat has no leading hazard alert and the notice channel is Night-only and 3-item capped.

## What works

- Thermal health penalties reach `stressLoad` and health/condition (`livestock-tick.ts:1010-1015`), and `src/farmbench/engine/livestock.ts#conditionDrift` (`livestock.ts:274`) turns reserve/thermal state into condition drift.
- `src/farmbench/engine/livestock-reserves.ts#dailyMortality` is now called by the live settlement helper (`livestock-tick-helpers.ts:416-443`), carrying condition/health/sufficiency into head loss; thermal mortality from the ≥35 °C band is added at `livestock-tick-helpers.ts:427`.
- Shelter relief posts a Night `THERMAL_SHELTERED` notice (`livestock-tick.ts:205-214`) and wind-chill posts `COLD_STRESS_DANGER` (`:215-224`).
- The feed-hazard lot path now emits a named `FEEDHAZARD` notice on first offending night (`livestock-tick.ts:859-870`).

## What is broken / missing for an agent

- No heat-specific hazard trigger or alert: `observe-alerts.ts` has no `heat`/`thermal` herd alert (only crop flowering heat at `observe-alerts.ts:848`). The agent sees risk only by polling `weather`/`herds` or after `healthPct`/`avgWeightKg` falls.
- Husbandry notices (including the heat-intake string from `livestock-husbandry.ts:403-407`) are posted only at Night (`livestock-tick.ts:564-575`) and `herdDiscipline` truncates them with `notices.slice(0,3)` (`livestock-husbandry.ts:417`), so heat can be crowded out by ration/parasite messages.
- `noticeEnablingTool` has no `HUSBANDRY_DISCIPLINE` case, so the notice offers no next action.

## How to fix

- Add `heatAlerts()` to `buildObservation` with a leading threshold (tMax ≥32 °C and shelterKind open) and `enablingTool`/`action` naming the shelter tool; give heat its own notice code, drop the Night gate and segregate the 3-item cap.

## Citations

`lat.md/nutrient-herd-detail#Body condition and hazards`; `lat.md/tools#Observations`; `src/farmbench/engine/livestock-husbandry.ts:387-417`; `src/farmbench/engine/livestock-tick.ts:205-224,564-575,859-870,1010-1015`; `src/farmbench/engine/livestock-tick-helpers.ts:416-443`; `src/farmbench/engine/livestock.ts:274`; `src/farmbench/engine/observe-alerts.ts:921-979`.
