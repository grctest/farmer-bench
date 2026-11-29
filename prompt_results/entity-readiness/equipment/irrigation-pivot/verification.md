# Verification — Irrigation pivot

## Method and labels

Source-only re-audit of current `src/farmbench/**` and non-test `lat.md/` (2026-11-28). No `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.** Persona: `standard`, 365-day horizon; T2 pivot, 12M new, 28-day lead, no used/lease price; seed not probed.

## Claims verified

| Claim | Current source | Label |
|---|---|---|
| Pivot catalog, prices/lead, 12 L/h, 100 L, 2 capabilities | `catalog/data/equipment.json` | source-verified |
| `USED_UNAVAILABLE` / `LEASE_UNAVAILABLE` | `machinery.ts:833-839,1655-1659` | source-verified |
| Field binding, irrigation window, water-stress path | `machinery.ts:701`; `machine-capability.ts:290-320`; `water-rights.ts` | source-verified |
| 6,000¢ field winterisation without pivot binding; 8,500¢ machine lay-up | `registry-work-orders.ts:1859-2009`; `water-rights.ts:656`; `machinery-system.ts:1496` | source-verified |
| Night burst consequence and repair once | `water-rights.ts:373-385`; `infrastructure.ts:547-633` | source-verified |
| Irrigation calibration 180 d and wear/fuel/service | `calibration.ts:45,82,302`; `machinery.ts:232,1280,213,223,266` | source-verified |
| Repair/auction/lien/fee | `machinery.ts:824,855,912,1560,1711`; `machinery-auction.ts:221-270` | source-verified |
| Tick/ledger/scoring/invariants | `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts` | source-verified |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run; no runtime success, profitability or terminal-state claim.
- No catalog, config, test, source or `lat.md/` file modified; no file outside the eight assigned folders touched.

## Scope guardrails

Fields, soils, weather, crops and contractors examined only as pivot dependencies.
