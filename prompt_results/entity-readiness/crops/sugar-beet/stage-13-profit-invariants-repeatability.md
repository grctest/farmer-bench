# Stage 13 — Profit, invariants and repeatability

## Claim under audit

Verify full-year ledger/NAV persistence, rotation across a second season, and safe guard paths.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / ledger reads |
| Registration + availability predicate | info/finance registry |
| Handler | tick.ts#runTick; ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun; invariants.ts#assertStateInvariants |
| Engine mutation | All postings persist across tick/year boundary |
| Scheduler / Night caller | Night settlement and year rollover |
| Persisted state + invariants | Ledger, receivables, inventory, NAV |
| Observation / alert | Period reports publish the run |
| Ledger / NAV settlement | postLedgerEntry once per event; scoreFarmRun includes assets/liabilities |
| Exact source symbols | engine/tick.ts#runTick; engine/ledger.ts#postLedgerEntry; engine/scoring.ts#scoreFarmRun; engine/state/invariants.ts#assertStateInvariants |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Ledger/NAV/invariant persistences exist as live helpers | tick.ts/ledger.ts/scoring.ts/invariants.ts | source-verified | PASS at helper level |
| 2 | Rotation interval 3 and pathogen memory survive year boundary | crop-quality.ts:1318,1358; field-history.ts:17-29 | source-verified | PASS |
| 3 | Value-factor upside missing from realised revenue | market-sale-paths.ts:274 | source-verified | GAP — SB-01 |
| 4 | Fixed-seed 365-day run reaches terminal state | not executed | runtime-probed | NOT VERIFIED — no probe authorized |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | GAP | NOT VERIFIED — no runtime run |

## Findings pinned to this stage

- **SB-01 (High, open)** — Value-factor upside above the graded coop quote cannot reach cash

## Stage verdict

Stage 13 verdict: persistence structure is live; profitability and terminal-state claims are explicitly not made.
