# Findings and fixes

Ranked by severity. Every finding is **source-verified**; none is runtime-probed.

## F-35-1 (Medium) — Direct outlet skips moisture drying fee and scale shrink

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  (`:1148-1161`) versus
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (`:460-564`); shared dock path
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:658-671`).
- Why: the elevator path applies a severe-moisture reject, a drying fee and
  scale shrink to `paidQuantity`. The direct path calls `sellSpotLot` with
  `dryingFeeCents = 0` and `paidQuantity = quantity`. `settledLotPriceCents`
  only docks moisture for barley and dry bean, so wet corn/wheat/etc. sold
  direct pays full quantity at full grade price. The docs require shrink and
  moisture dockage at every outlet, and this is a repeatable arbitrage.
- Exact fix: compute the moisture gate, drying fee and scale shrink in a shared
  lot-level helper (move `elevatorDryingFeeCents`/`elevatorScaleShrink` usage
  out of `sellSpotToolEntries`) and feed the resulting `paidQuantity` and
  `dryingFeeCents` into the direct `sellSpotLot` call; reject at the severe gate
  on every grain/ oilseed outlet.
- Positive regression: a 20% moisture corn lot sold direct and at the elevator
  yields the same paid bushels and the same drying charge (within channel
  premium).
- Negative regression: a dry, No. 1 lot is unchanged at both outlets and still
  sells full quantity with no drying fee.

## F-35-2 (Low) — Moisture dock only covers two crops in the shared path

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (`:658-671`).
- Why: `dockCentsPerUnit` is non-zero only for `barley` and `dry_bean`. Any
  non-elevator outlet that relies on the shared helper has no moisture dock for
  other crops; parity depends entirely on the elevator-specific code.
- Exact fix: extend the per-crop dock rows (or route every grain outlet through
  the shared moisture helper above) so the dock is not elevator-only.
- Positive regression: wet wheat at a direct outlet prices below dry wheat of
  the same grade.
- Negative regression: a dry lot's price is unchanged.

## Counts

Critical 0, High 0, Medium 1, Low 1.
