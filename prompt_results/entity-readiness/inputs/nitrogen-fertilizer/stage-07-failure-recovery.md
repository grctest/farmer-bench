# Stage 7 — Failure modes and recovery — `fertilizer-n`

Each enumerated failure returns a specific, non-destructive code. The purchase and application paths post nothing on rejection and expose enabling tools or actionable reasons for retry.

## Evidence matrix

| Failure | Evidence class | Status | Source |
|---|---|---|---|
| Unknown product | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:845-851 (`UNKNOWN_ID`); inputs.ts:157-159 |
| Insufficient inventory (incl. outstanding reservations) | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1172-1182 (`INSUFFICIENT_INVENTORY`) |
| Insufficient cash / COD | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728; inputs.ts:400-409 (`COD_REQUIRED`) |
| Out-of-window / wrong stage | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts#TOP_DRESS_CUTOFF:955; `FALL_N_GATED`:1200 |
| Wrong crop/unit | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:852-866 (fertilizer category + lb unit) |
| Caller-forged rate | source-verified | PARTIAL | rate is caller decision, bounded finite/positive and by inventory; advisory small-grain band only echoed (`registry-work-orders.ts:1049-1083`) |
| Duplicate application | source-verified | PASS | reservation counts open orders (:1157); completed order cleared at harvest stand clearing; idempotent inventory consumption |

## Full trace

- **Public tool/action + exact schema.** `order_input`, `cancel_input_order` (refund, `inputs.ts:473`), `fertilise_field`.
- **Registration/availability.** As prior stages.
- **Handler.** All guards return `{ state, code, data }` with the original state reference on failure (no mutation): `UNKNOWN_FIELD`, `UNKNOWN_ID`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `EXPIRED_PRODUCT`, `TOP_DRESS_CUTOFF`, `CAPACITY_EXCEEDED`, `INSUFFICIENT_FUNDS`.
- **Engine mutation.** Only on success: ledger + inventory + soil. Rejected purchase leaves `finance.cashCents` unchanged.
- **Scheduler/Night caller.** Proposed orders without machine/operator stay `proposed`, activatable via `activate_work_order` (actionable path).
- **Persisted state/invariants.** Failures add no postings; invariants hold.
- **Observation/alert.** `enablingTool` carried in COD/seed-shortage cases; order rejection data includes requested/reserved/available quantities.
- **Ledger/NAV.** No posting on rejection.
- **Exact source symbols.** `registry-work-orders.ts:837-991, 1148-1226`; `input-market.ts:509-728`; `inputs.ts:157-409`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — guard paths source-specific and non-destructive; forged-rate enforcement is advisory for small grains.
