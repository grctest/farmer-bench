# Stage 2: Purchase and lot

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Purchase posts one expense | prepaid dr / cash cr once (`placeInputOrder`) | `engine/input-market.ts:920-932` | source-verified |
| Delivery | prepaid cr / inventory dr once, unique lot id `L-PO-…` | `input-market.ts:1076-1112` | source-verified |
| Mixed lot id | `TMR-<year>-<day>-<ledgerSeq>` | `tools/registry/inputs.ts:1101` | source-verified |
| Mixed lot composition | `components` and `tmrMix.componentKg` persisted | `inputs.ts:1102-1130` | source-verified |
| Component debit | each component lot drawn down once | `inputs.ts:1079-1100` | source-verified |
| Missing component | `INSUFFICIENT_INVENTORY` with `missing` labels | `inputs.ts:684-693` | source-verified |
| Lot consumption | inventory lots drawn per feed | `tools/livestock/registry-livestock.ts:879-900` | source-verified |

Both paths create a unique lot and post cash exactly once. The `mix_tmr` path consumes the four source lots and stores their identity and kg on the output lot, which is the persisted truth later used at feeding.

**Stage 2 verdict: Fully functional.**
