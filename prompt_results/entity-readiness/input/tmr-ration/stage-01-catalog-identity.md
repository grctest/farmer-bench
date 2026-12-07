# Stage 1: Catalog identity

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Catalog row | `tmr-ration`, category `feed`, 45c/kg, unit `kg` | `catalog/data/products/feed.json:100-115` | source-verified |
| Supplier | `supplier_id: null`; note "Made on-farm with mix_tmr" | `feed.json:109-110` | source-verified |
| Price authority | Order pricing uses the catalog product base, never a caller price | `engine/input-market.ts:661, 770-812` | source-verified |
| Ration product set | `tmr-ration` is a `RATION_PRODUCTS` member | `engine/livestock-ration.ts:21-34` | source-verified |
| Species scope | dairy_cow required `tmr-ration`; substitutes listed | `livestock-ration.ts:90-94` | source-verified |

The row loads with a validated price and unit and is a recognized ration product. A caller price cannot enter the order quote.

The row is nevertheless dual-natured: `supplier_id: null` with the note that it is made on-farm, yet it has a `base_price` and no purchase path distinguishes "mixed lot" from "bought lot". The same product id is used for both, so a purchased lot and a mixed lot are indistinguishable downstream except by the presence of `tmrMix`/`components`.

**Stage 1 verdict: Partially functional.** Identity and price authority exist; the purchased-vs-mixed identity is not separated.

## Trace
- Public tool: `order_input` (`tools/registry/inputs.ts:158`), `mix_tmr` (`inputs.ts:606`).
- Handler: `placeInputOrder` (`input-market.ts:595`); `mix_tmr` invoke (`inputs.ts:653-1130`).
- Engine mutation: prepaid/cash posting and scheduled lot (`input-market.ts:906-932`); component consumption and TMR lot (`inputs.ts:1079-1130`).
- Persisted state: `ScheduledItemState`; `InventoryLotState.components` and `tmrMix` (`engine/state/storage-state.ts:47-56`).
- Observation: `tmrMixing` in `observe.ts:2945-2970`.
