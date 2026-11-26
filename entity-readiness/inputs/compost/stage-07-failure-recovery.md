# Stage 7 — Failure modes and recovery — `compost`

Application guards return specific non-destructive codes: unknown field, unknown product, record cap and insufficient funds. There is no inventory, cash-on-delivery or lead-time failure path because purchase is folded into application.

## Evidence matrix

| Failure | Evidence class | Status | Source |
|---|---|---|---|
| Unknown field | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:107 (`UNKNOWN_FIELD`) |
| Unknown/invalid amendment id | source-verified | PASS | src/farmbench/tools/registry/soil-amendments.ts:31-33 (`UNKNOWN_PRODUCT`) |
| Record cap (6) | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:111-113 (`RECORD_CAP_EXCEEDED`) |
| Insufficient cash | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:118-120 (`INSUFFICIENT_FUNDS`) |
| Duplicate application | source-verified | PARTIAL | repeated calls append records (each charged) until cap; no idempotency key |
| Caller-forged rate | source-verified | N/A | no rate argument; cost/effects from engine profile × acres |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment`, `get_amendment_status`.
- **Registration/availability.** As prior stages.
- **Handler.** All guards return original state on failure.
- **Engine mutation.** Only success appends record and posts ledger.
- **Scheduler/Night caller.** No scheduled activation; synchronous effect record.
- **Persisted state/invariants.** Failures add no records/postings.
- **Observation/alert.** Rejection codes carried in tool result data.
- **Ledger/NAV.** No posting on rejection.
- **Exact source symbols.** `soil-amendments.ts:99-160`; `tools/registry/soil-amendments.ts:27-43`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PARTIAL (duplicate not idempotent).

## Stage verdict

**Partially functional** — guards specific and non-destructive; duplicate application is chargeable.
