# Verification — Milking parlor (6-stall)

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; T1 specialist parlor, 9M/4.5M/200k, 28-day lead, 6 stalls; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Parlor catalog, prices/lead, 6 stalls, `construct`, used mint | `catalog/data/equipment.json`; `machinery.ts:1122-1123,1153-1158` | source-verified |
| Default collect milks all clean cows; per-cow withdrawal gate; selective write | `registry-livestock.ts:952-969,1323-1331,1550-1567` | source-verified |
| Parlor state published by status | `machinery.ts:760-771` | source-verified |
| Parlor calibration 180 d and SCC drift | `calibration.ts:45,93`; `registry-livestock.ts:1333,1608-1622` | source-verified |
| Wear/breakdown/throughput and tank cap | `machinery.ts:232,266,286,578`; `registry-livestock.ts:1124,1485-1512`; `dairy-operations.ts` | source-verified |
| Milking-to-milk loop | `dairy-operations.ts#dailyMilkKg`, `#dairyTankTick` | source-verified |
| Repair/auction/lien/fee | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Herd, feed, calf raising, bulk tank and milk channels examined only as parlor dependencies.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` (herd-tank temperature authority)
- Resolved-symbol check: `src/farmbench/tools/registry/machinery.ts#checkAnimalSaleAllowed filter; dairy status map; CALIBRATION_KINDS; src/farmbench/engine/machinery-system.ts#applyMachineOdometer`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
