# Verification — Row-crop tractor (300 hp)

## Method and labels

Source-only audit of current `src/` and `lat.md/`; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact** (CHANGELOG), **runtime-probed** (none), **historical**. Arithmetic can prove impossibility, not dispatcher success.

Persona: ruleset `standard`, horizon 365 days; tractor absent from `starting_fleet`, T3 certification and 21-day lead required; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Catalog T3/300 hp/26 L per h/500 L/21-day; 16M/8.4M/360k; absent from starting fleet | `catalog/data/equipment.json` (`machines`, `starting_fleet`) | source-verified |
| Load/operations/validation; status after acquisition | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` | source-verified |
| T3 certification gate, used mint 58/2,000 h, 21-day delivery queue | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205,622-632` | source-verified |
| Wear/grounding/fuel/service/breakdown mechanics | `engine/machinery.ts:232,152,578,509,1280,208,515,223,266` | source-verified |
| Calibration 365-day and Night consequences | `engine/calibration.ts:45,82`; `engine/machinery-system.ts:972` | source-verified |
| Repair/auction/resale economics, lien/fee timing | `engine/machinery.ts:824,855,912,400,477,1560,1711`; `tools/registry/machinery-auction.ts` | source-verified |
| Observability/tick/ledger/scoring/invariants | `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. The 21-day lead and 26 L/h burn are source facts, not evidence of economic outcome.
- No catalog, config, test, source or `lat.md/` file was modified.

## Scope guardrails

Implements, crops, storage and contractors examined only as tractor dependencies. No file outside the 8 assigned result folders was modified.
