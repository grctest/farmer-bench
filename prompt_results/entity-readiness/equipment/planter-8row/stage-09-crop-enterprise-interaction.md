# Stage 09 - Interaction with the crop enterprise

**Stage question:** Does a `plant` order flow through `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` into persisted stand, population, depth and field history; does an uncalibrated planter change the stand; are `no_till_coulter` and `precision_seed_meter` real options that require `plant` and change field state; does implement weight feed compaction?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Stand/population/quality written at completion | `src/farmbench/engine/crop-completion.ts` lines 882-965 | source-verified | Confirmed |
| Calibration changes population and quality | same, lines 911-941 | source-verified | Confirmed |
| `precision_seed_meter` supplies a precision plate | same, lines 947-965 (`PRECISION_METER_ESTABLISHMENT_FACTOR`) | source-verified | Confirmed |
| Options require `plant` capability | `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1126-1140); `#factoryOptionCapabilityMismatch` (1188-1197) | source-verified | Confirmed |
| Implement weight feeds compaction | `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` (389-445); `src/farmbench/engine/crop-completion.ts#compactionUplift` call (line 1187) | source-verified | Confirmed |
| `no_till_coulter` has no no-till effect | only weight/price in `MACHINE_FACTORY_OPTIONS`; not read in `crop-completion.ts` | source-verified | Gap |

## Trace

`plant` order -> `applyFieldOperationCompletion` -> `applyCropWorkOrderCompletion` -> `calibrationSource` -> population/quality factors -> field stand/history. Configure -> `configure_machine` stamps `installedOptions` and `implementWeightKg` -> completion -> `compactionUplift`.

## Source-verified specifics and gaps

- The plant-to-stand loop is not record-only: stand, population and quality are persisted and the uncalibrated penalty is real (source-verified).
- `no_till_coulter` is a real priced option but only adds 250 kg of weight (which increases compaction) and has no no-till residue/capability effect (P8-03, Medium).
