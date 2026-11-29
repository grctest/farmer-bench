# Verification — Combine (used class 7)

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: ruleset `standard`, horizon 365 days; starting-fleet combine condition 60 / 4,100 h / 5,500,000¢, T1, 14-day lead; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| T1 combine, 32 L/h, 500 L, 14 d, 350 bu, 3 capabilities; 9.5M/4.9875M/213.75k; starting 60/4,100 h/5.5M | `catalog/data/equipment.json` | source-verified |
| Catalog load, operations, validation, status, grain-handling loader | `catalog/equipment.ts#parseEquipmentCatalog:177`, `#EQUIPMENT_OPERATIONS:8`, `#validateMachine:213`; `catalog/grain-handling.ts` | source-verified |
| Header scope, 18% mismatch, harvest-to-inventory | `machinery.ts#headerCoversCrop:797`; `harvest.ts#headerMismatchOutcome:347`, `#harvestToInventory:547` | source-verified |
| Windows, rotor loss, cracked grain, Night loss to graded lots | `machinery.ts:1353,1374,1403`; `machinery-system.ts#applyCombineLoss:1205` | source-verified |
| Wear/grounding/fuel/service/breakdown; rock damage | `machinery.ts:232,152,578,509,1280,213,223,266` | source-verified |
| Calibration 365 d combine interval and consequences | `calibration.ts:82,302`; `machinery-system.ts:972` | source-verified |
| Repair/auction/resale/lien economics | `machinery.ts:824,855,912,400,477,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Observability, tick, ledger, scoring, invariants | `observe.ts`, `tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |
| Prior remediation passes | `lat.md/machinery-labor.md`, `CHANGELOG.md` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim. Losses are source-derived only.
- No catalog, config, test, source or `lat.md/` file was modified. No file outside the eight assigned result folders was touched.

## Scope guardrails

Headers, crops, trucks, bins and contractors examined only as combine dependencies.
