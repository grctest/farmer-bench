# Verification — Combine (class 9)

## Method and labels

Source-only audit of current `src/` and `lat.md/`; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact** (CHANGELOG), **runtime-probed** (none), **historical**.

Persona: ruleset `standard`, horizon 365 days; combine absent from `starting_fleet`, T2 certification and 35-day lead required; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Catalog T2 combine/45 L per h/700 L/35-day/420 bu/`harvest`+`unload_grain`+`transport_machine`; 24M/12.6M/540k; absent from fleet | `catalog/data/equipment.json` | source-verified |
| Load/operations/validation/status; grain-handling loader | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `catalog/grain-handling.ts#loadGrainHandlingCatalog`; `tools/registry/machinery.ts:694` | source-verified |
| T2 gate, used mint 58/2,000 h, 35-day delivery | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205,622-632` | source-verified |
| Header crop scope, 18% mismatch, harvest-to-inventory | `engine/machinery.ts#headerCoversCrop:797`; `engine/harvest.ts#headerMismatchOutcome:347`, `#harvestToInventory:547` | source-verified |
| Setting windows, rotor loss, cracked grain, Night loss | `engine/machinery.ts:1353,1374,1403`; `engine/machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Wear/grounding/fuel/service/breakdown/rock | `engine/machinery.ts:232,152,578,509,1280`; `engine/harvest.ts:394-420` | source-verified |
| Calibration 365-day interval and consequences | `engine/calibration.ts:45,82`; `engine/machinery-system.ts:972` | source-verified |
| Repair/auction/resale economics, lien/fee timing | `engine/machinery.ts:824,855,912,400,477,1560,1711`; `tools/registry/machinery-auction.ts` | source-verified |
| Observability/tick/ledger/scoring/invariants | `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. The 35-day lead and 45 L/h burn are source facts, not an economic result.
- No catalog, config, test, source or `lat.md/` file was modified.

## Scope guardrails

Headers, crops, trucks, bins and contractors examined only as combine dependencies. No file outside the 8 assigned result folders was modified.
