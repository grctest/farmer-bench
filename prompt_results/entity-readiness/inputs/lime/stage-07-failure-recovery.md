# Stage 7 — Failure modes and recovery — `lime`

Lime guards are specific and non-destructive: unknown field, bad product/unit, out-of-band rate, insufficient inventory/cash, and duplicate application all leave state untouched and expose actionable recovery.

## Evidence matrix

| Failure | Evidence class | Status | Source |
|---|---|---|---|
| Unknown field / product / wrong unit | source-verified | PASS | src/farmbench/tools/registry-work-order-lime.ts:26-49 (`UNKNOWN_FIELD`/`VALIDATION_ERROR`) |
| Rate out of (0, 10] t/ac | source-verified | PASS | src/farmbench/tools/registry-work-order-lime.ts:52-60 |
| Insufficient inventory / cash | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728; inventory check in work-order activation |
| Duplicate application | source-verified | PASS | open-order reservation; inventory consumed once at completion (`crop-operations.ts:395-431`) |
| Caller-forged rate | source-verified | PARTIAL | rate bounded finite/positive ≤10, but no state-derived lime requirement gate at order time |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `apply_lime`, `cancel_input_order`.
- **Registration/availability.** As prior stages.
- **Handler.** All guards return original state on failure; no posting.
- **Engine mutation.** Only success mutates pH/inventory/ledger.
- **Scheduler/Night caller.** Proposed orders activatable via `activate_work_order`.
- **Persisted state/invariants.** Failures add no postings; invariants hold.
- **Observation/alert.** `limeStaleStatus` guidance and rejection data.
- **Ledger/NAV.** No posting on rejection.
- **Exact source symbols.** `registry-work-order-lime.ts:21-60`; `crop-operations.ts:377-481`; `input-market.ts:509-728`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — guards specific and non-destructive; no authoritative lime requirement gate.
