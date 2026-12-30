# 12 — Failure modes and recovery

## Scope

Force each guard — untrafficable ground, missing tractor, unqualified operator, dry tank,
grounded condition, overdue service, cold start in freeze, immature cover, rejected quote or
sale — and verify the refusal is specific, non-destructive, names a next enabling tool and
leaves `assertStateInvariants` holding.

## Evidence matrix

| Guard | Code / recovery | Non-destructive | Evidence class | Source |
|---|---|---|---|---|
| Untrafficable ground | `TRAFFICABILITY` at order creation; `workWindowGateForOrder` names `manage_work_windows` (or `trafficOverride:true`) | yes — no order created | source-verified | `work-windows.ts:340–353`, `registry-work-orders.ts:1097` |
| Missing tractor | `UNKNOWN_ID` for an unknown `machineId`; `VALIDATION_ERROR {field:'machineId'}` when omitted | yes | source-verified | `registry-work-order-activation.ts:217–243` |
| Unqualified operator | `SPECIALTY_REQUIRED` / `INSUFFICIENT_SKILL` / `OPERATOR_EXHAUSTED` (mulch requires `machine_operator`) | yes | source-verified | `registry-work-order-activation.ts:536–573`; `scheduler/index.ts:327–357` |
| Missing PPE | `PPE_REQUIRED` naming `buy_ppe` (mulch only — `machineOperation` true) | yes | source-verified | `registry-work-order-activation.ts:575–592` |
| Dry tank | activation `FUEL_RESERVE_INSUFFICIENT` naming `refuel`; live tick pauses with `machine refuel — tank dry` | yes; no wear/hours on the dry tick (`if (fuelDraw?.dry) return machine`) | source-verified | `registry-work-order-activation.ts:1077–1115`; `machinery-system.ts:421–427, 563–571, 641–651` |
| Grounded condition | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) naming `repair_machine`; `MACHINE_GROUNDED` notice | yes | source-verified | `machine-capability.ts:209–225`; `machinery-system.ts:690–702` |
| Grounded implement | attachment branch returns `MACHINE_OUT_OF_SERVICE` | yes | source-verified | `machine-capability.ts:653–680` |
| Overdue service | `DUE_SERVICE` naming `schedule_maintenance` | yes | source-verified | `machine-capability.ts:258–268`, attachment branch 730–740 |
| Cold start in freeze | `COLD_START_REFUSED` naming `refuel` (winter grade) | yes | source-verified | `machine-capability.ts:292–320` |
| Laid-up machine | `MACHINE_LAID_UP` naming `unlay_machine` | yes | source-verified | `machine-capability.ts:199–208` |
| Immature cover | `terminate_intercrop` refuses before 30 days (`PRECONDITION_FAILED`); `terminate_crop` refuses non-cover with `NOT_A_COVER` | yes | source-verified | `intercropping.ts:438–444`; `registry-work-orders.ts:2890–2910` |
| Rejected repair | `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` | yes — inventory/cash untouched | source-verified | `machinery-repair.ts:97–170, 200–350` |
| Rejected sale/auction | `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `UNKNOWN_LISTING` | yes | source-verified | `machinery.ts:1518–1600`; `machinery-auction.ts:270–395` |
| Invariants on failure/retry | every handler returns the original `state` on refusal; `applyEffects` and the dispatcher call `assertStateInvariants` | yes | source-verified | `effects.ts:108–119`; `runner/dispatcher.ts:1660`; `state/invariants.ts:286` (cash == ledger) |

## Failure-mode notes

- **MULCHER-L-02 (Low):** when an agent binds the *mulcher implement itself* as the
  `machineId` of a `mulch`/`terminate_cover` order (a plausible mistake because the
  inventory row is the machine), `machineCapabilityVerdict` returns `FUEL_REQUIRED` with
  `enablingTool: 'refuel'` because `machine.fuelTankL === undefined`. A mulcher has no tank,
  so that enabling hint is a dead end. Fix: resolve the working implement's power unit first
  or report `IMPLEMENT_REQUIRES_TRACTOR` with `enablingTool: 'configure_machine'`.
  Regression: positive — binding the mulcher alone returns a code whose enabling tool can
  actually clear it; negative — binding the 75 hp tractor + mulcher succeeds.
- No path was found that mints cash, duplicates a machine, half-applies a termination, or
  strands a queued order on a failure (all guards return the pre-call state; retries are
  idempotent via order/once keys).

## Outcome

All requested guards fail closed with specific codes and enabling tools except the low
mulcher-FUEL_REQUIRED hint. **Functional.**
