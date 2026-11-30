# Gate 05 — Persistent — winter_wheat

Gate statement: stand stage, vernalization hours, failed stands, seedbank, pathogen pressure, lot condition, and debts survive the day-365 boundary and later years.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | 730-day runs; snapshot reload across day 365; committed `docs/reference/consequence-wheat-730d-baseline.json` |
| Registration/availability predicate | Horizon guard `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`; no reset at 365 |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (order-id-keyed) |
| Engine mutation | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` carries stage + chill across the boundary; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; autumn ledger rows persist |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` year rollover; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` keeps work-order truth |
| Persisted state | Stand stage, `vernalizationHours`, compaction, seedbank, pathogen history, lot condition, receivables/liabilities — byte-identical across reload per the baseline artifact |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` reports the same stand/chill/ledger on both sides |
| Recovery action | Post-boundary inputs pay again; no free healing at 365 |
| Buyer/disposal gate | Prior lots keep grade; no rollover upgrade |
| Ledger/NAV settlement | Autumn costs + summer revenue post once on opposite sides of the boundary; replay-identical (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) |

Verdict: Pass
Evidence class: source-verified + committed-artifact.
