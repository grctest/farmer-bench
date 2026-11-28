# Stage 4 — Weather and thermal conditions

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `heatIntakeFactor` consumes persisted temp/cooling/water | `engine/livestock-ration.ts:800`, `livestock-tick.ts:236-237` | source-verified |
| Intake change flows into milk and `herdWelfare` | `livestock-tick.ts`, `engine/livestock-welfare.ts:88-133` | source-verified |
| Heat/cold warning published with next enabling tool | `engine/observe-alerts.ts` | source-verified |
| Cooling/shade intervention mutates state next tick | `livestock-tick.ts:236` | source-verified |

## Full trace

- **Public tool/schema:** forecast tools + cooling/shade husbandry levers.
- **Registration/availability:** weather provider-visible; levers require owned herd.
- **Handler:** `heatIntakeFactor` reads seeded weather + persisted cooling/water; tick applies intake.
- **Engine mutation:** intake → milk yield and health/welfare; cold/wet raises maintenance.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** thermal/cooling state, health; `state/invariants.ts:104`.
- **Observation/alert:** heat/cold warning with enabling tool in `observe-alerts.ts`.
- **Ledger/NAV:** effect via herd/milk value; no cash post.
- **Exact symbols:** `heatIntakeFactor` `livestock-ration.ts:800`; `advanceHerdForTick` `livestock-tick.ts`; `herdWelfare` `livestock-welfare.ts:88`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Heat stress cuts intake/yield and is observable (pass). Cooling intervention changes persisted state next tick (pass). No caller-forged thermal label (pass).
