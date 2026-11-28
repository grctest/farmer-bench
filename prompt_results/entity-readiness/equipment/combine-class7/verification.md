# Verification — Combine (used class 7)

## Method and labels

Source-only audit of current `src/` and `lat.md/`; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact** (CHANGELOG), **runtime-probed** (none), **historical**.

Persona: ruleset `standard`, horizon 365 days; starting-fleet combine at condition 60 / 4,100 h / 5,500,000¢ resale; T1, 14-day lead; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Catalog T1 combine/32 L per h/500 L/14-day/350 bu/`harvest`+`unload_grain`+`transport_machine`; 9.5M/4.9875M/213.75k; starting fleet 60/4,100h/5.5M | `catalog/data/equipment.json` | source-verified |
| Load/operations/validation/status; grain-handling catalog loader | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `catalog/grain-handling.ts#loadGrainHandlingCatalog`; `tools/registry/machinery.ts:694` | source-verified |
| Header crop scope, 18% mismatch loss, harvest-to-inventory | `engine/machinery.ts#headerCoversCrop:797`; `engine/harvest.ts#headerMismatchOutcome:347`, `#harvestToInventory:547` | source-verified |
| Setting windows, rotor loss, cracked grain, Night loss application | `engine/machinery.ts:1353,1374,1403`; `engine/machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Wear/grounding/fuel/service/breakdown; rock damage | `engine/machinery.ts:232,152,578,509,1280,208,515,223,266` | source-verified |
| Calibration 365-day interval and consequences | `engine/calibration.ts:45,82`; `engine/machinery-system.ts:972` | source-verified |
| Repair/auction/resale economics, lien/fee timing | `engine/machinery.ts:824,855,912,400,477,1560,1711`; `tools/registry/machinery-auction.ts` | source-verified |
| Observability/tick/ledger/scoring/invariants | `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. Losses are source-derived only.
- No catalog, config, test, source or `lat.md/` file was modified.

## Scope guardrails

Headers, crops, trucks, bins and contractors examined only as combine dependencies. No file outside the 8 assigned result folders was modified.
