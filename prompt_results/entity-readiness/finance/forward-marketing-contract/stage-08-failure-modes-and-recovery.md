# Stage 8 — Failure modes and recovery — forward marketing contract

Verdict: **Partial**. Insufficient capacity, invalid contract and blocked sales reject specifically; the force-majeure readout accepts caller booleans that settlement does not honour. Evidence: source-verified.

## Evidence matrix

| Failure | Evidence class | Source symbol | Status |
|---|---|---|---|
| Invalid contract id | source-verified | `get_contract_terms` filter / handler | specific |
| Blocked sale | source-verified | `lienSaleGuard` | specific code |
| Duplicate settlement | source-verified | contract status/receivable stamp | idempotent |
| Caller force-majeure booleans | source-verified | `quotes.ts:690` | FWD-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_contract_terms`, sale/settlement tools |
| Exact schema | caller booleans admitted for claim readout |
| Registration / availability | markets domain |
| Handler | settlement ignores readout booleans |
| Engine mutation | no post on rejection |
| Scheduler/Night caller | settlement pass |
| Persisted state / invariants | contract status |
| Observation / alert | claim status notice |
| Ledger / NAV settlement | no post on rejection |
| Exact source symbols | `forceMajeureClaimStatus`, `lienSaleGuard` |
| Evidence class | source-verified |

## Findings raised here
FWD-02 recurs (disclosure defect, not a mint path).
