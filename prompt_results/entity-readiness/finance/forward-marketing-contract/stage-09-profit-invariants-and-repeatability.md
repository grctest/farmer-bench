# Stage 9 — Profit, invariants and repeatability — forward marketing contract

Verdict: **Not evidenced**. Ledger/NAV invariants are source-verified; no fixed-seed forward-specific driver publishes delivery settlement cash or two-year continuity. Runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Balanced postings, tick durability | source-verified | `postLedgerEntry`, `assertStateInvariants` | present |
| No forward economics driver | source-verified | `runner/lifecycle-drivers*.ts` grep | gap |
| Scripted artifact scope | committed-artifact | deliverable README | dated evidence |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | full-season replay (not run) |
| Exact schema | n/a |
| Registration / availability | n/a |
| Handler | n/a |
| Engine mutation | n/a |
| Scheduler/Night caller | source-verified only |
| Persisted state / invariants | ledger/NAV |
| Observation / alert | n/a |
| Ledger / NAV settlement | balanced by construction |
| Exact source symbols | `postLedgerEntry`, `computeNav`, `assertStateInvariants` |
| Evidence class | source-verified / committed-artifact |

## Findings raised here
Economics-evidence gap (no published forward entity cash figure); source-verified.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Post-remediation context: FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
