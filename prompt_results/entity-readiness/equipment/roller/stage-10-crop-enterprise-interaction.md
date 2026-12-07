# Stage 10 — Interaction with the crop and enterprise served

**Stage question:** Does a roll actually move crusting/emergence/residue-contact state for the target crop, is a wrong-crop or out-of-window pass refused or consequential, and does the rolled field persist through `runTick`?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Roll branch updates crust/emergence | `engine/crop-operations.ts:2010-2095` | source-verified | true |
| In-window fit roll breaks crust | `engine/crop-operations.ts:2028-2035` | source-verified | true |
| Wet roll adds crust penalty | `engine/crop-operations.ts:2032-2035` | source-verified | true |
| One yield leg per stand | `engine/crop-operations.ts:2023-2027` | source-verified | true |
| Out-of-window post-sowing roll refused | `registry-work-order-activation.ts:231-262` (`ROLL_WINDOW_CLOSED`) | source-verified | true |
| Pre-plant roll allowed | same (stand undefined) | source-verified | true |
| Crusting curve | `engine/timing-curves.ts:481` (`crustingEmergenceLossFraction`) | source-verified | true |
| Persists through tick | `engine/state/field-state.ts`; `engine/tick.ts:87` | source-verified | true |

## Trace

`start_work_order(roll)` -> `activate_work_order` (window gate) -> scheduler completion -> `applyFieldOperationCompletion` roll branch -> `crustRain48hMm`, `crustLossPct`, `emergedPlantsPerAcre`, `lastRollYearIndex/Day` -> persisted -> later emergence/yield reads the stand.

## Specifics and gaps

- A post-sowing roll outside `ROLL_WINDOW_DAYS = 5` (`engine/timing-curves.ts:1153`) is refused before fuel/wear are charged.
- The pass is single-use per stand for the yield leg; repeat passes still settle residue but cannot double-dip.
