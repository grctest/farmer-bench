# Stage 12: Failure modes and recovery

Verdict: **Functional**. Each guard is coded, non-destructive and leaves a disclosed next tool.

## Evidence matrix

| Guard | Code / source | Destructive? | Next enabling tool |
|---|---|---|---|
| Non-trafficable ground | `FIELD_NOT_TRAFFICABLE` (`src/farmbench/tools/registry/field-work.ts:195-205`) | No order | Dry out / `trafficOverride` |
| Missing tractor | `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE` (`machine-capability.ts:1074-1096`) | No | `configure_machine` |
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (`machinery.ts:949-963`) | No | Bind a ≥75 hp tractor |
| Unqualified operator | operator gate; `OPERATOR_EXHAUSTED` on resume (`src/farmbench/engine/scheduler/carry-over.ts`) | No | Hire/train/assign |
| Dry tank | `FUEL_EMPTY` (`machine-capability.ts:302-316`); dry pause (`machinery-system.ts:596-608`) | No | `refuel` |
| Grounded condition | `MACHINE_OUT_OF_SERVICE` (`machine-capability.ts:186-197`); pause (`machinery-system.ts:346-355`) | Order paused | `repair_machine`/`schedule_maintenance` |
| Overdue service | `DUE_SERVICE` (`machine-capability.ts:207-219`) | No | `schedule_maintenance` |
| Cold start in a freeze | `COLD_START_REFUSED` (`machine-capability.ts:286-300`) | No | Winter diesel/thaw |
| Immature cover | `PRECONDITION_FAILED` from `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:450-452`); no N credit from a thin cover | No | Wait for biomass |
| Rejected quote or sale | repair gates; reserve not met (`machinery.ts:2091`); relist fee (`machinery-auction.ts:364`) | Machine retained | Retry or sell elsewhere |

## Recovery integrity

- No path mints cash or duplicates the machine: once-per-field-year cover credit watermark (`crop-operations.ts:1510-1530`), duplicate-buy refusal, balanced ledger.
- No half-applied termination: the stand removal, N credit, residue and history write happen in one returned state.
- No stranded queued order: queued orders carry enabling hints and the auto-resume decision path.
- `assertStateInvariants` runs on every post-invoke state (`src/farmbench/runner/dispatcher.ts`).
