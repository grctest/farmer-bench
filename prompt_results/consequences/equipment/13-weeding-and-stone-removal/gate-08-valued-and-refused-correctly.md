# Gate 8 — Valued and refused correctly

**Result:** Functional with a caveat.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `harvest_field` (whole-field and zoned), `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`, `donate_product`, `process_harvest_lot`, `store_root_crop` |
| Availability predicate | sale outlets require the lot in inventory; raw crop lots are redirected from `sell_product` to crop-sale channels (`market-sale-redirect.ts#cropSaleRedirectFor`) |
| Handler | `applyCropWorkOrderCompletion`; harvest settlement `crop-completion-harvest.ts`; `settleZonedRockIngestion` (`crop-zone-commit.ts:992`) |
| Engine mutation | lot `harvestedQuantity` (net of `1 − stoneDockage`), `valueCentsPerUnit` (via `settledValueFactor`), `harvestReport.stoneLoad` |
| Scheduler / Night caller | `scheduler` completion |
| Persisted state | lot quantity/unit/value, `harvestReport`, field `stoneLoad` |
| Observation / alert | `crop:stone_load:<field>`, `crop:handling_risk:<field>`, harvest loss attribution |
| Recovery action | pre-harvest `stone_pick`; post-harvest sorting via `process_harvest_lot` |
| Buyer / disposal gate | `sharedOutletLotBlock` (`food-safety.ts:1016`) gates every outlet (sale, processing, donation, feed) |
| Ledger / NAV | `postLedgerEntry` on crop sale; inventory value enters NAV |
| Exact source symbols | `crop-completion-harvest.ts:994-1014`, `:1440-1452`, `:1509-1514`, `crop-zone-commit.ts:450-467`, `:992-1065`, `crop-quality.ts#refinedRotationQualityFactor` (680) → `:713` |
| Evidence class | `source-verified` |

## How the stone/weed truth reaches the outlet

- **Stone** — the dockage is embedded at harvest in `harvestedQuantity` (`× (1 − stoneDockage)`) and in `settledValueFactor` through `soilGradingQualityFactor → stoneQualityFactor`. The stored lot therefore carries the damage in its quantity and unit value. No outlet recomputes it, and no weaker outlet (donation, feed diversion, alternate buyer, custom processing) can restore the lost bushels: they all consume the same stored lot record. `donate_product` additionally runs `sharedOutletLotBlock(lot, clock, 'donation', …)` and retires the lot for no cash.
- **Weed** — escapes feed field history, and `refinedRotationQualityFactor` multiplies `managementQuality` on the next stand (`agronomy.ts:2071`), which flows into the harvest quality overlay and the lot's unit value. `rotationWeedPressure` itself is bounded `[0,1]` and costs at most `4 %` of quality per unit (`crop-quality.ts:713`).
- **Refusal** — a residue-failed, held, pledged or unsound lot is refused identically across outlets by `sharedOutletLotBlock`; there is no caller-supplied grade or price path (caller price keys are echoed in `ignoredArgs` and ignored).

## Caveat (F-05)

The stone bruise dockage is applied **twice**: once in the value factor (`stoneQualityFactor`, floor 0.70) and again in the harvested quantity (`1 − stoneDockage`). At `stoneLoad = 3` on potato (sensitivity 1.5): `stoneBruiseDockagePct = 0.12`, `stoneDockage = 0.18`, `stoneQualityFactor = 0.82`, so revenue falls by `1 − 0.82 × 0.82 ≈ 0.328` rather than the 0.18 the published `stoneBruiseRiskPct` implies. It is monotone and bounded, and no outlet launders it, but the published risk percentage does not match the settled outcome.

## Anti-laundering checks

- Calling `sell_product` with a raw crop lot returns a redirect (`sell_spot`, `settle_elevator` or `sell_direct`), not a sale.
- `settle_elevator` ignores caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in favour of the realized price.
- Grader/settlement surface (`GRADE_DISCOUNTS`) prices from the same persisted lot grade.
- Donation pays zero cash and neutralises NAV standing.

## Result

Functional with a caveat: every outlet consumes the same stored stone/weed truth, with a source-verified double-application of the stone dockage.
