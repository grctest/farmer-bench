# Verification — Row-crop tractor (150 hp)

## Method and labels

Source-only audit of current `src/` and `lat.md/`; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact** (CHANGELOG), **runtime-probed** (none), **historical**. Arithmetic can prove impossibility, not dispatcher success.

Persona: ruleset `standard`, horizon 365 days; opening fleet has this tractor at condition 55 / 5,800 h / 3,800,000¢ resale; T2 acquisition requires `equipment_training`; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Catalog T2/150 hp/14 L per h/250 L/7-day/transport_machine; prices | `catalog/data/equipment.json` | source-verified |
| Load/operations/validation; status tool | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` | source-verified |
| T2 certification gate, used mint 58/2,000 h, 7-day delivery | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205` | source-verified |
| Wear/grounding/fuel/service/breakdown mechanics | `engine/machinery.ts:232,152,578,509,1280,208,515,223,266` | source-verified |
| Calibration 365-day planter/tyres and Night consequences | `engine/calibration.ts:45,82`; `engine/machinery-system.ts:972` | source-verified |
| Repair/auction/resale economics, lien and fee timing | `engine/machinery.ts:824,855,912,400,477,1560,1711`; `tools/registry/machinery-auction.ts` | source-verified |
| Observability/tick/ledger/scoring/invariants | `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. Economics are source-derived only; generic reference profit does not establish this entity's profitability.
- No catalog, config, test, source or `lat.md/` file was modified.

## Scope guardrails

Implements, crops, storage and contractors examined only as tractor dependencies. No file outside the 8 assigned result folders was modified.
