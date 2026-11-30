# Verification — Combine (class 9)

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; T2 combine absent from fleet, 24M/12.6M/540k, 35-day lead, 45 L/h, 700 L, 420 bu; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| T2 combine, 45 L/h, 700 L, 35 d, 420 bu, 3 capabilities; absent from starting fleet | `catalog/data/equipment.json` | source-verified |
| Catalog load/validation/status/grain-handling | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#validateMachine:213`; `catalog/grain-handling.ts` | source-verified |
| Used mint 58/2,000 h; lead activation | `machinery.ts#buy_machine:800` (`:1122-1123`, `:1185-1193`) | source-verified |
| Header scope/mismatch/harvest-to-inventory | `machinery.ts#headerCoversCrop:797`; `harvest.ts:347,547` | source-verified |
| Windows/rotor/cracked-grain/Night loss | `machinery.ts:1353,1374,1403`; `machinery-system.ts:1205` | source-verified |
| Wear/grounding/fuel/service/breakdown | `machinery.ts:232,152,578,509,1280,213,223,266` | source-verified |
| Calibration 365 d, repair/auction/lien | `calibration.ts:82,302`; `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Observability/tick/ledger/scoring/invariants | `observe.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |
| Prior remediation passes | `lat.md/machinery-labor.md`, `CHANGELOG.md` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. The 35-day lead and 45 L/h burn are source facts, not an economic result.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Headers, crops, trucks, bins and contractors examined only as combine dependencies.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` (harvest-grade authority)
- `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (rotor-loss settlement)
- Resolved-symbol check: `src/farmbench/catalog/equipment.ts parseEquipmentCatalog (fuel stamp) + src/farmbench/engine/machinery-system.ts#applyCombineLoss`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
