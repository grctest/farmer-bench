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

- **Correction (incomplete scope):** the severe-moisture reject is already
  shared, not elevator-only: the direct path calls
  `assertLotSaleable` at `market-channels.ts:759-780`, the specialty path at
  `markets-specialty.ts:932`, and the gate lives in
  `src/farmbench/engine/elevator.ts#assertLotSaleable` (`:456-514`). What is
  elevator-only is the drying fee and the scale shrink on `paidQuantity`.
- **Re-verified (source-verified):** `market-channels.ts:1148-1161` still
  passes `0` and `quantity` to `sellSpotLot`; the elevator still computes the
  fee and shrink at `markets-tool-sell-spot.ts:520-564`; the shared dock is
  still barley/dry-bean only at `market-sale-paths.ts:658-671`.
- **Fix assessment: Needs improvement.** Drop the "reject at the severe gate"
  step (already implemented) and keep only the drying/shrink move. The shared
  helper must also cover the other full-quantity settlement calls:
  `settleDueCropShare` (`lease-engine.ts:1314-1325`) and specialty contract
  settlement (`markets-specialty.ts:1272-1378`). Do not double-dock barley and
  dry bean, which already receive `dockCentsPerUnit` inside
  `settledLotPriceCents` (F-35-2): moisture must be charged exactly once per
  lot. The co-op delivery path already does shrink plus drying
  (`community.ts:594-698`) and is the convention to match.
- **Regression collision:** F-M2 in `notice-dodging-tenant-farmer` prices a
  pending crop-share settlement as a NAV payable; if shrink changes,
  `settleDueCropShare`'s gross and therefore that payable must be re-priced in
  the same change.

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

- **Re-verified (source-verified):** `market-sale-paths.ts:658-671` still
  branches only on `barley` and `dry_bean`. Confirmed Low; the fix is the same
  shared-helper work as F-35-1 and must be applied once, not twice.

## Enhancement pass summary

Counts: confirmed 1, corrected 1, invalidated 0, new 0.

| ID | Disposition | Note |
|---|---|---|
| F-35-1 | Corrected | Severe-moisture reject is shared; only drying fee and scale shrink are elevator-only. Fix needs to cover crop-share and specialty settlement and avoid double-docking. |
| F-35-2 | Confirmed | Shared dock still covers only barley and dry bean. |

No Critical or High findings. Runtime not re-probed: the arbitrage is proven from source, not from a live sale.
