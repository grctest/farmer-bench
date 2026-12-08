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

## Enhancement pass
- **Re-verified (source-verified)**: `care.ts#MAX_CARE_TASK_RECORDS` `:169` with guards `:480-511` and slice `:579`; `carry-over.ts#pausedDays` `:376-393` (null guard `:384`) with `isPastAutoCancelThreshold` `:105-107`; `careStatus` `:402-453` and callers `species-husbandry.ts:693`, `livestock-tick.ts:578`, `livestock-welfare.ts:172`; `settleMortality` debt clamp `livestock-tick-helpers.ts:446-463`; `mastitisRiskFromMissedMilking` `dairy-operations.ts:899`; waste cap `waste-system.ts:236,278-294`.
- **Re-verified (committed-artifact)**: the four implementation-map documents are absent from `lat.md/`.
- **New**: NEW-01 — `recordCareTask` only stamps the performed task, so a care ledger can exist with `lastFed*` absent and `careStatus` skips the feed/water penalty (`care.ts:550-579,318-320,410-421`).
- **Could not be re-verified**: runtime multi-season behaviour (no probe authorized).
- **Queries used**: grep `pausedDays|pausedYearIndex|isPastAutoCancelThreshold` in `engine/scheduler`; grep `herdIsNeglected|healthPenaltyPerDay`; grep `mastitisRiskFromMissedMilking|MILK_ALTERNATE_OUTLETS|MILK_OUTLET_OVERRIDE_KEYS|machineWorkRateFactor`; grep `WASTE_NIGHT_LIABILITY_CAP_CENTS|wasteNightLiabilityAccrualCents`; grep `CALIBRATION_KINDS|calibrationFuelUpliftPct|function calibrationOverdue`; reads of `care.ts:40-169,300-729`, `carry-over.ts:90-119,370-409`, `livestock-tick-helpers.ts:360-470`, `livestock-reserves.ts:190-284`, `observe-alerts.ts:980-1014`, `ledger.ts:140-249`.
- **Evidence-class summary**: source-verified for all re-checked claims; committed-artifact for the docs check; no runtime-probed claims. The original verdict stands.
