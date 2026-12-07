# Gate 9 — Settled and durable

**Verdict: Fully functional (source-verified).**

Fine, repair, mortality and sale postings occur once and survive snapshots, replay and rollover.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `pay_payroll`, `schedule_maintenance`, `sell_product`, `end_phase` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore`, `facade.ts#endPhase` |
| Engine mutation | `ledger.ts#postLedgerEntry`; `waste-system.ts#wasteNightLiabilityAccrualCents` |
| Scheduler / Night caller | `runTick` |
| Persisted state | `LedgerState.postings`, `finance.cashCents` |
| Observation / alert | `previousDayResult` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | `computeNav`, `scoreFarmRun` |
| Exact source symbol | `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Evidence class | source-verified |

## Notes
- `postLedgerEntry` is balanced, once-keyed and rejects post-close writes (`ledger.ts:154-181`).
- Waste liability accrual is capped per Night pass (`WASTE_NIGHT_LIABILITY_CAP_CENTS = 50_000`,
  `waste-system.ts:236,278-294`), so a missed pickup cannot post unbounded liability in one tick.
- `assertSummaryInvariants` keeps ledger cash equal to `finance.cashCents` (`invariants.ts:210`).
