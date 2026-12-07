# Stage 2: Purchase

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Order path | `order_input` → `placeInputOrder` | `engine/input-market.ts:595-1022` | source-verified |
| One expense | prepaid dr / cash cr once | `input-market.ts:920-932` | source-verified |
| Unique lot | scheduled `inventoryLotId = L-PO-…`, delivered once | `input-market.ts:850-851,1071-1112` | source-verified |
| Duplicate guard | throws if lot id already exists | `input-market.ts:1071-1075` | source-verified |
| Feed lot consumption | mineral lot drawn down once per feed | `tools/livestock/registry-livestock.ts:879-900` | source-verified |

Both mineral products purchase through the same input-order path: one cash posting at order, one inventory lot at delivery, and a unique id with a duplicate guard.

**Stage 2 verdict: Fully functional.**
