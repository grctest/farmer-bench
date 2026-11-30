# Stage 3 — Farming leased acres

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`order_input`, `plant_field`, `irrigate_field`, `harvest_field`, `activate_work_order`; new fields enter normal agronomy/scheduler paths, water rights/leases sufficient, no owned-land assumption blocks production.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Input/field/water/scheduler tools registered once. | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `field-work.ts#fieldWorkToolEntries`; `scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| Reachable | Leased fields materialize as plantable fields; water rights checked independently. | `state/land-state.ts#LandParcelState`; `water-rights.ts#checkIrrigationFeasibility` | source-verified | Pass |
| Executed | Handlers run agronomy/work orders on leased fields identically to owned fields. | `engine/agronomy.ts#createAgronomySystem`; `scheduler/index.ts#runScheduler` | source-verified | Pass |
| Effective | Planting/irrigation/harvest mutate field/crop state; work orders bind qualified resources. | `field-work.ts`; `water-operations.ts` | source-verified | Pass |
| Observable / recoverable | Field status and enabling tools disclosed. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Crop fields persist; invariants validated after mutation. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second crop cycle structurally available; crop margin not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** five named tools.
- **Registration / availability predicate:** field/materialization and water rights.
- **Handler:** agronomy and work-order actions on leased fields.
- **Engine mutation:** field/crop/inventory state persisted.
- **Scheduler / Night caller:** `runScheduler` with field binding.
- **Persisted state / invariants:** field ids unique.
- **Observation / alert:** notices with enabling tools.
- **Ledger / NAV / settlement:** input costs posted once; crop sales to revenue.

## Positive path

Plant and harvest a leased field; assert normal agronomy/work-order paths and no owned-land gate.

## Negative / guard path

Irrigate without water rights; assert typed rejection with unchanged field state.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
