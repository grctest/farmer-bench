# Verification - Planter (8-row)

## Method

Source-first audit: prompt + brief -> lat.md design intent -> direct source reads tracing each stage from tool to schema, handler, engine mutation, Night/tick caller, observation, ledger/NAV and invariants. No `lat` CLI, no runtime probe.

## Sources read (direct)

- `src/farmbench/catalog/data/equipment.json`, `src/farmbench/catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `scenario.ts`, `physics.ts`, `work-windows.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-activation.ts`, `registry-work-orders.ts`, `scheduler.ts`

## Evidence classes used

- **source-verified** for every cited line/symbol.
- No **runtime-probed** claims; no **historical** claims used for status.

## Claims not verified

- Fixed-seed 365-day profitability.
- Second-year persistence of calibration date and compaction (reasoned from state but not run).
- Primary-observation coverage of width/capacity (I checked `observe.ts` but did not exhaustively enumerate every view).

## Runtime probes not performed

No `bun test`, no check chain, no live provider, no dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status |
|---|---|
| COMMON-06 recommendationId schema | Resolved (`fallbackArgKeysFor`). |
| COMMON-08 lay-up no-op | Resolved (`lay_up_machine` codes + ledger). |
| Invariants at post-invoke | Resolved (`dispatcher.ts:1520`). |
| F-EQ-02 odometer ruleset | Resolved (`applyMachineOdometer` unconditional). |
| planter stand/options and planter-opt | Resolved: `applyPlantCompletion` reads the bound planter calibration stamp; 1 h calibration accrues as labour pay. |
| NEW-CAL-DEBT | Still present for the starting-fleet unit (P8-01); a bought planter is stamped at purchase. |
| CAP-OBS / USED-BASIS | CAP-OBS remains Low; used basis is consistent with `realisticResaleValueCents`. |

## Uncertainties

- Line numbers are from this checkout.
- Whether `clean_implement` was intentionally retired is not documented in the prompt; I report it as an unconsumed seam (P8-02).

## Enhancement pass

Re-verified against the current tree (read/grep only, no runtime):

- `planter_8row` catalog row: T1, 75 hp, 6.1 m, 5 ac/h, 1,800,000 / 945,000 / 40,500¢, lead 0, weight 2,800 kg; starting fleet 65 / 1,000,000¢.
- P8-01: `scenario.ts:590-615` builds starting machines with no `calibrationDays`; `calibrationOverdue` (`calibration.ts:304-332`) returns true for a missing stamp - confirmed.
- P8-02: `cleanImplementToolEntry` (`machinery-logistics.ts:395`) is still not in `machineryToolEntries`; `implementFoulingPct`/`implementCleaningGate`/`foulingWearUpliftPct` have no caller outside the module - confirmed.
- P8-03: `no_till_coulter` appears only in `MACHINE_FACTORY_OPTIONS` and tool descriptions; `crop-completion.ts:951` reads only `precision_seed_meter` - confirmed.
- P8-04/P8-05: `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`); `applyMachineColdExposure` (`machinery-system.ts:2534-2611`) caps 8%/night but has no six-night counter - confirmed.
- New: `calibration_kit` is priced at 35,000¢ + 30 kg but `kitCalibrationDays` and the fallback call the same `deliveredCalibrationDays` (`registry/machinery.ts:1223-1233`, `:323-347`) (NEW-01).
- New: `applyCalibrationConsequences` checks `overdue('tyres')` unconditionally (`machinery-system.ts:1401-1411`) while `calibrationKindsForMachine` omits `tyres` for a planter (`machinery-logistics.ts:99`), so the notice cannot be cleared (`CALIBRATION_NOT_APPLICABLE`, `:149-163`) (NEW-02).

grep/read queries used: `no_till_couller` variants, `no_till_coulter`, `implementFoulingPct|implementCleaningGate|foulingWearUpliftPct|cleanImplementToolEntry`, `calibration_kit`, `TYRES_UNCALIBRATED`, `calibrationKindsForMachine`, `deliveredCalibrationDays|kitCalibrationDays`, `COLD_WEAR_MULTIPLIER`, `FALLBACK_TRAVEL_SPEED_KMH|repossessExpiredLeases`, `resaleValueAtCondition|realisticResaleValueCents|auctionRealisedGrossCents`, plus reads of `scenario.ts:550-649`, `calibration.ts:40-199,300-349`, `crop-completion.ts:870-999`, `machinery.ts:820-969,1100-1169,1480-1542,1760-1878`, `machinery-system.ts:1160-1412,2396-2611`, `machinery-logistics.ts:60-307`, `machinery-repair.ts:240-369`, `registry/machinery.ts:300-359,940-1009,1130-1249`.

Evidence-class summary: every enhancement-pass disposition is **source-verified**; nothing was runtime-probed (fixed setup for any future probe: seed 42, current ruleset, "standard diversified farm", 365 days).
