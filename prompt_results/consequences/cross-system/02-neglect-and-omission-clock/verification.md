# Verification

## Method
Source-first review of `care.ts`, `livestock-reserves.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`,
`dairy-operations.ts`, `machinery.ts`, `calibration.ts`, `waste-system.ts`, `wellbeing-system.ts`,
`scheduler/carry-over.ts`, `scheduler/capacity.ts`, `timing-curves.ts`, `observe-alerts.ts`, `ledger.ts`,
`scoring.ts`. Non-test `lat.md/` consulted for intent; `plans/` not used for status.

## Source-derived checks
| # | Check | Result |
|---|---|---|
| 1 | Each clock has a persisted stamp | Pass — care stamps, `missedMilkings`, machine hours, `pausedDay`/`pausedYearIndex` |
| 2 | Aging crosses ticks/phases/years | Pass — absolute ordinals via `clockOrdinal`/`absoluteRunDay` |
| 3 | Penalty bounded | Pass — care caps; calibration uplift cap; mortality rate clamp |
| 4 | One later chore cannot erase debt | Pass for health (same-day cap); **Gap** for claim guard overflow (F1) |
| 5 | Auto-cancel comparator single-sourced | Pass — `isPastAutoCancelThreshold` shared |
| 6 | Auto-cancel on legacy state | **Gap** — NaN when `pausedYearIndex` missing (F2) |
| 7 | Neglect reaches settlement | Pass via `livestock-welfare.ts:172`; **Gap** for ledger-less herds (F3) |
| 8 | Waste fine incremental and capped | Pass — `wasteNightLiabilityAccrualCents`, cap 50,000 |
| 9 | Observable before irreversible loss | Pass — `namedDeadlines`, `reserveAlerts` |
| 10 | No double cash/heal on retry | Pass within the ring window; **Gap** beyond it (F1) |

## Replay / year-boundary assertions
- Paused-order age uses `absoluteRunDay`, so a pause spanning day 365 ages correctly.
- Machine service hours/odometer are not rewound by the year boundary.
- `missedMilkings` and milk grade persist on `HerdState` into the next crop year.

## Explicit non-re-probed statements
- **Runtime not re-probed.** No seed-1/2/3, 730-day or `realism_v1` run; no dispatcher probe (none authorized).
- No tests, lint, typecheck, `lat check`, full checks or providers were run.
- Gate 10 is **Not verifiable**, not passed.
