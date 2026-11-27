# Stage 9 — Field-worker duties and interactions with crops, herds, machines and stakeholders

**Stage verdict: Partially functional.** Field chores reach real domain state (watering rounds, care tasks, upkeep, soil-test worker binding), and soil-test latency is real but read-time gated rather than resolved by a night pass as described.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `assign_task` and `soil_test` exposed once (source-verified) |
| Reachable | PASS | Field/target/worker validation (source-verified) |
| Executed | PASS | `applyChoreEffect` mutates domain seams (source-verified) |
| Effective | PARTIAL | Real effects for water/feed/upkeep; scouting writes field observation (source-verified) |
| Observable | PARTIAL | `buildObservation` does not expose pending soil-test/field-worker ramp (source-verified) |
| Settled | PASS | Soil-test record persisted with `availableAt` (source-verified) |
| Repeatable | PASS | Latency recomputed from clock (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `assign_task` chore effects for water/feed/parts/fence/ditch | `src/farmbench/tools/registry/labor.ts:114-186` | source-verified |
| `soil_test` accepts `workerId`, charges hours/fatigue | `src/farmbench/tools/registry/field-work.ts:614-730` | source-verified |
| `createSoilTestRecord` sets `availableAt` from 1–3 business days | `src/farmbench/engine/soil-test.ts:343-425,310` | source-verified |
| `soilTestResultAvailable` gates reads | `src/farmbench/engine/soil-test.ts:430` | source-verified |
| Read gate consumed by observe and w3-read-tools | `src/farmbench/tools/registry/observe.ts:717,888; w3-read-tools.ts:298` | source-verified |

## Full trace

- **Public tool + schema.** `assign_task` and `soil_test` (`field_work` domain, phase `*`). _[source-verified]_
- **Handler.** `soil_test` binds worker via `workerAvailable`, charges hours/fatigue; `assign_task` applies `applyChoreEffect`. _[source-verified]_
- **Engine mutation.** Field `soilTests` record, `taskAssignments`, care/water/upkeep seams. _[source-verified]_
- **Scheduler / Night.** No night-pass soil-test resolution; result generated at submit and gated by `availableAt` on read. _[source-verified]_
- **Persisted state.** `availableAt` and `turnaroundBusinessDays` persisted on the test record. _[source-verified]_
- **Observation.** `get_observation`/`w3-read-tools` hide unavailable results. _[source-verified]_
- **Ledger / NAV.** Soil-test cost posted per composite; worker hours priced. _[source-verified]_
- **Exact symbols.** `applyChoreEffect`, `createSoilTestRecord`, `soilTestResultAvailable`, `buildObservation`. _[source-verified]_
- **Evidence class.** Source-verified; No runtime probe was performed (no operator authorization); dispatcher success is **not runtime-probed**. _[source-verified]_

## Consequence

Field duties do change real state, but the advertised `soil_test` 'pending result resolved by night pass' model is inaccurate: results are pre-generated and gated by `availableAt` at read time. See FW-06.
