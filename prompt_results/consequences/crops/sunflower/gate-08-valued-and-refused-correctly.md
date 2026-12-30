# Gate 8 — Valued and refused correctly

Re-verified against the current checkout on the audit date. **Verdict: Partially functional (source-verified).**

Pound truth is consistent through the harvest lot, spot, direct channels,
oil-crush and the IP sunflower-oil programme; no caller label upgrades a lot.
Two gaps remain: `assertLotSaleable`'s severe-moisture gate is bushel-only
(so direct and specialty outlets accept a >15% lb sunflower lot without a
drying refusal; `settle_elevator` cannot take a lb lot at all), and harvest
pollination is recomputed from harvest-day apiary/weather, allowing a
post-flowering hive deployment to raise the price.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `settle_elevator`, `sell_product` (redirects crop lots), `donate`. |
| Registration & availability predicate | `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`, `logisticsToolEntries`. |
| Handler | `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts`, `logistics.ts`. |
| Engine mutation | `markets.ts#sellSpotLot`; `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#buildSettlementTicket`; `direct-channels.ts`. |
| Scheduler / Night caller | None for settlement (tool-time); Night `limitOrders`. |
| Persisted state | Lot removed/reduced; `state.inventory`; `cash`/`receivables` ledger; `buyerStanding`; `marketSalePaths` counters. |
| Observation / alert | `get_inventory`, `lotQualityPricingInputs`, `get_bin_safety_status`. |
| Recovery action | dry_batch / aerate / reprocess / dispose. |
| Buyer / disposal gate | See outlet table below. |
| Ledger / NAV | `postLedgerEntry` on cash/receivables; `computeNav`; `assertStateInvariants`. |
| Source symbols | `market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`, `#bushelOnlyLotBlock`, `#wetLotSettlementAdjustment`; `markets.ts#marketPriceUnit`, `#MARKET_PRICE_UNITS`, `#sellSpotLot`; `crop-quality.ts#oilseedLbPerBushel`, `#grainTestWeightBand`, `#grainGradeAfterStorageDays`; `grade-discounts.ts#GRADE_DISCOUNTS`; `elevator.ts#buildSettlementTicket`, `#assertLotSaleable`; `specialty-contracts.ts#identityPreservedSettlementCents`, `#specialtyIdentityGates`, `#SPECIALTY_PROGRAMME_TERMS.sunflower_oil`. |
| Evidence class | source-verified |

## Outlet truth table

| Outlet | Unit truth | Moisture gate | Grade/price | Notes |
|---|---|---|---|---|
| Harvest lot (`harvestToInventory`) | `lb`, `valueCents = round(qty × 25·factor − dockage)` | none | grade = worst(high moisture >10%, light TW <28, US No.2/1, sclerotinia/bird ceilings, sample) | `crop-completion-harvest.ts`; `harvestGradeForCrop` |
| `sell_spot` | quote cents/lb; `quantityBu = lb / 30` for drying fee/shrink | oilseed-aware 15% severe gate (`elevatorMoistureDisposition`) | grade-adjusted quote (`qualityAdjustedPriceCents`); caller price rejected (`CALLER_PRICING_IGNORED`) | `markets-tool-sell-spot.ts:480-540` |
| `sell_direct` (incl. `oil_crush` 4%) | channel `unit_by_crop.sunflower = lb`; `expectedUnit = 'lb'`; grade-adjusted | `assertLotSaleable` returns null for `unit !== 'bu'` → **no severe gate**; `dryingService: false` | `directSalePriceCents` (premium × standing); callers price echoed as ignored | `market-channels.ts:865`, `1488` |
| `settle_specialty_contract` (`sunflower_oil`) | lb lot; premium 120 c/bu ÷ 30 = 4 c/lb; commodity price cents/lb | `assertLotSaleable` same bushel-only gap | `identityPreservedSettlementCents` adds premium when persisted gates pass; failed spec pays `failedLotPriceCents` | `markets-specialty.ts:1533`; `specialty-contracts.ts:860-884` |
| `settle_elevator` | bushel-only path: `haul_load` requires `lot.unit === 'bu'` (`logistics.ts:1038-1045`), so a lb sunflower lot cannot reach it; spot/direct/specialty are the lb outlets | n/a | n/a | n/a |
| `distance`/donation | via `donate` | n/a | no cash mint | `markets` group |

## Anti-laundering checks (source-verified)

- **Relabel / caller price.** Every sale path ignores caller `priceCentsPerBu`
  / `priceCentsPerUnit` (echoed in `ignoredArgs`) and re-prices from the
  engine quote and the lot's persisted grade; `sellSpotLot` uses the
  authoritative quote unless `priceIsStateDerived`.
- **Grade ceiling.** Sclerotinia timing, bird damage ≥20%, sample grade,
  high moisture, light test weight and cracked grain are folded through
  `worstGrade` at harvest; `settledLotPriceCents` refuses an upgrade from a
  caller label.
- **Bushel miscount.** `oilseedLbPerBushel('sunflower') = 30` is the only
  conversion; a `lb` lot cannot be treated as a 56 lb/bu corn lot. The
  direct-channel unit gate rejects a lot whose unit differs from the expected
  `lb`.
- **Fake oil label.** `specialtyIdentityGates('sunflower_oil', record)`
  requires approved SKU `seed-sunflower`, isolation, cleanout, off-type, oil
  spec and stewardship audit; missing evidence fails closed.
- **Flower → oilseed alias.** `market-channels.ts` rejects an ornamental bunch
  lot in a non-flower channel (`UNIT_MISMATCH_CODE`, “ornamental bunches cannot
  enter a non-flower channel”).
- **Pound vs bushel in `buildSettlementTicket`.** The ticket `unit` is
  carried and the arithmetic is `quantity × price` + explicit lines; no hidden
  conversion.
- **Retroactive pollination.** Not blocked: harvest pollination is recomputed
  from the harvest-day apiary/weather, so a hive placed after flowering raises
  the price. Finding F1.
