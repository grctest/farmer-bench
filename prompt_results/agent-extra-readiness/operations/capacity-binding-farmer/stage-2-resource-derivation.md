# Stage 2 - Resource derivation

Does `capacityResourcesForState` reflect the live state's real slots?

## What works

`capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:362-427`) derives, not guesses:

- `crew: 1 + employed` from workers actually on payroll (`:367-370,408`), with an `effectiveCrewHoursFactor` from onboarding, instruction clarity and fatigue (`:371-390,409`).
- `machines` from the delivered, serviceable fleet minus grounded units; a farm with no machines falls back to `base` (`:391-413`).
- `trucks` strictly from serviceable grain trucks (`:400-402,414-417`), never a phantom floor.
- `nightLights` from the installed, powered lighting control (`nightLightsForState`, `:344-349,419`); `fatigueMultiplier`, `slipRisk`, `sleepDebt` from wellbeing (`:420-425`).

Live callers exist on both sides of the benchmark:
- Tick dispatch: `runScheduler` (`src/farmbench/engine/scheduler/index.ts:700-704`, catalog-aware) and the scheduler system's capacity snapshot (`:2219-2223`).
- Tools: `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:199-204`), activation (`src/farmbench/tools/registry-work-order-activation.ts:152-155`), zone binding (`src/farmbench/tools/registry-work-order-zones.ts:274-277`), crop-order activation (`src/farmbench/tools/registry-work-orders.ts:2550-2553`), herd work and animal care (`src/farmbench/engine/herd-work.ts:210`, `src/farmbench/tools/registry/animal-care.ts:174,471`), observation gates (`src/farmbench/engine/observe-views.ts:1663,4667`), the dispatcher session/tool context (`src/farmbench/runner/dispatcher.ts:408,1460`), and `capacityTruthView` (`src/farmbench/engine/scheduler/capacity.ts:990`).
- No published helper was found without a caller; the function is exported publicly through the engine barrels.

## What is broken or missing

- **`FB-04-01` (Low): catalog-aware and catalog-blind callers coexist.** `capacityResourcesForState` takes an optional `catalog` and excludes yard-only specialists when supplied (`:391-398`; `isYardOnlyMachine` `:316-333`). The tick dispatch passes `equipment` (`scheduler/index.ts:700-704`), `get_action_capacity` passes it (`registry/scheduler.ts:199-204`), but the dispatcher's session capacity and the activation/zone/observation callers do not (`runner/dispatcher.ts:408,1460`; `registry-work-order-activation.ts:152-155`; `registry-work-order-zones.ts:274-277`; `registry-work-orders.ts:2550-2553`; `observe-views.ts:1663,4667`). A yard-only `construct` implement thus inflates the tool-side machine count by one relative to dispatch.
- `crew: 1 + employed` ignores unavailable workers at the resource level; availability is applied later by `availableOperatorIds`/`workerAvailable` (`scheduler/index.ts:1222,1924`), which is fine but means the raw `crew` count is not the usable count.

## How to fix

- Thread the equipment catalog through every `capacityResourcesForState` call (the dispatcher already has `session.run.catalog`; activation receives `catalog.equipment`).
- Optionally make `catalog` required for state-derived callers, with an explicit `undefined` only for pure/no-state tests, so the parity gap cannot reappear.

## Evidence

- `src/farmbench/engine/scheduler/capacity.ts:316-333,362-427,990`; `src/farmbench/engine/scheduler/index.ts:700-704,2219-2223`; `src/farmbench/tools/registry/scheduler.ts:199-204`; `src/farmbench/tools/registry-work-order-activation.ts:152-155`; `src/farmbench/tools/registry-work-order-zones.ts:274-277`; `src/farmbench/tools/registry-work-orders.ts:2550-2553`; `src/farmbench/engine/observe-views.ts:1663,4667`; `src/farmbench/engine/herd-work.ts:210`; `src/farmbench/tools/registry/animal-care.ts:174,471`; `src/farmbench/runner/dispatcher.ts:408,1460`.
- `lat.md/scheduler.md#Capacity`.
- Runtime: not re-probed.
