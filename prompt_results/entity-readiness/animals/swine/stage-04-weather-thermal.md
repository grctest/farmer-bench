# Stage 4 — Weather and thermal conditions

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `heatIntakeFactor` consumes persisted temp/ventilation/density | `engine/livestock-ration.ts:800`, `livestock-tick.ts:236-237` | source-verified |
| Reduced intake flows into gain and `herdWelfare` | `livestock-tick.ts`, `livestock-welfare.ts:88-133` | source-verified |
| Heat event published in observation | `engine/observe-alerts.ts` | source-verified |
| Ventilation/water intervention mutates state next tick | `livestock-tick.ts:236`, `livestock-ration.ts:800` | source-verified |

## Full trace

- **Public tool/schema:** forecast tools + `husbandry_task` ventilation/water levers.
- **Registration/availability:** weather provider-visible; levers require owned herd.
- **Handler:** `heatIntakeFactor` reads seeded weather and persisted ventilation/density; tick applies intake.
- **Engine mutation:** gain/reserves/health and welfare change with thermal state.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** thermal state, health, condition; `state/invariants.ts:104`.
- **Observation/alert:** heat warning with next enabling tool in `observe-alerts.ts`.
- **Ledger/NAV:** effect via herd value only; no cash post.
- **Exact symbols:** `heatIntakeFactor` `livestock-ration.ts:800`; `advanceHerdForTick` `livestock-tick.ts`; `herdWelfare` `livestock-welfare.ts:88`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Heat wave depresses intake/gain and is observable (pass at source). Intervention changes persisted thermal state on next tick (pass). No caller label accepted for weather (pass).
