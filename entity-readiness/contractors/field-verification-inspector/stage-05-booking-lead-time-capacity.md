# Stage 5 — Booking, lead time and capacity

**Stage verdict: Partially functional.** Each accepted call creates and completes one verify work order synchronously, binds a machine and operator from state, charges the inspector wages, and returns integer rework hours; no invented inspector-capacity pool blocks a correct check. However the tool is only idempotent within one dispatcher round, so a repeated call in a later round re-creates the order, re-pays the inspector and re-posts every priced ISSUE response; the credit itself does not stack. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Single tool (source-verified). |
| Reachable | Pass | Requires a machine and an operator from state; owner `W-owner` accepted (source-verified). |
| Executed | Pass | `reserveWorkOrder`/`activateWorkOrder`/`advanceWorkOrder`/`completeWorkOrder` chain runs synchronously (source-verified). |
| Effective | Pass | Work order bound to prior field and integer rework hours; no separate inspector capacity (source-verified). |
| Observable+recoverable | Partial | Result exposes `orderId`, `reworkHours`; no status tool for prior verifications (source-verified). |
| Settled+durable | Partial | Reworks re-post across rounds; credit binary so no stacking (source-verified). |
| Repeatable+economical | Partial | Second cycle works but double-charges (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| One verify work order per accepted call | source-verified | `src/farmbench/tools/registry/scheduler.ts:674-695`, appended at `901-903` | Pass |
| Work order ID derived from `workOrders.length + 1` with `-V`/`-R` suffixes | source-verified | `scheduler.ts:674`, `774` | Pass (uniqueness not runtime-probed) |
| Synchronous completion, no scheduler wait/lead time | source-verified | `scheduler.ts:686-695`; `src/farmbench/engine/crop-completion.ts:1428-1430` | Pass |
| Machine and operator bound from state | source-verified | `scheduler.ts:572-607`, `689` | Pass |
| Rework hours integer (0 or 1 per finding; 2 for missing record) | source-verified | `src/farmbench/engine/verification.ts:445-450`; `src/farmbench/engine/operations-log.ts:27-29`; `scheduler-verification.ts:31-34` | Pass |
| Inspector wages charged to chosen worker | source-verified | `scheduler.ts:718-741` | Pass |
| No invented inspector capacity gate | source-verified | no capacity read in `scheduler.ts:520-948` | Pass |
| Idempotency keyed by round when no `callId` | source-verified | `src/farmbench/runner/dispatcher.ts:774-793`, `804-806`, `838-867` | Partial |
| Repeated calls across rounds re-post ISSUE costs | source-verified | `scheduler.ts:753-900`; `scheduler-verification.ts:38-46` | Partial |
| Clean-audit credit does not stack | source-verified | `verification.ts:622-624` (binary 0/5000) | Pass |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` with `workOrderId`, `zoneId`, `machineId`, `operatorId`, `instructionText`, readings keys (stage 1). No `callId` in the tool schema but the dispatcher accepts an optional `callId` argument (`dispatcher.ts:798-803`).
- **Registration / availability predicate.** `registry.ts:133`, `498-517`; `verify_field` phase `M/A/E`, no availability predicate.
- **Handler.** `scheduler.ts:520-948`; verifies the prior order exists (`529`), optional zone (`534-549`), check kind (`550-571`), resources (`572-607`), then builds `verifyId = WO-${length+1}-V`, `hoursNeeded = ceil(acres/areaRate)+1` (`674-676`) and completes the chain (`686-695`).
- **Engine mutation.** Optional instruction audit (`696-717`), wages/fatigue (`718-741`), downstream ISSUE responses (`753-900`), notice (`904-917`), auto operations-log records (`920` via `operations-log.ts:136-141`), verification outcome (`921`). A follow-up replant order is created for `stand_count` ISSUEs (`774-795`) with id `WO-${length+1}-R`.
- **Scheduler/Night caller.** The completed verify order is a no-op in `crop-completion.ts:1428-1430`; `runScheduler` does not advance it. Replant follow-ups are `proposed` orders that require normal activation (an actionable path exists; `src/farmbench/engine/scheduler/carry-over.ts`).
- **Persisted state + invariants.** Verify effect kind constrained by `invariants-foundation.ts:803` and `invariants.ts:478-491`; work order must bind machine/operator (`invariants.ts:464-467`). No invariant de-duplicates repeated verify orders for the same prior work.
- **Observation/alert.** Result data includes `orderId`, `priorOrderId`, `finding`, `reasons`, `reworkHours`, `downstreamCode`, `extraCostCents` (`scheduler.ts:922-947`). ISSUE notice with code (`904-917`). No verification-history status tool (FVI-05).
- **Ledger/NAV settlement.** ISSUE responses post ledger entries (`scheduler.ts:823-839`, `874-898`; `scheduler-verification.ts:38-46`) and resync `finance.cashCents` via `accountBalanceCents` (`ledger.ts:194`). Repeat calls re-post these; the credit is set as a state field and is binary.
- **Exact source symbols.** `scheduler.ts#verify_field.invoke` (520), `#verifyId` (674), `#pay` (718), `#downstream` (753); `work-orders.ts#createWorkOrder` (378), `#completeWorkOrder`, `#reserveWorkOrder`; `dispatcher.ts#idempotencyKey` (775), `#invokeTool` (798); `scheduler-verification.ts#priceMissingRecord` (22); `operations-log.ts#withAutoRecordedWorkOrders` (136); `ledger.ts#postLedgerEntry` (132).
- **Evidence class.** All **source-verified**. ID uniqueness across a full season is **not runtime-probed**; no dispatcher probe was authorized.

## Findings raised

- **FVI-07 (Medium)** — repeated `verify_field` calls in later rounds re-charge and re-post priced ISSUE responses.
- **FVI-08 (Medium)** — there is no stable per-(work,check) result identity to clear a prior ISSUE.
- **FVI-13 (Low)** — a machine id is required even for standalone audits that name no field operation.
