# Stage 7 — Repair and parts — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: quote/NAV helpers | `engine/machinery.ts#repairQuoteCents:855`, `#repairNetNavCents:912` |
| source-verified: 2/4 days, parts 0/5/2, −1 express/−1 yard, floor 1 | `engine/machinery.ts#repairDowntimeDays:824` |
| source-verified: express 1.5×; yard half + parts lot + skill ≥0.5/4 h | `tools/registry/machinery-repair.ts#repairToolEntries` |

## Trace

`repair_machine` derives cash and NAV from the stable full-condition basis. `repairDowntimeDays` adds parts delay (0/5/2), subtracts 1 for express and 1 for yard, floors at 1 day; express costs 1.5×, yard half the cash quote plus a spare-parts lot and 4 crew-hours of a skill ≥0.5 worker. NAV debits the true cost once and cannot compound from a low resale basis. Rejection data discloses missing prerequisites. Evidence class: **source-verified**; no dispatcher probe.
