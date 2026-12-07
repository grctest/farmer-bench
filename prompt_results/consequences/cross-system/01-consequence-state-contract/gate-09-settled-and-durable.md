# Gate 9 — Settled and durable

**Verdict: Fully functional (source-verified).**

Ledger, receivables, liabilities and NAV post once and survive snapshots, replay and
year rollover.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | any cash-moving action + `end_phase` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore`, `facade.ts#endPhase` |
| Engine mutation | `ledger.ts#postLedgerEntry` |
| Scheduler / Night caller | `tick.ts#runTick` |
| Persisted state | `LedgerState.postings`, `nextPostingSequence`, `finance.cashCents` |
| Observation / alert | `previousDayResult` (posting count, net) |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Evidence class | source-verified |

## Notes
- `postLedgerEntry` rejects an unbalanced posting (`ledger.ts:177`), honours `onceKey`
  (`:154-159`), rejects postings after period close (`:160`), and repairs a stale
  `nextPostingSequence` from the highest existing `POST-` id (`:219-232`).
- `assertSummaryInvariants` requires ledger cash to equal `finance.cashCents`
  (`invariants.ts:210`).
- `scoreFarmRun` carries both holding and forced bases and never lets a caller-supplied
  `completed` select holding for a bankrupt terminal state (`scoring.ts:1036-1084`).
