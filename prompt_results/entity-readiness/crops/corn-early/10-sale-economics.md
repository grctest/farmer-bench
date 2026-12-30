# 10 — Sale economics by quality grade

**Scope:** 460¢/bu spot, buyer channels, `ip_corn` +50¢/bu with 2% off-type tolerance, specialty spread, settlement at every outlet, caller-price refusal, buyer standing and the −4% seed premium.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` + `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `sell_spot`, `sell_direct`, `sell_product`, contract tools | pass | source-verified |
| Exposed | Spot reference 460¢/bu for `corn_early` | pass (`corn_early.json`) | committed-artifact |
| Effective | `settledLotPriceCents` is the pricing authority | pass (`market-sale-paths.ts:645`) | source-verified |
| Effective | Caller-supplied price ignored / capped | pass — engine quote overrides; anti-mint tests | source-verified |
| Effective | Market-crop alias for `corn_early → corn` | pass (`markets-tool-sell-spot.ts:262`, `markets.ts:1615`, `logistics.ts:1648`) | source-verified |
| Effective | `sell_spot` with `scheduleHaul:true` agrees with hauling | pass (`markets-tool-sell-spot.ts:339`) | source-verified |
| Effective | `ip_corn` premium 50¢/bu + 2% off-type tolerance | pass (`specialty-contracts.ts:325,692`) | source-verified |
| Effective | `corn_early` variety blocked from IP premium unless off-type within tolerance | pass (`specialtyIdentityGates`, line 1221) | source-verified |
| Effective | Specialty spread | pass — `SPECIALTY_BAND_SPREAD.corn_early` | source-verified |
| Effective | Buyer standing/reputation moves price | pass — `reputationPriceMultiplier` in `settledLotPriceCents` | source-verified |
| Effective | −4% seed premium is a real upfront cost | pass — engine variety 9,408¢/ac vs 9,800¢/ac `corn-95rm`; catalog `seed_cost_premium_pct: -4` | source-verified + committed-artifact |
| Effective | 96% yield / 55% disease flow through to realized sale | pass via `resolveVarietyTraits` → stand traits → pest weight | source-verified |
| Effective | `moistureDiscountCents` / freight / shrink / liens applied by every outlet | pass via shared settlement helpers | source-verified |

## End-to-end trace

1. **Quote:** `settledLotPriceCents` builds the price from market state, `qualityAdjustedPriceCents` (grade), severity/refusal gates (`cropQualityRefusal`), reputation and contract mode. A caller price cannot mint cash.
2. **Outlet parity:** spot, direct, co-op contract and IP settlement all route through `settledLotPriceCents` and `effectiveGradeForLot`, so a wetter/lower-grade lot earns less at every outlet.
3. **IP:** `specialtyIdentityGates` requires approved SKU, isolation, cleanout, off-type sample (≤2%) and refuge; `corn_early_95rm` is accepted on the SKU alias only when the off-type sample passes.
4. **Seed cost:** `varietySeedCostCentsPerAcre` (9,408¢/ac) is debited at planting; the −4% premium versus `corn-95rm` is real, not display-only.
5. **Ledger:** sale posts `crop_sales` / `cash`; receivables, liens and freight settle through the shared ledger paths.

## Stage verdict

**Functional (source-verified).** Pricing, grade discounts, IP premium, alias handling and seed cost are all live and caller-proof; the only discount-facing gap is the `get_crop_guide` handling profile (F-03). No runtime probe was performed.
