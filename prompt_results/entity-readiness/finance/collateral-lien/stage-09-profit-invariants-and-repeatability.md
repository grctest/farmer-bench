# Stage 9 — Profit, invariants and repeatability — collateral and lien

Verdict: **Not evidenced**. Guard and marker durability are source-verified; no fixed-seed collateral-specific driver publishes borrowing-base or payoff cash continuity. Runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Markers survive tick/year boundary | source-verified | applications persistence | present |
| Balanced ledger, NAV guards | source-verified | `postLedgerEntry`, `assertStateInvariants` | present |
| No collateral economics driver | source-verified | `runner/lifecycle-drivers*.ts` grep | gap |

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
| Evidence class | source-verified |

## Findings raised here
Economics-evidence gap; source-verified.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Post-remediation context: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
