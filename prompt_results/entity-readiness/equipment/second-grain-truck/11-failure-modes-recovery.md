# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional.** Evidence class: **source-verified** for code paths; rollback behavior is **source-verified**, not runtime-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All rejection codes registered in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`. |
| Reachable | PASS | Gates fire before any mutation; enabling tools named in `data`. |
| Executed | PASS | Dispatcher classifies handler errors and rejects without committing state. |
| Effective | PASS | Rejections leave cash, hours, inventory and grain unchanged. |
| Observable and recoverable | PASS | Specific codes + `enablingTool` for each failure. |
| Settled and durable | PASS | Invariant failures return pre-call state; no partial ledger post. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** All machinery/logistics tools; `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`) and `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, 354) reject malformed calls before the handler.
- **Registration/availability.** `isKnownToolCode` (`tool-codes.ts`) gates returned codes; an unregistered code becomes `HARNESS_ERROR` (dispatcher.ts 1575–1588).
- **Handler / dispatcher.** `invokeToolCore` (dispatcher.ts 1084+) normalizes/validates args (1361–1362), calls `tool.invoke` (1555), classifies exceptions (1557–1574): engine rejections keep their stable code, shape errors become `VALIDATION_ERROR`, true faults become `HARNESS_ERROR` with `harness:true`. Invariant or catalog-reference violations return a rejected envelope on the pre-call state (1618–1639). Batch calls snapshot mutable state at 1799 and restore on failure.
- **Engine mutation guards.** `haulLoadGate` (`crop-haul.ts#haulLoadGate`, 387–455) refuses `NO_CAPABLE_EQUIPMENT`, `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`. `cdlGateForHaul` (`src/farmbench/engine/task-assignments.ts`, 312) returns `REGULATORY_BLOCK` with distance/exempt miles. `refuel` returns `TANK_FULL`, `TANK_CAPACITY`, `POWER_UNIT_REQUIRED`, `INSUFFICIENT_FUNDS`. `lay_up_machine` returns `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`. `repair_machine` returns `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`. `sell_machine` returns `SALE_REQUIRES_LIEN_RELEASE`, `LEASED_MACHINE`, `MACHINE_IN_USE`. `calibrate_equipment` returns `MACHINE_LAID_UP`, `FROZEN_GROUND`, `CALIBRATION_NOT_APPLICABLE`.
- **Scheduler/Night caller.** A breakdown or dry tank pauses only the affected order (`machinery-system.ts`, 511–599); the machinery system publishes notices with enabling tools (`machinery-system.ts`, 654–661).
- **Persisted state/invariants.** Rejected tool envelopes do not commit `result.state`; `assertStateInvariants` runs on any committed state (dispatcher.ts 1620).
- **Observation/alert.** `TOOL_RESULT_CODES`/`isKnownToolCode` and per-code `enablingTool` fields; `buildObservation` exposes alerts/deadlines.
- **Ledger/NAV settlement.** Handler ledger posts occur only after all gates pass (e.g. `haul_load` freight posted at 1230 only after activation succeeds, and the activation-rejection path returns `result.state` with booking unconsumed at 1216–1227).
- **Exact source symbols.** `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `#classifyToolError`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`; `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`.

## Entity-specific checks (failure enumeration)

| Failure | Code | Non-destructive? | Next enabling tool |
|---|---|---|---|
| Empty tank | `FUEL_RESERVE_LOW` notice / dry pause | yes — `fuelBurnAgainstReserve` consumes only usable litres; order pauses | `refuel` |
| Overweight axle (Feb–Apr) | `AXLE_FROST_LIMIT` / `SPRING_FROST_AXLE_LIMIT` | yes — gate before bind | `reschedule` / reduce load |
| GVW breach | `GVW_BREACH` | yes | `reduce_bushels` |
| Beyond payload | `PAYLOAD_EXCEEDED` | yes | `reduce_bushels` |
| Out-of-exemption distance | `REGULATORY_BLOCK` | yes — caller km ignored | `manage_workforce` (CDL) |
| Shared-elevator queue delay | `SLOT_FULL` + `nextAvailableDay`; `queueWaitHours` | yes | `schedule_delivery` |
| Muddy approach | `MUD` wear/fuel multiplier + `trafficOverride` refusal | yes | reschedule / accept priced override |
| Cold-start refusal | `coldStartFailureRisk` 0.25 + `FROZEN_GROUND` for calibration | yes | `refuel` (winter grade) / `lay_up_machine` |
| Missing parts | `PARTS_UNAVAILABLE` | yes | `repair_machine` with stocked part |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes | `release_lien` |
| One-unit breakdown | `MACHINE_OUT_OF_SERVICE` / paused order | yes — only that unit | `repair_machine` / `schedule_maintenance` |

A rejected haul returns the pre-call state (no grain moved, no cash minted, no hours consumed) because `hauling` gates run before work-order creation and the activation rejection path returns `result.state` before the freight ledger post (logistics.ts 1196–1227).

## Findings

- No stage-specific finding. TR2-QUEUE-IDLE-UNPOSTED is an economic posting gap, not a rejection/rollback defect.

Back to the [pack index](README.md).
