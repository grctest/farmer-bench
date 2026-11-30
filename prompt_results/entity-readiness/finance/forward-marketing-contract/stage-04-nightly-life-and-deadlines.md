# Stage 4 — Nightly life and deadlines — forward marketing contract

Verdict: **Functional**. Delivery/payment deadlines now include cross-year contracts via absolute day ordinals; prior FWD-03 resolved. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Delivery deadline for open/pending contracts | source-verified | `observe-alerts.ts#namedDeadlines:440-466` | present |
| Cross-year delivery disclosed | source-verified | `daysUntilYearDay:399-405` | **FWD-03 NOW-FIXED** |
| Payment deadline with enabling tool | source-verified | `'get_contract_settlement'` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `schedule_delivery`, `get_contract_settlement` |
| Exact schema | read-only deadline entries |
| Registration / availability | markets domain |
| Handler | `namedDeadlines` iterates all open/pending contracts with remaining quantity |
| Engine mutation | none |
| Scheduler/Night caller | Night delivery settlement |
| Persisted state / invariants | contract delivery/payment stamps |
| Observation / alert | contract_delivery, contract_payment |
| Ledger / NAV settlement | settlement posting on delivery |
| Exact source symbols | `namedDeadlines`, `daysUntilYearDay` |
| Evidence class | source-verified |

## Findings raised here
**FWD-03 resolved**: no `deliveryYearIndex === yearIndex` filter remains; all open/pending contracts are published with absolute ordinals.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Post-remediation context: FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
