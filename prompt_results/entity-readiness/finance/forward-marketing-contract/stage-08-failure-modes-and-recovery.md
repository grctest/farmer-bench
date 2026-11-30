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

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Post-remediation context: FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
