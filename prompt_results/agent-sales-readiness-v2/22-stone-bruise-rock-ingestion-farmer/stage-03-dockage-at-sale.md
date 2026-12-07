# Stage 3 - Dockage at sale

Confirm the bruise dockage reduces the price actually paid for root crops.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Quantity haircut | `* (1 - stoneDockage)` in `harvestedQuantity` | `src/farmbench/engine/crop-completion-harvest.ts:1315-1321` | source-verified |
| Lot value | `valueCentsPerUnit` from settled value factor | `src/farmbench/engine/crop-completion-harvest.ts:1356-1359` | source-verified |
| Downstream sale | inventory lot quantity x value consumed by market settle | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:565-...` | source-verified (path) |

## Trace

The dock is economic: fewer saleable units are created, so realised sale proceeds fall for a
stony field. It is not a separate per-unit price dock printed at the elevator; it is a
pre-sale quantity loss embedded in the lot.

## Verdict

Partially functional: cash effect is real, but the dockage is not itemised at settlement.
