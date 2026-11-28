# Verification — Self-propelled sprayer

## Method and labels

Source-only audit of current `src/` and `lat.md/`; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact** (CHANGELOG), **runtime-probed** (none), **historical**.

Persona: ruleset `standard`, horizon 365 days; sprayer absent from `starting_fleet`, 35-day lead, T3 certification + certified applicator, 180-day calibration; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Catalog T3 sprayer/12 L per h/400 L/35-day/`spray`+`transport_machine`; 14M/7.35M/315k; absent from fleet | `catalog/data/equipment.json` | source-verified |
| Load/operations/validation, status | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `tools/registry/machinery.ts:694` | source-verified |
| T3 gate, used mint 58/2,000 h, 35-day delivery | `engine/equipment-acquisition.ts#machineTierAllowedFor:38-50`; `tools/registry/machinery.ts:898,938,1204-1205,622-632` | source-verified |
| Calibration kinds, 180-day sprayer interval, overapply/overlap, Night consequences | `engine/calibration.ts:45,82,338,357`; `engine/machinery-system.ts:972,1011-1062` | source-verified |
| Wear/grounding/fuel/service/breakdown | `engine/machinery.ts:232,152,578,509,1280,208,515,223,266` | source-verified |
| Repair/auction/resale economics, lien/fee timing | `engine/machinery.ts:824,855,912,400,477,1560,1711`; `tools/registry/machinery-auction.ts` | source-verified |
| Observability/tick/ledger/scoring/invariants | `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. Chemical waste is source-derived only.
- No catalog, config, test, source or `lat.md/` file was modified.

## Scope guardrails

Crops, operators, chemicals and contractors examined only as sprayer dependencies (certification gate, calibration consequence, drift notice, fallback). No file outside the 8 assigned result folders was modified.
