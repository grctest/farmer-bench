# Verification — Milking parlor (6-stall)

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; T1 specialist parlor, 9M/4.5M/200k, 28-day lead, 6 stalls; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Parlor catalog, prices/lead, 6 stalls, `construct`, used mint | `catalog/data/equipment.json`; `machinery.ts:1122-1123,1153-1158` | source-verified |
| Default collect milks all clean cows; per-cow withdrawal gate; selective write | `registry-livestock.ts:952-969,1323-1331,1550-1567` | source-verified |
| Parlor state published by status | `machinery.ts:760-771` | source-verified |
| Parlor calibration 180 d and SCC drift | `calibration.ts:45,93`; `registry-livestock.ts:1333,1608-1622` | source-verified |
| Wear/breakdown/throughput and tank cap | `machinery.ts:232,266,286,578`; `registry-livestock.ts:1124,1485-1512`; `dairy-operations.ts` | source-verified |
| Milking-to-milk loop | `dairy-operations.ts#dailyMilkKg`, `#dairyTankTick` | source-verified |
| Repair/auction/lien/fee | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Herd, feed, calf raising, bulk tank and milk channels examined only as parlor dependencies.
