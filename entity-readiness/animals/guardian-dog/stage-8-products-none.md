# Stage 8 — Products and grading: none by design

The guardian dog has no saleable product: its catalog `products` array is empty, no species→product mapping resolves to it, and every livestock sale/processing outlet rejects an unmapped product before any inventory lot or receivable can be minted. This is the single most important identity check and it passes.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | No dog product alias in `speciesForLivestockProduct`; no grade for dogs. | [S] |
| Reachable | Any sale attempt resolves against the product catalog; a dog has no catalogued livestock product. | [S] |
| Executed | `sellLivestockProduct` rejects unknown/unmapped products at `:299-311`. | [S] |
| Effective | No inventory lot, receivable or cash from a dog. | [S] |
| Observable + recoverable | `UNKNOWN_ID` / `INVALID_SALE` with reason; non-destructive. | [S] |
| Settled + durable | No NAV asset from a dog *sale*; the 40,000¢ only appears as herd `valueCents` capital, never as `livestock_sales`. | [S] |
| Repeatable + economical | Repeat rejection stable. | [S] |

## Full trace

- **Public tool / action + exact schema.** `sell_product {product, quantity, channel?}`; `send_to_processing {herdId, product?}`; both in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485`). No dog product string is advertised.
- **Registration / availability predicate.** `marketsToolEntries` / `livestockToolEntries`; livestock-domain gate.
- **Handler.** `sellLivestockProduct` (`registry-livestock-sales.ts:258`): caller price args rejected (`:283-295`), product must exist and be `category === 'livestock'` (`:296-300`), `isMappedLivestockProduct` required (`:302-311`).
- **Engine mutation.** `speciesForLivestockProduct` (`:84-112`) returns `null` for any dog product; `NON_ANIMAL_LIVESTOCK_PRODUCTS` contains only `honey_extracted` (`:137-139`); `isMappedLivestockProduct` (`:149-154`) therefore false. No lot minted.
- **Scheduler / Night caller.** Not applicable; sale is a synchronous tool mutation.
- **Persisted state + invariants.** `InventoryLotState` untouched by dog attempts; `assertStateInvariants` rejects negative/fractional lots. No `guardian_dog` in `livestockSaleGate` product logic (`livestock-sale-gate.ts:236`).
- **Observation / alert.** `INVALID_SALE` reason `"catalogued livestock product has no source species mapping"`.
- **Ledger / NAV settlement.** `livestock_sales` credit only occurs after successful mapped sale (`:925-936`); unreachable for dogs.
- **Exact source symbols.** `catalog/data/animals/animals.json:137` (`"products":[]`); `registry-livestock-sales.ts:84-112,137-154,258,296-311,911-939`; `livestock-sale-gate.ts:236`; `livestock-processing.ts:623`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

None — no money-mint path found. This stage passes. The closest adjacent defect is the separate 60,000¢ "guardian_dog" *predator control* price (GD-09), which is a cost sink, not a product sale.
