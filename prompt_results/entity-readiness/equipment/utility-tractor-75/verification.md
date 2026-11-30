# Verification — Utility tractor (75 hp)

## Method and labels

Source-only audit of current `src/` and the non-test `lat.md/` implementation map; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG / prior pack), **runtime-probed** (none), **historical** (prior audit text). Source arithmetic can prove a constant or code path, not dispatcher success.

Persona parameters: ruleset `standard`, horizon 365 days + second season (not executed), opening scenario `acquire/run utility_tractor_75 with T1 implements and grain handling`, seed not probed. Opening fleet: condition 65 / 3,200 h / 1,800,000¢.

## Claims verified against current source

| Claim | Current source | Label |
| --- | --- | --- |
| Catalog T1/75 hp/7 L/h/70 L/0-day/`transport_machine` and three prices | `catalog/data/equipment.json:5-28`; `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8` | source-verified |
| Catalog load and machine validation at load | `catalog/equipment.ts:189,213` | source-verified |
| Buy/lease/sell, used mint 58 / 2,000 h, T1 tier exemption | `engine/equipment-acquisition.ts:38,53,83,107`; `machinery.ts:512` | source-verified |
| Wear formula, mud 2.5/frozen 1.6/forced 1.5, grounding 40, 7 L/h | `machinery.ts:152,232,509,578,1280` | source-verified |
| Service 100 h / 500 km, maintenance 2%+12,000¢, hazard cap .25/.6 | `machinery.ts:208,213,223,266`; `machinery-system.ts` | source-verified |
| Repair/downtime/parts, resale, auction commission/transport/relist | `machinery.ts:824,855,912,400,477,1427,1429,1435,1560,1711` | source-verified |
| Lay-up 8,500¢ at Night, unconditional odometer, cold start/exposure | `machinery-system.ts:1496,525,1501`; `machinery.ts:1307,1331` | source-verified |
| Diesel quote location (F-EQ-01) | `machinery.ts:1152`; `fuel-pricing.ts:4-31` | source-verified |
| Switch-trip vs field-plan speed (F-EQ-03) | `machinery.ts:663`; `machinery-configure.ts:241`; `registry-work-order-activation.ts:1468`; `registry-work-orders.ts:277,747` | source-verified |
| Observation/tick/ledger/scoring/invariants | `engine/observe.ts#buildObservation`; `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `invariants.ts:115` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13`; `lat.md/entity-readiness-implementation.md:37-51` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run, dispatcher probe, runtime success or terminal-state claim.
- Technical support and economic viability reported separately; economics source-derived only.

## Scope guardrails

Implements, crops, storage and contractors were examined only as tractor dependencies (power gate, attachment switch, haul, fallback). No file outside the eight assigned `prompt_results/entity-readiness/...` folders was modified.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/machinery.ts#travelSpeedKphFor:664` (switch-trip speed authority)
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153` (refuel quote authority)
- Resolved-symbol check: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL / #auctionSettlement / machinery-logistics.ts#lay_up_machine`
- Resolved-symbol check: `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
