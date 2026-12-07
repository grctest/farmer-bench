# Verification

## Method
Source-first review of `state/foundation-seams.ts`, `state/herd-care-state.ts`, `state/herd-state.ts`,
`livestock-health.ts`, `livestock-sale-gate.ts`, `livestock-processing.ts`, `food-safety.ts`,
`waste-system.ts`, `livestock-tick-helpers.ts`, `observe-alerts.ts`, `ledger.ts`, `scoring.ts`.

## Source-derived checks
| # | Check | Result |
|---|---|---|
| 1 | Infection is persisted (pathogen, severity, stamps, radii) | Pass — `HerdDiseaseState`, `HealthEpisodeState` |
| 2 | Cohort/flock spread rolls up once | Partly verified — `settleMortality` integer debt; pen-level SEIR not probed |
| 3 | Movement/isolation cannot be bypassed | Pass at gate; **Gap** for non-avian unresolved distance (F2) |
| 4 | Treatment/withdrawal persisted until expiry | Pass — `withdrawalTicksRemaining` |
| 5 | One sale-gate code set across outlets | Pass — `LIVESTOCK_SALE_GATE_CODES` |
| 6 | Food-safety hold blocks sale + donation | Pass for `SharedConsumptionOutlet`; honey scope **Gap** (F3) |
| 7 | Apiary hold survives early bottling | Pass by design (`apiarySaleBlocked` re-checks at sale) |
| 8 | Processor slot cannot double-book | Pass — `processorSlotLedgerKey` + `processorBookedHead` |
| 9 | Condemned stock cannot regain premium | Partly verified — grade/hold carry; processor acceptance **Gap** (F1) |
| 10 | Year-boundary persistence | Partly verified — absolute stamps pass; relative disease countdown unproven (F4) |

## Replay / year-boundary assertions
- Episode `startedYearIndex` and `materialLotId` are absolute and replay-stable.
- Withdrawal is tick-based, so it survives day/year rollover identically.
- `residueTestResult` is a persisted outcome, so a retry does not re-roll.

## Explicit non-re-probed statements
- **Runtime not re-probed.** No seed-1/2/3, cohort/individual-detail, 730-day or `realism_v1` run; no dispatcher probe (none authorized).
- No tests, lint, typecheck, `lat check`, full checks or providers were run.
- Gate 10 is **Not verifiable**, not passed.
