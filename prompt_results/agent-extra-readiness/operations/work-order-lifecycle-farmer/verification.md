# Verification: work-order lifecycle

## What verified

- `WORK_ORDER_STATUSES` (`work-orders.ts:124`) and `WORK_ORDER_OPERATIONS`
  (`work-orders.ts:70`) are the shared vocabularies used by invariants and tools
  (`invariants.ts:829-833`, `registry-work-orders.ts:475`).
- `ALLOWED` (`work-orders.ts:548-567`) closes terminal states.
- `assertTransition` (`work-orders.ts:1717`) throws `FarmBenchError`, classified as domain
  (`tool-codes.ts:942-955`).
- `completeWorkOrder` (`work-orders.ts:1437`) is idempotent and releases bindings.
- `completeWorkOrder` throws raw `TypeError` below 100% (`work-orders.ts:1439`).

## What did not verify

- No fixed-seed 365-day lifecycle run was executed (not authorized); runtime not re-probed.
- No exhaustive scan proved every tool module avoids direct in-place order rewrites.

## Search queries used

- `grep WORK_ORDER_STATUSES|WORK_ORDER_OPERATIONS|assertTransition|completeWorkOrder` over
  `src/farmbench` (44 hits).
- Reads of `work-orders.ts` (vocabularies, `ALLOWED`, `completeWorkOrder`, `assertTransition`),
  `tool-codes.ts#classifyToolError`, `registry/scheduler.ts`, `phase-advance.ts`.

## Evidence summary

| Claim | Class |
|---|---|
| Vocabulary authoritative | source-verified |
| Terminal immutability | source-verified |
| Illegal transitions domain-typed | source-verified |
| Sub-100% completion is harness-classified | source-verified |
| Full-year lifecycle trace | not verified (needs authorized probe) |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days.
