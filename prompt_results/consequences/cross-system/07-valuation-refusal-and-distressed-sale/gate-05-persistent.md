# Gate 5 — Persistent

Grade/hold/withdrawal stamps, default markers, standing, liens and receivables survive their documented ticks, phases and crop years. Evidence class: **source-verified** for field semantics; the 730-day replay is **not re-probed**.

## Persisted fields and their year-365 behaviour

| Field | Written by | Stored form | Read in the new year by | Cleared by |
|---|---|---|---|---|
| `InventoryLotState.grade` | harvest, storage aging, drying, postharvest | string | `effectiveGradeForLot`, `settledLotPriceCents`, `gradeMultiplier` | only a lawful regrade/processing path |
| `InventoryLotState.quarantined` | feed-safety `hold`, product-spill stamp, automation egg collector | boolean | `lotGradeHoldQuarantineBlock` | explicit `release` / disposal |
| `InventoryLotState.lotHoldUntilTick` | honey harvest/bees | absolute tick | `lotHoldActive` vs `clock.ticks` | clock passing the tick, or residue clearance |
| `HerdState.treatments[].withdrawalTicks` | `recordTreatment`, drench | ticks from start | `withdrawalTicksRemaining` | elapsed ticks |
| `HerdState.quarantineUntilDay` | bought-in quarantine | absolute day ordinal | `livestockSaleGate` | ordinal passing |
| `HerdState.disease.quarantined` | `advanceHerdDisease`, `report_disease` | boolean | `herdQuarantined` | recovery/clearance |
| `HerdState.movements[]` purchase row | `appendHerdMovement` | dated row (earliest retained) | `arrivalStandstill` | standstill days elapsing |
| `marketSalePaths.counterpartyStanding` | delivery/standing writers | score map | `getBuyerStanding` | standing deltas only |
| `marketSalePaths.blacklistedBuyers` | default/blacklist path | id list | `buyerStandingBlock` | `appeal_contract_default` |
| `programsState.funds['delivery_miss:<buyer>']` | Night delivery misses | bushel number | `getBuyerStanding` | successful later delivery |
| `programsState.applications` pledge/release/payoff markers | pledge/lien tools | string list | `lienSaleGuard`, `lienSaleStatusForLot` | explicit release marker |
| `elevator.settlements[]` ticket rows | `persistElevatorSettlement` | record list | replay guard in `settle_elevator` | never (append-only) |
| Scheduled receivables / obligations | sale and program paths | rows with `dueYearIndex` | `upcomingObligationItems`, Night sweeps | settlement |

The clock is absolute (`clock.ticks`, `yearIndex`, `day`); `src/farmbench/core/calendar.ts#absoluteRunDay` and `src/farmbench/engine/clock.ts#clockAtTick` convert across years, and every hold above is compared against that absolute clock or a year-explicit ordinal. A source search of the writers/readers above found **no** branch that resets a hold, quarantine, grade, standing, blacklist or pledge marker because `yearIndex` changed. The only per-year resets are deliberate capacity keys: `processorSlotLedger` is keyed `<processor>:<yearIndex>-<day>`, and insurance/claim keys include the year, so a new year opens fresh capacity rather than clearing a liability.

## Year-boundary case S-YEAR

- Baseline: a lot held until tick T (> day 365), a herd inside a withdrawal, a buyer on the blacklist, a delivery-miss key and a pledge marker, all recorded before day 365.
- Trigger: `end_day`/`sleep` across day 365 (the only tool path that crosses days, bounded by `parseSleepRequest`).
- Immediate effect: `advancePhase` increments `yearIndex`, day resets to 1; no stamp is rewritten.
- Persistence: every reader above still receives the same persisted values; `lotHoldActive` compares absolute ticks, `arrivalStandstill` compares absolute ordinals, `buyerStandingBlock` reads the same map.
- Observation: the deadline wall recomputes `daysUntil` from year-aware arithmetic (`daysUntilYearDay`), so a carried deadline is still shown.
- Recovery: unchanged tools.
- Settlement: `settledLotPriceCents`, `buyerStandingBlock` and `forcedLiquidationNav` are pure functions of `FarmState` and read the same fields in either year.
- Verdict: **pass** for source semantics; exact 730-day hash identity not re-probed.

## Food-bank intake

`resetFoodBankIntake` (`src/farmbench/engine/community.ts`, called each Night from the finance lifecycle pass) resets only daily capacity; `FoodBankIntakeState` keeps receipts and donation standing, and `assertFoodBankIntake` enforces the published cap. A held lot cannot be gifted because the donation handler runs `lotConsumptionBlock`/`sharedOutletLotBlock` before the intake check.

## Verdict

Gate 5 passes on source evidence: no silent year-boundary clearing path exists for any refusal or liability stamp examined. The only year-scoped resets are capacity keys (processor slots, claim/insurance years), which is the documented design.
