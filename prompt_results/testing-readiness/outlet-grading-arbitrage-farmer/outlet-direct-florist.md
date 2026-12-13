# Outlet: direct, florist and cull channels (`sell_direct`)

Information path: direct/CSA/food-hub/florist outlets must apply the same
grade, dock, hold and unit rules as the cash grain outlets before paying a
premium.

Docs: `lat.md/marketing-channels.md#Direct channels`,
`lat.md/flowers.md#Markets and settlement`,
`lat.md/marketing-channels.md#Unit-aware crop sale routing`.

## Source authorities

- `src/farmbench/tools/registry/market-channels.ts#sellDirect`
  (`:462-1384`):
  - unit resolution `channelSaleUnit` (`:596-601`, engine
    `direct-channels.ts:42-47` defaults to `bu`);
  - named-lot unit mismatch -> `UNIT_MISMATCH_CODE` (`:629-645`);
  - ornamental-into-non-flower -> `UNIT_MISMATCH_CODE` (`:648-665`);
  - accepted-grade gate `channelAcceptsGrade` (`:666-681`, `direct-channels.ts:63-73`);
  - cooling gate for flower lots (`:762-777`);
  - `assertLotSaleable` moisture/severe gate (`:823-844`);
  - `lotConsumptionBlock` only when `finishedPrice === undefined &&
    !livestockProduct && !graded`, and with `requireTraceability: false`
    (`:892-918`);
  - pricing `settledLotPriceCents` with `lotQualityPricingInputs`
    (`:1203-1221`), channel premium `directSalePriceCents`
    (`:1189-1193`), then `sellSpotLot(..., dryingFee 0, paidQuantity =
    quantity, ...)` (`:1258-1277`).

## Verified behavior

- Grade and lot-carried quality truth do flow through the shared authority;
  cull lots cannot enter non-cull channels; flower lots need a cooler.
- Gap (F-35-1, Medium): no moisture shrink or drying fee. `sell_spot`
  (`markets-tool-sell-spot.ts:476-576`) and `settle_elevator`
  (`logistics.ts:1650-1680`) shrink and dry a wet lot; `sell_direct` accepts
  every lot below the severe gate and pays the full wet quantity, at a channel
  premium. The same wet corn bushel is therefore worth more here than at the
  elevator.
- Gap (F-35-3, Low): direct settlement passes `requireTraceability: false`,
  while `sell_spot` requires traceability for residue-tested products. An
  untraceable tested lot can be sold direct without the
  `TRACEABILITY_INCOMPLETE` refusal the spot outlet returns.
- Gap (F-35-4, Low): when a channel declares neither `capacity_unit` nor a
  `unit_by_crop` entry, `expectedUnit` is `undefined` and `saleUnit` defaults to
  `bu`; a weight-unit lot can then be matched and priced with a per-bushel
  quote. `cover_mix_service` is such a channel in the shipped catalog.

Runtime: not re-probed.
