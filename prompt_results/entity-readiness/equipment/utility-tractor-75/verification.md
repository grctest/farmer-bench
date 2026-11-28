# Verification — Utility tractor (75 hp)

## Method and labels

Source-only audit of current `src/` and `lat.md/`; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG), **runtime-probed** (none), **historical** (prior packs). Source arithmetic can prove impossibility, not dispatcher success.

Persona: ruleset `standard`, horizon 365 days; opening fleet already has this tractor at condition 65 / 3,200 h / 1,800,000¢ resale; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Catalog row T1/75 hp/7 L per h/70 L/0-day/transport_machine and prices | `catalog/data/equipment.json` | source-verified |
| Catalog load, operations union, machine validation | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213` | source-verified |
| Buy/lease/sell, used mint at condition 58 / 2,000 h, tier and delivery gates | `tools/registry/machinery.ts:898,938,1204-1205`; `engine/equipment-acquisition.ts:53,107,83` | source-verified |
| Wear formula, weather multiplier, grounding at 40, fuel burn | `engine/machinery.ts:232,152,578,509,1280` | source-verified |
| Service 100 h / 500 km, maintenance 2%+12,000¢, hazard cap .25/.6 | `engine/machinery.ts:208,515,223,266`; `engine/machinery-system.ts` | source-verified |
| Repair, auction, resale economics and relist fee (posted at failed settlement) | `engine/machinery.ts:824,855,912,400,477,1560,1711,1427,1429,1435` | source-verified |
| Night lay-up 8,500¢, odometer in all rulesets, cold start/exposure | `engine/machinery-system.ts:1496,520-529`; `engine/machinery.ts:1307,1331` | source-verified |
| Observation, tick, ledger, scoring, invariants | `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- Economics are source-derived only; one seed or generic reference profit does not establish this entity's profitability.
- No catalog, config, test, source or `lat.md/` file was modified.

## Scope guardrails

Implements, crops, storage and contractors were examined only as tractor dependencies (power gate, attachment switch, haul, fallback). No file outside the 8 assigned `prompt_results/entity-readiness/...` folders was modified.
