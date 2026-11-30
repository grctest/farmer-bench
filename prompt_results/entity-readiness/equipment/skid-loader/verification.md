# Verification — Skid loader

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; T1 loader, 3M/1.575M/67.5k, 0-day lead, 5 L/h, 70 L; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Loader catalog row, prices/lead, 5 L/h, 70 L, `construct`; used mint | `catalog/data/equipment.json`; `machinery.ts:1122-1123` | source-verified |
| Loader tank stamp at buy/lease | `machinery.ts#loaderFuelStamp:132`, `#catalogFuelStamp:149` | source-verified |
| `construct` binding and 0.5 h/8 kph switch | `machinery.ts:701,663`; `machinery-configure.ts:241` | source-verified |
| Gated `repair_structure` + storm cap | `machinery-repair.ts:458-472,517-525`; `infrastructure-assets.ts:104` | source-verified |
| Wear/fuel/service/breakdown | `machinery.ts:232,152,578,1280,213,223,266`; `machinery-system.ts:525` | source-verified |
| Configure/calibration observability | `machinery.ts:758-759`; `calibration.ts:45,82,302` | source-verified |
| Repair/auction/lien/fee | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Structures, bins, silos and contractors examined only as loader dependencies.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/tools/registry/machinery.ts` (status publishes configure/installedOptions)
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntry` (structure-repair gate)
- Resolved-symbol check: `src/farmbench/tools/registry/machinery.ts status map; src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntry`
- Resolved-symbol check: `src/farmbench/engine/machinery.ts#auctionSettlement / #AUCTION_RELIST_COST_CENTS:1438`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
