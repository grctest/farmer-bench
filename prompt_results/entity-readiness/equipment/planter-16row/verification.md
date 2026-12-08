# Verification - Planter (16-row)

## Method

Source-first audit: prompt + brief -> lat.md intent -> direct source reads tracing each stage tool -> schema -> handler -> engine mutation -> Night/tick -> observation -> ledger/NAV -> invariants. No `lat` CLI, no runtime probe.

## Sources read (direct)

- `src/farmbench/catalog/data/equipment.json`, `catalog/equipment.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `scenario.ts`, `physics.ts`, `work-windows.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-activation.ts`, `registry-work-orders.ts`, `scheduler.ts`

## Evidence classes used

- **source-verified** for every cited line/symbol. No runtime-probed or historical claims.

## Claims not verified

- Fixed-seed profitability and the 9 ac/h window advantage versus breakdown exposure.
- Second-year persistence of calibration/compaction (reasoned, not run).
- Primary-observation coverage of width/capacity (low confidence; flagged Low).

## Runtime probes not performed

No `bun test`, no check chain, no live provider, no dispatcher probe.

## Prior-audit / prompt-note items checked

| Item | Status |
|---|---|
| COMMON-06 / COMMON-08 / invariants / F-EQ-02 | Resolved (see bulk-tank verification for the same evidence). |
| planter stand/options and planter-opt | Resolved: completion reads the bound planter calibration stamp. |
| NEW-CAL-DEBT | Does not apply to `planter_16row`: not in the starting fleet and purchase stamps `planter`. |
| CAP-OBS / USED-BASIS | CAP-OBS remains Low; used basis consistent. |

## Uncertainties

- Line numbers are from this checkout.
- Whether `clean_implement` was intentionally retired is undocumented; I report it as an unconsumed seam.

## Enhancement pass

Re-verified against the current tree (read/grep only, no runtime):

- `planter_16row` catalog row: T2, 150 hp, 12.2 m, 9 ac/h, 6,500,000 / 3,412,500 / 146,250¢, lead 21, weight 4,500 kg; not in `starting_fleet`.
- P16-01: `cleanImplementToolEntry` (`machinery-logistics.ts:395`) still unregistered; fouling helpers still have no settlement caller - confirmed.
- P16-02: `no_till_coulter` is still weight/price only; `crop-completion.ts:951` reads only `precision_seed_meter` - confirmed.
- P16-03: `machineTierAllowedFor` (`equipment-acquisition.ts:38-50`) still requires a qualified tier or `equipment_training` - confirmed.
- P16-04: `LEAD_TIME_EXCEEDS_HORIZON` at `registry/machinery.ts:961-974` (buy) and `:1739-1752` (lease) - confirmed.
- P16-05: `COLD_WEAR_MULTIPLIER = 4`; no six-night cap in `applyMachineColdExposure` - confirmed.
- New: `calibration_kit` no-op and unclearable `TYRES_UNCALIBRATED`; both canonical in `planter-8row` NEW-01/NEW-02.

grep/read queries used: `no_till_coulter`, `implementFoulingPct|implementCleaningGate|foulingWearUpliftPct|cleanImplementToolEntry`, `calibration_kit`, `TYRES_UNCALIBRATED`, `calibrationKindsForMachine`, `COLD_WEAR_MULTIPLIER`, `FALLBACK_TRAVEL_SPEED_KMH|repossessExpiredLeases|deliveredCalibrationDays`, plus reads of `machinery.ts:820-969,1100-1169,1480-1542`, `crop-completion.ts:870-999`, `machinery-system.ts:1160-1412,2396-2611`, `machinery-logistics.ts:60-307`, `registry/machinery.ts:300-359,940-1009,1130-1249`.

Evidence-class summary: every enhancement-pass disposition is **source-verified**; nothing was runtime-probed (fixed setup for any future probe: seed 42, current ruleset, "standard diversified farm", 365 days).
