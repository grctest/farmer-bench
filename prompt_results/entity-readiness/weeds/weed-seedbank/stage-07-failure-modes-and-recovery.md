# Stage 7 — Failure modes and recovery

Verdict: **partially functional** (5 of 6 required rejection modes verified;
insufficient cash is not a specific rejection — WS-01). Evidence class:
**source-verified**. No runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | All codes in `tools/tool-codes.ts` / `DOMAIN_REJECTION_CODES`; enabling tools registered. |
| Reachable (R) | pass | Rejection paths return unchanged state at creation/activation boundaries. |
| Executed (X) | partial | Cash shortfall is not gated before dispatch; cost posts unconditionally at completion. |
| Effective (F) | pass | Stage/crop/timing gates change control efficacy or refuse before state change. |
| Observable/recoverable (O) | partial | No `INSUFFICIENT_FUNDS` code or enabling tool on the weed work-order path. |
| Settled/durable (S) | pass | Charge dedupe and notice dedupe prevent double posting. |
| Repeatable/economical (P) | n/a | stage 8. |

## Evidence matrix — required probes

| Probe | Result | Exact symbol / path | Evidence class |
|---|---|---|---|
| Out-of-stage tool | specific, non-destructive | `application-constraints.ts#weedToolDecision` L912–967 (`HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL`, off-label efficacy 0.7); `engine/crop-operations.ts#applyFieldOperationCompletion` L1751–1762 notice with `enablingTool: 'spray_field'` | source-verified |
| Over-large weed for mechanical | specific, non-destructive | `tools/registry-work-order-activation.ts` L906–919 `WEED_TOO_LARGE_FOR_MECHANICAL`; completion L1795–1813 (`mechanicalSeedbankAfter(..., failed=true)` + sprayDamage) | source-verified |
| Non-row-crop hoe | specific, non-destructive | `application-constraints.ts#isRowCrop` L894; activation L844–855 `HOE_NON_ROW_CROP`; completion L1805–1808 | source-verified |
| Insufficient cash | **not a specific rejection** | No `cashCents` gate in `registry-work-orders.ts#createOperationWorkOrder` / `#activateCropWorkOrderCore` or `registry/scheduler.ts#start_work_order`; `engine/agronomy-charges.ts#settleAgronomyCharges` L87–106 posts unconditionally → **WS-01** | source-verified |
| Blocked label (chemical weed control) | specific, non-destructive | `tools/work-order-label-checks.ts#applySprayLabelChecks` L64, `#BLOCKING_LABEL_REASONS` L250; `registry-work-orders.ts#createSprayWorkOrder` L2222/L2245 `LABEL_VIOLATION`; strict mode blocks | source-verified |
| Duplicate application | deduped at settlement | `engine/agronomy.ts#weedChargeOrderTag` L740, `#ledgerRecordsWeedOrder` L744, `#withWeedOrderTags` L754; chemical `DUPLICATE_SPRAY` (`application-constraints.ts` L1138, `field-work.ts` L451) | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order` (`operation: 'weed'`,
  `tool`/`implement_id`) → `activate_work_order` (`machine_id`, `operator_id`)
  → `spray_field` for chemical control → `scout_field` for the enabling read.
  Provider/validation schemas for `start_work_order` were confirmed to admit
  `operation` and `tool` (read-only exported-schema inspection).
- **Registration/availability predicate:** single registrations; `start_work_order`
  phase `M/A/E`; rejections occur before any state mutation at creation or
  activation (`registry-work-orders.ts` / `registry-work-order-activation.ts`).
- **Handler / engine mutation on rejection:** all verified rejection branches
  return `{ state, code, data }` with the **original** state; no ledger, work
  order or seedbank mutation. Completion-time rejections (`crop-operations.ts`
  L1795–1813) still book the documented seed-spread/damage consequence — this
  is the intended "scenic drive" penalty, not a rollback of a legal pass.
- **Scheduler/Night caller:** accepted orders settle charges once at Night via
  `weedCompletionCharges` → `settleAgronomyCharges`; `withWeedOrderTags` marks
  only the newly appended postings.
- **Persisted state/invariants:** rejection codes in `tools/tool-codes.ts`
  (`WEED_PRESSURE_BELOW_THRESHOLD`, `HOE_NON_ROW_CROP`,
  `WEED_TOO_LARGE_FOR_MECHANICAL`, `ROW_SPACING_MISMATCH`, `CANOPY_CLOSED`,
  `LABEL_VIOLATION`, `DUPLICATE_SPRAY`, `WEED_SEEDBANK_HIGH`, etc.); notice ids
  deduped by `uniqueNoticeId`.
- **Observation/alert:** rejection results carry `reason`/`enablingTool`
  (`scout_field`, `get_machinery_status`, `spray_field`, `manage_sprayer clean`).
- **Ledger/NAV settlement:** no money moves on a rejected creation/activation;
  `INSUFFICIENT_FUNDS` is used elsewhere (e.g. `createWinteriseIrrigationWorkOrder`
  L2511–2519) but not on the weed path — see WS-01.
- **Recovery:** each specific refusal names a lawful next tool; `activate_work_order`
  queues (`QUEUED`) when resources are unavailable rather than silently paying.
- **Exact source symbol:** `tools/registry-work-order-activation.ts` weed gate,
  `application-constraints.ts#weedToolDecision`,
  `engine/crop-operations.ts#applyFieldOperationCompletion`,
  `engine/agronomy.ts#weedChargeOrderTag`, `tools/tool-codes.ts`.
