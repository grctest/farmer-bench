# Stage 4 — Spend authority (crew-development)

**Stage verdict:** Partially functional.

**Scope:** `manage_workforce action=spend_limit`, `delegate_work_order`; `withinSpendAuthority` at delegation and scheduler activation, units compared against the limit, and the real recovery path (no invented approval tool).

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`spendLimitCents`, `managerId`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to delegation handler. |
| Handler | `src/farmbench/tools/registry/delegation.ts`, `src/farmbench/tools/registry/workforce.ts` (spend_limit case) | source-verified | Calls `setSpendLimit`/`delegateWorkOrder`. |
| Engine mutation | `src/farmbench/engine/workforce.ts#setSpendLimit`, `#withinSpendAuthority` (376–385), `#DELEGATED_SPEND_CENTS_PER_ACRE` (52) | source-verified | `acres × 1800¢` vs cent limit. |
| Scheduler / Night caller | `src/farmbench/engine/delegation.ts` (468), `src/farmbench/engine/scheduler/index.ts` (256) | source-verified | Both call `withinSpendAuthority(state, id, order.acres)`. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Worker seams bounded. |
| Observation | `CrewReadinessObservation.spendLimitCents` (observe.ts:314) | source-verified | Limit readable. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Order costs post at activation. |

## Positive path

`delegateWorkOrder` rejects an over-limit field order with `APPROVAL_REQUIRED` (delegation.ts:468) and `runScheduler` rechecks at activation (scheduler/index.ts:256); with no limit set, `withinSpendAuthority` returns true, so the agent recovers by raising the limit with `manage_workforce action=spend_limit` rather than a nonexistent approval tool.

## Negative / guard path

`withinSpendAuthority` prices authority only as `acres × DELEGATED_SPEND_CENTS_PER_ACRE` (workforce.ts:385), and `WorkOrderState.acres` is always a number (work-orders.ts:261), so a delegated non-field/non-acre order passes trivially at 0 acres regardless of its cash cost; the spend cap does not bound total delegated spend.

## Findings

- CD-01 (Medium): spend authority denominated only in acres — [findings-and-fixes.md](findings-and-fixes.md).
