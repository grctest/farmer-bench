# 12 — Profit, invariants and repeatability

## Verdict

**Not verifiable for runtime/economic terms; source-verified for invariants and
persistence wiring.** No fixed-seed 365-day run was executed (no probe
authorisation), so no profitability claim is made. The structural ingredients
for a repeatable cycle exist; the High defects in PTS-60-01/-02 must be fixed
before a 365-day run can be trusted as evidence of the sprayer loop.

## Account reconciliation (source-derived, scenario day 1)

| Line | Value | Source |
|---|---|---|
| Sprayer catalog anchor (condition 60) | 800,000¢ | `equipment.json` starting_fleet |
| Sprayer persisted NAV | 600,000¢ | `buildStartingState` + `withRecomputedResale` (25% haircut) |
| New sprayer | 2,200,000¢ + 7-day lead | `equipment.json`, `buy_machine` |
| Used sprayer | 1,155,000¢, condition 58, 2000 h, immediate | `buy_machine` |
| Lease | 49,500¢/mo × 12 | `lease_machine` |
| Chemical cost | consumption × lot unit value at completion (+ shortfall payable) | `applySprayWorkOrderCore` |
| Calibration | 1 worker-hour per `calibrate_equipment` (owner-unpriced) | `machinery-logistics.ts` |
| Lay-up | 8,500¢ per `lay_up_machine` | `MACHINE_LAY_UP_COST_CENTS` |
| Fuel | tractor burn via `machineFuelBurnL` × `dieselQuoteCentsPerL` | `machinery-system.ts` |
| Overdue over-application | 15% extra chemical + 22.5% cash waste line | PTS-60-04 |
| Repair | NAV-consistent quote (parts + labour), downtime days | `machineRepairQuote` |
| Auction | gross − 3% − 15,000¢; failed = 7,500¢ | `auctionSettlement` |
| Crop protection | `sprayEfficacyForField` → `fieldPestQuality` → harvest `pestSettlementEconomics` | agronomy/harvest |

**Economic viability is not established.** One seed or a reference margin would
not establish it either.

## Invariants and durability

| Check | Source | Evidence |
|---|---|---|
| Invariants after every tool invoke | `runner/dispatcher.ts:1660` `assertStateInvariants(nextState)` | source-verified |
| Invariants after every tick | `engine/tick.ts#runTick` (summary always; full hub default) | source-verified |
| Ledger balance | `ledger.ts#assertLedgerBalanced`, `#postLedgerEntry` | source-verified |
| Once-keyed ledger | `hasLedgerOnceKey`, `postOnceKeyedLedgerEntry` used by repair and auction | source-verified |
| Sprayer hygiene invariants | `assertSprayerHygieneState` in `STATE_INVARIANT_DOMAINS` | source-verified |
| Calibration stamps persist | `MachineState.calibrationDays` carried by every state copy | source-verified |
| Field residue persists | `field.plantBackUntil*`, `herbicideCarryover`, `sprayRateByProduct` | source-verified |
| Lay-up crosses year boundary | `layUpYearIndex` / `layUpThroughYearIndex` (see PTS-60-09) | source-verified |
| Lease return removes the machine | `repossessExpiredLeases` at Night | source-verified |
| Year-boundary persistence of condition/calibration/residue | not executed | **not re-probed** |

## Repeatability

- Second cycle: the same machine can be reused year-over-year; calibration due
  at 180 days recurs; `sprayRateYearIndex` resets annual caps;
  `plantBackUntilYear` allows absolute-day comparisons across the boundary.
- `duplicateEquipmentAcquisition` blocks a fresh purchase of the same catalog
  id until the existing unit is sold (PTS-60-14) — note for replacement flows.
- Guard paths (no attachment, bare field, wrong hp, wet field, missing
  chemical, grounded, laid-up, overdue calibration) are all source-verified
  refusals; two of them (PTS-60-01, -02) currently **miss** the guard.

## Findings contributing to this stage

| Id | Severity | Impact |
|---|---|---|
| PTS-60-01 | High | 365-day run can complete a spray without the implement, invalidating the season evidence |
| PTS-60-02 | High | Bare-field sprays inflate chemical spend and write bogus crop state |
| PTS-60-04 | Medium | Over-application economics overstated (double count) |
| PTS-60-13 | Low | Starting NAV differs from the anchor used in any manual reconciliation |

## What a fixed-seed probe should assert

1. Seed `'7'`, `realism_v1`, 365 days, `buildStartingState`:
   from day 1 the sprayer is present, calibrated or overdue as expected, and can
   be configured to `utility_tractor_75`.
2. Complete ≥1 full spray cycle: purchase/chemicals → book → activate → Night
   wear → completion → harvest settlement; check no double debit of the same
   litres and that `SPRAYER_UNCALIBRATED` appears only when overdue.
3. Run to year rollover: condition, calibration day, residue and lay-up stamps
   persist; a second year is repeatable.
4. Drive every refusal in section 11 and confirm state is byte-identical after
   the refused call.
5. Confirm `assertStateInvariants` holds after each step.

