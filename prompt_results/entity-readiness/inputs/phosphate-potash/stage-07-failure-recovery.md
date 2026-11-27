# Stage 7 — Failure modes and recovery — `fertilizer-p2o5 / fertilizer-k2o`

Guards return specific, non-destructive codes and leave state untouched on rejection. Both P and K share the single fertilizer work-order path.

## Evidence matrix

| Failure | Evidence class | Status | Source |
|---|---|---|---|
| Unknown product / wrong category or unit | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:841-866 (`UNKNOWN_ID`/`VALIDATION_ERROR`) |
| Insufficient inventory incl. reservations | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1157-1183 |
| Insufficient cash / COD | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728; inputs.ts:400-409 |
| Wrong stage / expired stock | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:937-991 (`TOP_DRESS_CUTOFF`, `EXPIRED_PRODUCT`) |
| Caller-forged rate | source-verified | PARTIAL | finite/positive validation at :874-885 and inventory bound; no catalog P/K band enforcement at order time |
| Duplicate application | source-verified | PASS | open-order reservation (:1157); completed order consumed once at completion |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `cancel_input_order`, `fertilise_field`.
- **Registration/availability.** As prior stages.
- **Handler.** All guards return original state reference on failure; no ledger/inventory/soil mutation.
- **Engine mutation.** Only on success.
- **Scheduler/Night caller.** Proposed orders activatable through `activate_work_order`.
- **Persisted state/invariants.** Failures add no postings; invariants hold.
- **Observation/alert.** Rejection data includes requested/reserved/available quantities.
- **Ledger/NAV.** No posting on rejection.
- **Exact source symbols.** `registry-work-orders.ts:837-991,1148-1226`; `input-market.ts:509-728`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — guards specific and non-destructive; rate-band enforcement is advisory.
