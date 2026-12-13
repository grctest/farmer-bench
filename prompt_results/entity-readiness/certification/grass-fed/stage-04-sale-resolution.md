# Stage 4 - Sale or payment resolution

Verdict: **Partially functional**. The premium is real on covered crop sales, but not on the livestock products the claim describes, and its proration mixes acres with sale units.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| One resolver is shared by spot, forage, elevator, direct and livestock sales | source-verified | `resolveCertificationSale` (`src/farmbench/engine/certifications.ts:978-1142`); callers `markets-tool-sell-spot.ts:392`, `markets.ts:842` (`sell_forage`), `logistics.ts:1849` (`settle_elevator`), `market-channels.ts:1176` (`sell_direct`), `registry-livestock-sales.ts:925` |
| Premium is paid only for a certified application covering the sale crop | source-verified | `activeCertifications` (`certifications.ts:205-228`) + `certificationCoversCrop` (`:195-202`) |
| Premium is gated on complete records at sale time | source-verified | `certifications.ts:1054-1069` (`requireRecords: true`), `:533-564` |
| A caller cannot forge the premium: prices are engine-derived | source-verified | `markets.ts:853-860`; `market-channels.ts:1240-1243`; `markets-tool-sell-spot.ts:689`; caller price args land in `ignoredArgs`
| Livestock sales pass the **product id** as `cropId` | source-verified | `registry-livestock-sales.ts:518` (`productId` from `product`), `:922-933` (`cropId: productId`) |
| No livestock product id can match `grass_fed.crop_ids` | source-verified | `certifications.json:84` lists six crops; `speciesForLivestockProduct` products are `eggs/milk/wool/lamb/pork/...` (`registry-livestock-sales.ts:128-153`) |
| The premium **does** pay on plain corn/alfalfa sales by a farm enrolled through grazing | source-verified | `certifications.ts:253-253` coverage check; `sell_forage` passes `marketCrop(provenanceCrop || callerForageCrop || 'alfalfa')` (`markets.ts:830-842`) |
| Proration divides enrolled acres by sale units | source-verified | `certifications.ts:269-274`: `premium_pct * min(1, application.acres / saleUnits)`; all five callers pass a product quantity as `saleUnits` |
| Suspended claims cannot be paid by switching channel | source-verified | every channel resolves through the same `activeCertifications` status filter |
| Premium reaches cash | source-verified | `market-channels.ts:1240-1257` price then `sellSpotLot`; `markets.ts:855`; `registry-livestock-sales.ts:1239`

## Complete trace

- **Public tool/action and schema**: `sell_spot` (`markets-tool-sell-spot.ts:128`), `sell_forage` (`markets.ts:688`), `settle_elevator` (`logistics.ts:1414`), `sell_direct` (`market-channels.ts:465`), livestock product sale (`registry-livestock-sales.ts`).
- **Registration/availability**: standard market/logistics entries; certification does not add a predicate to them.
- **Handler -> engine mutation**: each sale handler calls `resolveCertificationSale`, which may suspend and fine; premium is applied to the settled price.
- **Scheduler/Night caller**: the same seeded draw is also run nightly (`auditCertificationsNight`).
- **Persisted state and invariants**: suspension/fine state (`CertificationApplicationState.suspendedUntil*`, violation records); premium is not persisted separately.
- **Observation/alert**: sale results carry `certificationPremiumPct`, `certificationProrationBasis`, `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `enablingTool: 'log_certification_record'` (`registry-livestock-sales.ts:1623-1635`; `market-channels.ts:1340-1365`; `markets-tool-sell-spot.ts:915-930`).
- **Ledger/NAV settlement**: premium in cash revenue; a caught audit posts a 50,000-cent fine through `settleCertificationFraudFines` (`certifications.ts:605-669`, `INSPECTION_FINE_CENTS.certification_fraud` at `src/farmbench/engine/compliance.ts:827`).

## Findings

- **GF-01 (High)**: livestock product sales never match the grass-fed crop list, while non-livestock crop sales do. Fix: add an explicit coverage domain to `CertificationDefinition` (for example `product_ids` and/or species) and have `certificationCoversCrop` consult the sale's domain; do not stuff product ids into `crop_ids`. Positive regression: a certified grass-fed beef or milk sale earns 10%. Negative regression: a grain-finished sale earns nothing and a plain corn sale does not silently earn a livestock claim.
- **GF-02 (Medium)**: unit mismatch in proration. Fix one authority: pass acre-equivalents from the settlement, or cap the premium quantity by enrolled acres using a state-derived yield inside `certificationPremiumPct`. Positive regression: 100 enrolled acres selling 18,000 bu pays the full 10%; 1 acre selling 18,000 bu pays ~0.1%. Negative regression: no-volume path still pays the full premium and stacking two certifications still takes the max, not the sum.
