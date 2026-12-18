# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.** Every florist/spot/direct/donation/processing/forced-sale
outlet consumes the same persisted grade (`persistedFlowerSaleGrade`), vase-life truth and demand
cap; bushel/test-weight/25¢-per-lb conversions and caller label lifts are refused. The valuation
defects are the stale book value of a culled settlement remainder (F7) and the unrelated cooler
NAV double count (F8); the grade-truth path itself is intact.

## Valuation and refusal inventory

| Outlet / bypass | Price / grade source | Refusal behaviour | Exact symbol | Evidence |
|---|---|---|---|---|
| `florist_direct` | `directSaleEffectiveGrade` → `persistedFlowerSaleGrade`; `settledLotPriceCents` with `GRADE_DISCOUNTS` A0/B0.08/C0.22/cull0.65 and market quote | cull/failed holding refused before settlement | `market-channels.ts#directSaleEffectiveGrade:169-200`, `#marketChannelsToolEntries:1204`, `market-sale-paths.ts#settledLotPriceCents:476` | source-verified |
| `flower_cull` | cull-only accepted grades; negative premium channel (−60 %) | non-cull lots not accepted | `lat.md/flowers.md#Markets and settlement`, `markets.json` channel definition | committed-artifact + source-verified |
| `settle_florist_demand` | `effectiveSaleGrade = flowerLotHoldingFailed ? 'cull' : persistedFlowerSaleGrade(lot)`; price via `settledLotPriceCents` per lot take | `QUALITY_REFUSED` for cull/failed-only inventory; cap/dup/validation codes | `flower-enterprise.ts:523-568` | source-verified |
| `sell_spot` / elevator / haul / drying / insurance / futures | `bushelOnlyLotBlock` → `NON_BUSHEL_LOT` for any flower lot; `flowerLotMassPathRefusal` is an unused alias but the canonical gate has 8+ live callers | no cash, no conversion | `market-sale-paths.ts#bushelOnlyLotBlock:287-308`, `drying.ts:801,2153`, `elevator.ts:458`, `market-system.ts:1510`, `markets.ts:858` | source-verified |
| Relabel cull → florist_a | caller `grade`/`priceCents` keys ignored; `worstGrade`/`persistedFlowerSaleGrade` authoritative | label cannot upgrade | `market-channels.ts#directSaleEffectiveGrade`, `flower-quality.ts#persistedFlowerSaleGrade:235-250`, `grade-discounts.ts#worstGrade:93-107` | source-verified |
| Donation / feed / forced sale | `disposeRefusedLotForForcedSale` → `disposeFlowerLot`, 25¢/bunch to `losses` | no revenue minted; lot removed once | `market-channels.ts:209-249`, `community.ts:251-256`, `value-added-processing.ts:67-73`, `flower-enterprise.ts#disposeFlowerLot` | source-verified |
| Value-added / finished flower goods | `finishedGoodSaleGrade` → `persistedFlowerSaleGrade` | finished goods priced from stamped florist grade, not caller label | `market-channels.ts#finishedGoodSaleGrade:148-161` | source-verified |
| Specialty channel provenance | `saleConditionProvenance` discloses cooler setpoints from the held lot | caller condition keys ignored | `markets-specialty.ts`, `lat.md/flowers.md#Markets and settlement` | committed-artifact + source-verified |
| Culled remainder NAV | leftover relabelled `cull` but `valueCents` unchanged; `scoring.ts#collectRawSums` sums `lot.valueCents` | **F7:** NAV keeps premium basis (~675¢/bunch vs cull ≈315¢/bunch) until sale/disposal | `flower-enterprise.ts:583-613`, `scoring.ts:771-779` | source-verified |
| Cooler NAV | structure basis 500,000¢ + infrastructure asset basis 400,000¢ both added to `structures` | **F8:** one 400,000¢ outlay raises NAV by 900,000¢ | `infrastructure-assets.ts#buildFlowerCoolerStructure:617-640`, `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:27-40`, `scoring.ts:788-796` | source-verified |

## Gate tuple

- **Public tool/action + schema:** `sell_direct {lotId, channelId}`, `settle_florist_demand {cropId, quantity}`, `sell_spot`, `settle_elevator`, `haul_load`, `dry_batch`, forced-sale/donation/community flows.
- **Registration/availability:** markets domain, `florist_direct`/`flower_cull` channels; florist settlement order 136.6 phase M/A/E.
- **Handler:** `marketChannelsToolEntries`, `marketsToolEntries`, `diversificationToolEntries`.
- **Engine mutation:** inventory consumption, cash/crop_sales or losses/cash posting, settlement append.
- **Scheduler/Night caller:** `advanceFlowerEnterpriseNight` settlement notice; no auto-sale at Night.
- **Persisted state:** lot grade/value, settlement records, ledger.
- **Observation/alert:** `flower_unit:` unit-refusal readout, `QUALITY_REFUSED`, `FLOWER_SETTLEMENT`.
- **Recovery action:** re-cool, dispose cull, sell via cull channel.
- **Buyer/disposal gate:** persisted grade at every outlet; cull-only channel and paid disposal.
- **Ledger/NAV settlement:** one posting per sale/disposal; NAV from `lot.valueCents` and structures (F7/F8 exceptions).
- **Exact symbol:** `flower-enterprise.ts#settleFloristDemand`, `market-channels.ts#directSaleEffectiveGrade`, `market-sale-paths.ts#settledLotPriceCents`/`#bushelOnlyLotBlock`, `flower-quality.ts#persistedFlowerSaleGrade`.
- **Evidence:** source-verified.

**Conclusion:** Grade/valuation truth and refusal are correct at every outlet, so anti-laundering
holds; F7 and F8 are NAV valuation leaks rather than buyer bypasses.
