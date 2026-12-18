# Gate 10 - Repeatable and economical

**Verdict: NOT VERIFIABLE.** A second season or a 730-day run reaching terminal state without harness faults is a runtime property, and runtime is not re-probed in this audit. The source-level evidence is consistent with repeatability for the clocks that use absolute ordinals, but one year-scoped reader (`F-02-05`) and one non-progressing clock (`F-02-04`) are known year-boundary defects. Seeds 2 and 3 were not executed.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days; 730-day and seeds 2/3 reasoned only.

## Source-level repeatability evidence

| Concern | Source evidence | Assessment | Exact symbol | Evidence |
|---|---|---|---|---|
| Day-365 rollover of ages | `clockOrdinal = yearIndex*365 + day` for care, paused orders, overdue orders, waste collection, spill markers | survives rollover | `care.ts#clockOrdinal`, `carry-over.ts#pausedDays`, `waste-system.ts#wasteDayOrdinal` | source-verified |
| Year-keyed records | upkeep totals and caps are keyed `:<year>` and reset by design; tax filing is once per crop year | intended annual reset, not a lost debt | `finance-upkeep.ts#upkeepDeferredAccrualTotalKey`, `tax.ts#TAX_FILED_PREFIX` | source-verified |
| Year-scoped reader | notice-to-comply fine looks only at `candidate.yearIndex === clock.yearIndex` | debt is dropped at rollover | `waste-system.ts#advanceWasteNightTick` | source-verified; `F-02-05` |
| Non-progressing clock | missed-collection due ordinal is frozen at `lastCollection + 7` until a pickup | one notice for unlimited misses | `waste-system.ts#advanceWasteNightTick` | source-verified; `F-02-04` |
| Bounded state growth | care records 20, movements 256, advance entries 400, spill liability capped per tick, mortality debt clamped | no unbounded growth found in traced seams | `care.ts#MAX_CARE_TASK_RECORDS`, `livestock-movements.ts#HERD_MOVEMENT_CAP` | source-verified |
| Determinism | seeded draws on isolated streams; no wall-clock or `Math.random` in traced paths | deterministic by construction | `core` RNG helpers, `carry-over.ts` pure decision | source-verified |
| Invariant gate | `assertStateInvariants` after every validated tick and on persisted reads | a corrupt 730-day state fails at the boundary | `state/invariants.ts#assertStateInvariants` | source-verified |
| Terminal state | bankruptcy forces liquidation; `scoreFarmRun` carries both bases | terminal is well-defined | `scoring.ts#scoreFarmRun`, `#forcedLiquidationNav` | source-verified |

## Support cost
- Harness faults observed: **none measured** - no runtime was executed, so no support cost figure can be reported. This is not a claim of zero cost.
- The audit itself found no stack of failures that would obviously abort a second season; the known defects are silent under-accounting, not crashes.
- The most likely second-season support issue is economic, not technical: a run that never collects waste pays no collection penalty (`F-02-04`), while a run that over-works the owner keeps a floored capacity multiplier and never recovers stress except through rest days.

## Required follow-up (not performed)
A fixed-seed 730-day public-dispatcher run at seeds 1, 2 and 3 would be needed to turn this gate into PASS or FAIL. It is not authorized here.
