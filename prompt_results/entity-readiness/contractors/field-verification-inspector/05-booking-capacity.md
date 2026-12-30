# 05 — Booking, lead time and capacity

**Stage verdict: Partial.** There is no lead time; a check runs synchronously. Same-day repeat calls return the recorded outcome (`duplicate: true`) without re-charging, and rework hours are integer. But idempotency is only same-day (later days re-charge, FVI-08), standalone audits bypass capacity while field checks consume it (FVI-09), and a failing check can consume machine/operator capacity even though the prompt expects verification not to invent capacity blockers.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field` registry/schema | source-verified |
| Reachable | Pass | Complete work order; machine/operator (or standalone); phases M/A/E | source-verified |
| Executed | Pass | `verificationOutcomeFor` same-day dedupe; `allocateWorkOrderId` persisted sequence; `recordVerificationOutcome` key `(workOrderId, checkKind, yearIndex, day)` | source-verified (no runtime probe) |
| Effective | Partial | Duplicate same-day returns recorded outcome with no charge; later-day repeats re-evaluate and can re-charge (FVI-08) | source-verified |
| Observable and recoverable | Partial | Duplicate response exposes `duplicate: true`; `OVER_CAPACITY` names `end_phase`; standalone path hides whether capacity was consumed | source-verified |
| Settled and durable | Partial | Verify work order id uses the persisted sequence; verify order persisted in `state.workOrders`; outcome persisted | source-verified |
| Repeatable and economical | Partial | No lead time; capacity policy inconsistent across kinds (FVI-09); repeat penalties (FVI-08) | source-verified |

## Trace

- **Public call.** `verify_field` with `workOrderId` + optional `checkKind` + `machineId`/`operatorId`; synchronous result. No booking queue or scheduled callback.
- **Same-day idempotency.** `verificationOutcomeFor(state, prior.id, checkKind)` builds key `${workOrderId}:${checkKind}:${yearIndex}:${day}` and returns the stored record (`duplicate: true`) before any new charge or work order. `recordVerificationOutcome` also refuses a duplicate exact key.
- **Rework hours.** `evaluateVerificationCheck` returns `reworkHours = reasons.length === 0 ? 0 : 1` — integer, non-negative. The record is bound to `workOrderId` + `checkKind`; field can be resolved from the work order. Missing-record pricing adds up to 4 owner hours via `priceMissingRecord` (bounded by 24/day).
- **Capacity.** Non-standalone checks call `activateOperationWorkOrder`; if `active.status !== 'active'` the handler returns `OVER_CAPACITY` with `enablingTool: 'end_phase'`. Standalone `feed_audit`/`calibration_check` instead use `reserveWorkOrder(verify, 'STANDALONE-AUDIT', operatorId)` → activate → advance → complete without a capacity check. No dedicated inspector capacity exists.
- **Lead time.** None: the verify order is advanced by `hoursNeeded` immediately and completed in the same handler.
- **Repeat checks / credit stacking.** The clean-audit credit has a settlement-year guard (once per run); same-day duplicates do not re-evaluate. Across days the same order/check can produce a new outcome; `verificationFieldsFor` dedupes the latest per `(workOrderId, checkKind)` for `checks`/`issues`, but downstream penalties are not guarded (FVI-08).
- **Persisted state/invariants.** `workOrderIdSequence` increments; verify work order `effectData: {kind:'verify_field', checkKind}` is allowed by `assertStateInvariants` (`EFFECT_VERIFY`). On a stand_count issue, the generated replant order violates planting invariants (FVI-02).
- **Findings.** FVI-02, FVI-08, FVI-09.
- **Runtime status.** Not re-probed.
