# Stage 2 — Opening and eligibility — forward marketing contract

Verdict: **Functional**. Signing checks capacity/cash and records unique ids and delivery dates; rejected opens post nothing. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Unique contract id and delivery dates | source-verified | `markets.ts` / signing handler | present |
| Caller cannot set settlement price | source-verified | settlement handler | present |
| Rejected signing posts nothing | source-verified | handler return paths | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sign_forward_contract` |
| Exact schema | crop, quantity, delivery day; no price argument authority |
| Registration / availability | markets domain |
| Handler | resolves catalog/market price |
| Engine mutation | contract entry with status open |
| Scheduler/Night caller | delivery due checks |
| Persisted state / invariants | contract ids unique |
| Observation / alert | contract_delivery deadline |
| Ledger / NAV settlement | no posting at signing |
| Exact source symbols | `ForwardMarketingContract` |
| Evidence class | source-verified |

## Findings raised here
None.
