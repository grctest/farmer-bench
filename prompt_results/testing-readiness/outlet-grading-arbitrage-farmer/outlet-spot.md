# Outlet: spot sale (`sell_spot`)

Information path: the spot sale must apply one grade authority, moisture dock
and shrink, and the shared hold gate before cash moves.

Docs: `lat.md/marketing-channels.md#Advice-led spot decisions`,
`lat.md/events-markets.md#Markets and prices`,
`lat.md/crop-operations.md#Quality grading`.

## Source authorities

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (`:124-982`): resolves the lot, calls
  `lotConsumptionBlock(lot, clock, { seed, requireTraceability:
  residueTestRequired(lot.productId) })` at `:420`, then prices through
  `spotQuoteForLot` and `settledLotPriceCents` with
  `lotQualityPricingInputs` (`:655-668`).
- Scale shrink and drying at `:476-576`:
  `elevatorScaleShrink(...)` and `elevatorDryingFeeCents(...)` from the
  grain-handling profile; `paidQuantity` is the shrunk quantity (converted to
  pounds for an oilseed lot).
- Settlement `sellSpotLot(..., dryingFeeCents, paidQuantity, ...)`
  (`:751-780`).

## Verified behavior

- Grade: `settledLotPriceCents` resolves DON, germination, bruise, severe
  moisture, splits, foreign material and protein from the lot and caps the
  grade before the haircut (`market-sale-paths.ts:481-549`).
- Moisture: the severe gate rejects; otherwise drying fee and scale shrink are
  charged and the paid quantity is reduced.
- Hold: `lotConsumptionBlock` returns `RESIDUE_HOLD_ACTIVE`,
  `TRACEABILITY_INCOMPLETE` or `UNSOUND_LOT` before pricing.
- Refusals from `settledLotPriceCents` (`CROP_QUALITY_REFUSED`,
  `NO_CONTRACT`, `UNSELLABLE_CROP`) return `payableCents: 0` and a disposal
  descriptor.
- This outlet is the reference implementation the others are compared with.

Runtime: not re-probed.
