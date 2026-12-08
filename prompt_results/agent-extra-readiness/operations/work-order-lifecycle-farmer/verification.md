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

## Enhancement pass

Re-verified all findings against the current tree (no runtime probe; bash not used).

- **Re-verified:** F03-1 (`work-orders.ts:1439`; `tool-codes.ts:942-955`; `WORK_ORDER_NOT_COMPLETE` at `tool-codes.ts:47`, absent from `DOMAIN_REJECTION_CODES`), F03-2 (`phase-advance.ts:32-36`, `observe-views.ts:31-35`, `zone-observation.ts:95-102`, plus `work-orders.ts:1516-1520`), F03-3 (`work-orders.ts:1717-1724`).
- **Corrected:** F03-2 scope - four terminal-set copies, not three.
- **New:** NEW-01 - direct `status: 'complete'` writes at `registry-work-orders.ts:2402-2415`, `infrastructure.ts:1008-1032`, `animal-enterprises.ts:1376-1378`.
- **Could not re-verify:** a full 365-day lifecycle trace; runtime not re-probed.
- **Queries used:** `completeWorkOrder`; `WORK_ORDER_NOT_COMPLETE|DOMAIN_REJECTION_CODES`; `isDomainRejectionCode|isHarnessFaultCode`; `workOrders\.(map|filter)|workOrders\[[^\]]+\]\s*=` under `tools/`; `status: 'complete'|...` over `src/farmbench`; reads of `work-orders.ts`, `tool-codes.ts:35-52,660-868,930-956`, `phase-advance.ts:25-44`, `observe-views.ts:25-39`, `zone-observation.ts:80-109`, `registry-work-order-activation.ts`, `registry-work-orders.ts:2300-2419`, `infrastructure.ts:920-1034`, `animal-enterprises.ts:1360-1384`, `water-rights.ts:1130-1161`.
- **Evidence classes:** 3 original (1 scope-corrected) + 1 new finding source-verified; 0 runtime-probed; 0 historical.
