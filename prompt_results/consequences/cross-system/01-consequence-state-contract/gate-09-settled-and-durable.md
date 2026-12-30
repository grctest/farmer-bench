# Gate 9 — Settled and durable

| Trace element | Value |
|---|---|
| Public tool/action and schema | Any paid action, sale, or Night settlement |
| Registration/availability predicate | Tool registry/phase |
| Handler | Transaction handlers call `postLedgerEntry` with an explicit `onceKey` |
| Engine mutation | Ledger entries + `finance.cashCents`/`debtCents` kept in sync; NAV derived |
| Scheduler/Night caller | Finance Night pass; `runTick` summary invariant checks cash equality |
| Persisted state | `ledger.postings` with `onceKey`; `finance.cashCents`; `state_snapshot` canonical JSON + hash |
| Observation/alert | Observation reads ledger/NAV; no posting from observation |
| Recovery action | Duplicate retries are no-ops (`onceKey` short-circuit) |
| Buyer/disposal gate | Refusals post nothing |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `state/nav.ts#navFor`, `#terminalNavCents` |
| Exact source symbol(s) | `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `writeSnapshotImpl`, `parseSnapshotRow`, `assertStateInvariants` |
| Evidence class | source-verified |

**Gate verdict: Partially functional.** Settlement is single-post via `onceKey`
and `writeSnapshotImpl` dedup; `scoreFarmRun` forces the forced-liquidation
basis on bankruptcy; `assertSummaryInvariants` asserts ledger cash equals
`finance.cashCents` every tick. The durability gap is F-03: `assertStateInvariants`
does not bound field compaction/spray severity, so a forged or buggy out-of-band
value can persist through snapshot read without rejection.
