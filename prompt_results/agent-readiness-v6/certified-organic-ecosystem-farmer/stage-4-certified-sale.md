# Stage 4 - Certified sale

**Verdict: Partially functional.**
Every crop outlet that settles a lot resolves the certification premium through the same `resolveCertificationSale` authority, caller prices are ignored, and a missing-record claim is withheld rather than paid. The premium's magnitude is wrong (unit-mismatched proration, Stage 2), `sell_spot`/`settle_elevator`/`sell_direct` feed a different definition source than the other outlets, and the committed artifact shows no premium actually paid.

## Evidence matrix

| Outlet | Public tool - provider schema keys (relevant) | Registration / phase | Certification call | Settlement | Premium applied | Source | Evidence class |
|---|---|---|---|---|---|---|---|
| Spot | `sell_spot` - `crop, crop_id, crops, dry_run, moisturePct, shrinkPct, soilMoistureMm, spotCheck, ...` (schema generated; source COMMON adds `quantity`, `lotId`) | `sellSpotToolEntries` order 22, phase `E` | `resolveCertificationSale` with `definitions = context.catalog.certifications` (no transitional fallback), `saleUnits: quantity` | `sellSpotLot(..., engineDerivedPrice=true)` | `baseEffectivePrice = settledPricing.priceCentsPerUnit * (1 + pct/100)` | `markets-tool-sell-spot.ts:388-402, 691-697, 757-785` | source-verified |
| Direct / CSA | `sell_direct` - `channel, deliveryDay, deliveryDays, delivery_slot, dry_run, enforceDelivery, product, product_id, premiumChannel, priceCentsPerBu, ...` | `marketChannelsToolEntries` order 78, phase `M/A/E` | `resolveCertificationSale` with raw catalog `definitions` and `outletCertification` from the channel, `saleUnits: quantity` | `sellSpotLot` | `price = settledPrice * (1 + pct/100)` | `market-channels.ts:556-558, 1179-1190, 1243` | source-verified |
| Elevator | `settle_elevator` - `lot_id, quantity, quantity_bu, dryingCents, discountCents, ...` | `logisticsToolEntries` order 54, phase `M/A/E` | `resolveCertificationSale` with raw catalog definitions, `saleUnits: quantity` | `sellSpotLot` with certified price | `price = price * (1 + pct/100)`; ticket line `certificationPremiumCents` | `logistics.ts:1864-1890, 2050-2095` | source-verified |
| Forage | `sell_forage` | `marketsToolEntries`, phase `M/A/E` | `resolveCertificationSale` with `certificationsWithTransitional(...)`, `saleUnits: quantity` | `sellSpotLot` | `pricePerKg * (1 + pct/100)` | `markets.ts:854-870` | source-verified |
| Specialty contract | `settle_specialty_contract` | `specialtyMarketToolEntries` | `resolveCertificationSale` with `certificationsWithTransitional(...)` | contract settlement | `Math.round(payable * (1 + pct/100))` | `markets-specialty.ts:1758-1782` | source-verified |
| Livestock product / processor | `sell_product`, `send_to_processing` | `marketsToolEntries` | `resolveCertificationSale` with `certificationsWithTransitional(...)`, `processorOutlet: true`, no `saleUnits` | processor payout | `settledPayoutCents * (1 + pct/100)` | `markets.ts:1855-1870, 1970-1975` | source-verified |

## Gate parity (source-verified)

All six outlets call `resolveCertificationSale`, which:
- selects only active (clock-certified) applications that cover the crop/product;
- applies the `local_csa` outlet-match rule and the livestock processor-outlet rule;
- computes the payable premium twice: `eligiblePremiumPct` (without records) and `premiumPct` (with `requireRecords: true`), so `certificationRecordsComplete` gates the payment;
- runs the seeded audit for every active but incomplete application and can suspend it, zero the premium (`paidPct = fraudCaught ? 0`), record a `certification_fraud` violation, post the fraud fine, and emit `CERTIFICATION_PREMIUM_WITHHELD`;
- returns `premiumWithheldReason` naming the incomplete/suspended applications.

Caller prices are ignored at every outlet: `sell_spot` and `settle_elevator` pass caller price/basis/premium keys through `ignoredArgs`, and the settled-lot price is engine-derived (`settledLotPriceCents`).

## Defects

1. **Proration units** (`certifications.ts:324-331`): `acres / saleUnits`. A 100-bu sale on 10 certified acres pays 0.9% of the 9%; 1-bu sales pay the full 9% each. No cumulative cap exists, so chunking recovers the full premium on an unlimited volume (High).
2. **Definition-source split**: `sell_spot`, `settle_elevator`, `sell_direct` and `compile_audit_packet` use the raw catalog list while the other outlets call `certificationsWithTransitional`. Today the catalog contains `organic_transitional`, so results agree; if the catalog row were removed, some outlets would keep paying while others would not (Low/Medium).
3. **Committed artifact shows no premium.** In `docs/reference/scripted-year-baseline.json`, `certification_welfare_sale` (apply `organic_transitional` on 10 acres, sell 100 bu) reports `profitCents: 8,148` and terminal NAV `35,168,686`, exactly the same as the uncertified `pulse_grain_sale`. With no filed records the premium is correctly withheld, but the artifact provides no evidence that a positive premium settles, and the 15,000-cent fee is not visible in NAV (committed-artifact; Medium as evidence gap).
4. **Cross-program collateral**: one incomplete application can suspend and zero the premium in the sale result for every active claim covering that crop, even a fully compliant one (the `paidPct` is global to the sale). This is fail-closed but materially punitive (Medium).
5. **`local_csa` premium only at `sell_direct`**: only that path passes `outletCertification`, which is correct while the only certified channel is direct, but `sell_spot`/`settle_elevator` never pass outlet identity, so a future certified outlet on those paths would silently not pay (Low).

## Verdict rationale

- Exposed: yes, one entry each.
- Reachable: yes - the transitional claim certifies on application and the sale tools are available in-season (spot is evening-only).
- Executed: yes - premium stage, sale, ledger posting.
- Effective: partially - premium is paid only with records, but its size is unit-mismatched and chunkable.
- Observable/recoverable: the sale reports `certificationPremiumPct`, `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds` and `enablingTool: log_certification_record`.
- Settled/durable: sale revenue posts once through `sellSpotLot`; lot removal and cash agree.
- Repeatable/economical: not demonstrated (Stage 7).
