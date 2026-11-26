# Stage 7 — Failure modes and recovery — `crop protection SKUs`

Spray guards are specific and non-destructive: unknown SKU, wrong category/unit, label/buffer/PHI/REI blocks, sprayer changeover, insufficient inventory/cash, and duplicate application all leave state untouched or expose actionable recovery.

## Evidence matrix

| Failure | Evidence class | Status | Source |
|---|---|---|---|
| Unknown SKU / wrong category or unit | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1341-1365 (`UNKNOWN_ID`/`VALIDATION_ERROR`) |
| Label/buffer legal block | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1571-1589 (`LABEL_VIOLATION`) |
| Sprayer changeover / hygiene | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1380-1396 |
| Insufficient inventory / cash | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728; work-order inventory reservation |
| Duplicate application | source-verified | PARTIAL | repeated same-day sprays can be booked; no idempotency key |
| Caller-forged rate | source-verified | PARTIAL | finite/positive validated; label max logged as violation, not universally blocked |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `spray_field`, `cancel_input_order`.
- **Registration/availability.** As prior stages.
- **Handler.** All guards return original state on failure; no posting.
- **Engine mutation.** Only success mutates inventory/ledger/field.
- **Scheduler/Night caller.** Proposed orders activatable via `activate_work_order`.
- **Persisted state/invariants.** Failures add no postings; invariants hold.
- **Observation/alert.** Block data includes reason/fields; enabling tools in rejection data.
- **Ledger/NAV.** No posting on rejection.
- **Exact source symbols.** `registry-work-orders.ts:1341-1646`; `crop-operations.ts:532-611`; `input-market.ts:509-728`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PARTIAL.

## Stage verdict

**Partially functional** — guards specific and non-destructive; duplicate booking not fully idempotent.
