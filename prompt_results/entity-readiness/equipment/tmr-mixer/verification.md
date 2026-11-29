# Verification — TMR mixer wagon

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; T1 specialist wagon, 3.5M/1.8M/78k, 7-day lead, 5 L/h, no catalog tank; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Wagon catalog, prices/lead, 5 L/h, no tank, `construct` | `catalog/data/equipment.json` | source-verified |
| Acquisition stamps no on-board tank | `machinery.ts#catalogFuelStamp:149` | source-verified |
| 100 L default tank and `fuelCapacityL` omission | `inputs.ts:109,965,1051-1055` | source-verified |
| Mix wear/conditions/fuel and ration calibration debit | `inputs.ts:945-989,1031-1045`; `machinery.ts:232,152`; `calibration.ts:45,91,352` | source-verified |
| Ration-to-milk loop, withdrawal gate | `dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`; `livestock/saleGateForHerd` | source-verified |
| Configure observability | `machinery.ts:758-759` | source-verified |
| Repair/auction/lien/fee | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Herd, feed inventories, crop farm and milk channels examined only as wagon dependencies.
