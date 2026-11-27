# Stage 2: Window planning

Compare planting slopes, calibrated soil-temperature gates, frost-tender overrides, final dates and remaining GDD; verify March run-day to Jan insurance-date conversion.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

Engine-only composition: `timing-curves.ts` curves, `water-rights.ts#frostPlantingGate`, `phenology.ts`; no separate public planning tool is advertised.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | timing-curves.ts#calibratedPlantingYieldFactor et al. | source-verified | Pass — helpers exist |
| Reachable | engine helpers via plant_field / stands | source-verified | Pass |
| Executed | crop-completion.ts:760; crop-zones.ts:349 | source-verified | Pass — live callers |
| Effective | timing-curves.ts:404/424/969/982 | source-verified | Pass — yield and coverage factors |
| Observable | registry-work-order-planting.ts:255-267 warnings | source-verified | Pass |
| Settled/durable | crop-completion.ts:756 Jan conversion | source-verified | Pass |
| Repeatable | pure curves timing-curves.ts:224-238 | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** No standalone tool; planning is a composition of the stage-1 reads and engine curves.
- **Registration and availability predicate:** Reachable through `plant_field` and crop stands; no active-domain prerequisite beyond field ownership.
- **Handler / dispatcher validation & normalization:** No handler; `collectPlantingWarnings` builds `past_final_planting:...:uninsured`, stone-load and no-contract notices (registry-work-order-planting.ts:255-275).
- **Engine mutation:** No state mutation at planning time; curves are pure functions of crop, day and temperature.
- **Scheduler / Night caller:** No Night caller; factors consumed at crop completion.
- **Persisted state and invariants:** Final dates come from `finalPlantingDayForCrop`/`FINAL_PLANTING_DAYS`; `janDayOfYearFromRunDay` converts the March-based run day (crop-completion.ts:756).
- **Observation / alert / recovery:** Warnings are non-destructive response data with enabling tools.
- **Ledger / NAV settlement:** Yield/coverage factors are priced only at completion.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
