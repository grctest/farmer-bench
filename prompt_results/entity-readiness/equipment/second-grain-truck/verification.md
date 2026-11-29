# Verification — Second grain truck

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; distinct T1 truck absent from fleet, 4.5M/2.3625M/101.25k, 7-day lead, 0.35 L/km, 300 L; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Distinct truck catalog row, prices/lead, payload, 3 capabilities; absent from fleet | `catalog/data/equipment.json`; `equipment.ts#parseEquipmentCatalog:177` | source-verified |
| Per-unit status/validation | `machinery.ts:755-785`; `#validateMachine:213` | source-verified |
| Catalog tank stamped at buy/lease | `machinery.ts#catalogFuelStamp:149` (`:1183`, `:1813`) | source-verified |
| Per-unit compliance/wear/fuel/service | `crop-haul.ts:60`; `machinery.ts:232,1280,213,223`; `machinery-system.ts:525` | source-verified |
| Per-unit configure/calibration observability | `machinery.ts:758-759`; `calibration.ts:45,82,302` | source-verified |
| Shared capacity and per-order lots | `storage-logistics.ts`; `drying.ts`; `scheduler/index.ts` | source-verified |
| Per-unit repair/auction/lien/fee | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day with/without run; no runtime success or parallel-profit claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

First truck, bins, elevators, dryer and contractors examined only as second-truck dependencies.
