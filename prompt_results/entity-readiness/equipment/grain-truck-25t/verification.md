# Verification — Grain truck + trailer (25 short tons)

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; starting-fleet truck condition 60 / 6,500 h / 2,200,000¢, T1, 7-day lead, 0.35 L/km, 300 L; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Truck catalog, prices/lead, 25-ton payload, 3 capabilities; starting 60/6,500 h/2.2M | `catalog/data/equipment.json` | source-verified |
| Load/validation/status | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#validateMachine:213`; `machinery.ts:755-785` | source-verified |
| Catalog tank stamped at buy/lease | `machinery.ts#catalogFuelStamp:149` (`:1183`, `:1813`) | source-verified |
| Compliance gates (payload/GVW/axle/CDL) | `crop-haul.ts#haulLoadGate:60`; `scheduler/index.ts:455` | source-verified |
| 56 lb/bu hardcode; distance burn per tick | `crop-haul.ts:82,91`; `machinery-system.ts:629-664`; `scheduler/index.ts:2107` | source-verified |
| Wear/fuel/service/breakdown; nightly odometer | `machinery.ts:232,152,578,1280,213,223,266`; `machinery-system.ts:525,1501` | source-verified |
| Configure/calibration observability | `machinery.ts:758-759`; `calibration.ts:45,82,302` | source-verified |
| Repair/auction/lien/fee economics | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Bins, elevators, buyers, dryer and contractors examined only as truck dependencies.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` (test-weight authority)
- `src/farmbench/engine/machinery.ts#machineFuelBurnL` (burn authority)
- Resolved-symbol check: `src/farmbench/catalog/equipment.ts fuel stamp; src/farmbench/tools/registry/machinery.ts status map; src/farmbench/engine/machinery-system.ts#applyMachineOdometer`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
