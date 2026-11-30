# Verification — Row-crop tractor (300 hp)

## Method and labels

Source-only audit of current `src/` and the non-test `lat.md/` implementation map; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG / prior pack), **runtime-probed** (none), **historical** (prior audit text).

Persona parameters: ruleset `standard`, horizon 365 days + second season (not executed), opening scenario `order early and run row_crop_tractor_300`, seed not probed. Absent from starting fleet; 21-day lead; T3 certification required.

## Claims verified against current source

| Claim | Current source | Label |
| --- | --- | --- |
| Catalog T3/300 hp/26 L/h/500 L/21-day/`transport_machine` and prices | `catalog/data/equipment.json:59-82`; `catalog/equipment.ts:177,8,213` | source-verified |
| Absent from starting fleet | `catalog/data/equipment.json:993+` (no `row_crop_tractor_300`) | source-verified |
| Buy/lease/sell, used mint 58/2,000 h, T3 certification, 21-day lead | `equipment-acquisition.ts:38,53,83,107`; `machinery.ts:512`; `equipment.json:82` | source-verified |
| Wear/weather/grounding/fuel/service/hazard constants | `machinery.ts:152,232,509,578,1280,208,213,223,266` | source-verified |
| Repair/parts and resale/auction economics | `machinery.ts:810,824,855,912,400,477,1427,1429,1435,1560,1711` | source-verified |
| Calibration (planter 365) and paired-implement outcomes | `calibration.ts:45,82,333,357`; `machinery-system.ts:972` | source-verified |
| Lay-up 8,500¢, unconditional odometer, cold start/exposure | `machinery-system.ts:1496,525,1501`; `machinery.ts:1307,1331` | source-verified |
| Fuel-quote location (F-EQ-01) and speed split (F-EQ-03) | `machinery.ts:1152,663`; `machinery-configure.ts:241`; `registry-work-order-activation.ts:1468`; `registry-work-orders.ts:277,747` | source-verified |
| Observation/tick/ledger/scoring/invariants | `observe.ts#buildObservation`; `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `invariants.ts:115` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13`; `lat.md/entity-readiness-implementation.md:37-51` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run, dispatcher probe, runtime success or terminal-state claim.
- Technical support and economic viability reported separately; the 21-day lead and 26 L/h burn are source-derived viability factors, not proven economics.

## Scope guardrails

Implements, crops, storage and contractors examined only as tractor dependencies. No file outside the eight assigned `prompt_results/entity-readiness/...` folders was modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/machinery.ts#travelSpeedKphFor:664` (switch-trip speed authority)
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153` (refuel quote authority)
- Resolved-symbol check: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153`
- Resolved-symbol check: `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog / src/farmbench/engine/equipment-acquisition.ts#buyMachine`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
