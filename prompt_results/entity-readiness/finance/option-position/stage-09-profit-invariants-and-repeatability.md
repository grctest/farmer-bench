# Stage 9 — Profit, invariants and repeatability — option position

Verdict: **Not evidenced**. Balanced ledger and persisted positions are source-verified, but no fixed-seed option driver publishes net premium/exercise cash or two-year continuity; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Balanced postings and tick durability | source-verified | `postLedgerEntry`, `assertStateInvariants` | present |
| No option economics driver | source-verified | `runner/lifecycle-drivers*.ts` grep | reproduces OP-05 |
| Scripted artifact scope | committed-artifact | deliverable README | dated evidence only |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | full-season replay (not run) |
| Exact schema | n/a |
| Registration / availability | n/a |
| Handler | n/a |
| Engine mutation | n/a |
| Scheduler/Night caller | source-verified only |
| Persisted state / invariants | ledger/NAV invariants |
| Observation / alert | n/a |
| Ledger / NAV settlement | postLedgerEntry balanced by construction |
| Exact source symbols | `postLedgerEntry`, `computeNav`, `assertStateInvariants` |
| Evidence class | source-verified / committed-artifact |

## Findings raised here
OP-05 (Medium, source-verified/committed-artifact, open): add an option driver/lens publishing recomputed cash and two-year continuity.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
