# Gate 8 — Valued and refused correctly (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.

Required proof: *all outlets consume the same grade, moisture, damage and specialty truth in pounds; no caller label upgrades a lot.*

**Verdict: PASS with low-severity unit caveats (source-verified).** Spot, direct, crush and specialty paths all price the same `lb` lot in cents per pound and convert only genuine bushel math on the 30 lb/bu basis. Refusal and downgrade are lot-carried. Two latent specialty unit seams (F8, F9) and the futures unit seam (F2) do not mint cash today but are not clean.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_specialty` (markets-specialty), `donate`, `settle_elevator` (not reachable for `lb`), `buy_futures`/`close_futures`. |
| Registration and availability predicate | sale tools `M/A/E`; `settle_elevator` `M/A/E` but requires a hauled `bu` lot. |
| Handler | `markets-tool-sell-spot.ts#sellSpotToolEntries`, `market-channels.ts#marketChannelsToolEntries`, `markets-specialty.ts#specialtyMarketToolEntries`. |
| Engine mutation | `markets.ts#sellSpotLot` (inventory consumption + ledger), `market-sale-paths.ts#settledLotPriceCents`, `specialty-contracts.ts#identityPreservedSettlementCents`. |
| Scheduler/Night caller | Night limit orders (bushel lots only); storage grade aging. |
| Persisted state | lot `grade`, `moisturePct`, `birdDamagePct`, `testWeight`, `donRiskPct`, `refusalReason`, `storageQuality`, `specialtyIdentity`, `programmeId`; contract `documents`, `settledLotIds`. |
| Observation/alert | `spotQuoteForLot` readouts; refusal codes `NO_CONTRACT`, `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`, `ELEVATOR_REJECTED`. |
| Recovery action | Dry/aerate, sign a buyer contract, sample the lot, file identity documents, donate, crush. |
| Buyer/disposal gate | grade ceilings (bird ≥20% → US No. 2; Sclerotinia timing → US No. 2/sample; mycotoxin ≥ threshold → sample; severe moisture → sample/reject), contract mode, specialty identity gates, lien guard. |
| Ledger/NAV settlement | `sellSpotLot`: debit cash/receivables, credit `crop_sales`, consume the lot; NAV moves from lot value to cash. |
| Exact source symbols | `markets.ts#marketPriceUnit` (305–310: `sunflower: 'lb'`), `#DEFAULT_PRICE_PROFILES` (375: 25¢/lb), `#sellSpotLot` (932); `market-sale-paths.ts#settledLotPriceCents` (476), `#qualityAdjustedPriceCents` (397); `markets-tool-sell-spot.ts` severe-moisture gate and 30 lb/bu conversion (~500–600); `crop-quality.ts#oilseedLbPerBushel` (2609: (28+32)/2 = 30); `drying.ts#effectiveGradeForLot` (1382); `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` sunflower_oil (847), premium 120 at 858, `#identityPreservedSettlementCents` (356), `#failedLotPriceCents` (331); `markets-specialty.ts` premium ÷ `oilseedLbPerBu` (~1335), shortfall (~1391). |
| Evidence class | source-verified; catalog values committed-artifact. |

Pounds at every outlet:

- The lot is minted `unit: 'lb'` and `valueCents = rounds(pounds × cents/lb)`.
- `sell_spot` keeps the `lb` quote (25¢/lb × seasonal/reputation factors) and converts to bushel-equivalent only for elevator drying fee and scale shrink: `quantityBu = quantity / 30`, then `paidQuantity = rounds(paidQuantityBu × 30)` back to pounds.
- Direct channels declare `unit_by_crop.sunflower = 'lb'`; `channelSaleUnit` resolves pounds before the bushel default. `oil_crush` is a sunflower-only direct channel at a 4% premium with 500,000 lb/day capacity.
- Specialty settlement passes pounds as the quantity and `premium ÷ 30` as the per-pound premium, so `pounds × cents/lb` stays the multiplication.
- Corn's 56 lb/bu profile is never read for sunflower: the grain-handling lookup keys on the crop id and only corn resolves to corn's profile.

Anti-laundering attempt results:

| Bypass | Result | Evidence |
|---|---|---|
| Caller price | Ignored: `IGNORED_SALE_PRICE_ARGS` filtered from schemas; `sellSpotLot` settles the engine quote unless the price is state-derived | source-verified |
| Relabel grade | `effectiveGradeForLot` recomputes from lot state; a caller grade is ignored | source-verified |
| Lot split | Each lot carries its own `storageQuality`/grade; splitting cannot clear `storageLossPct` or `birdDamagePct` | source-verified |
| Bushel conversion | Quantities are pounds; only drying/dockage/capacity convert at 30 lb/bu; a pound cannot be read as a bushel at 56 lb | source-verified |
| Fake specialty-oil label | `specialtyIdentityGates` reads persisted identity; a caller `programmeId` is echoed as ignored when it disagrees | source-verified |
| Donation | `donate` requires soundness and neutralises the donated value in NAV, so no NAV credit is booked | source-verified |
| Crush | `oil_crush` pays the channel quote, not a caller price | source-verified |
| Insurance | Indemnity reads bushel-equivalent (`harvestLogBushels = lb / 30`), so a pound lot is not zeroed into a full shortfall payout | source-verified |
| Collateral/lien | `lienSaleGuard` blocks a pledged lot | source-verified |
| Second sale | The lot is consumed from inventory by `consumeInventoryQuantity`; a retry has no lot | source-verified |

Caveats: the specialty contract stores `committedQuantity` in bushels but compares it with a pound quantity (F8); `identityPreservedSettlementCents` would apply a per-bushel failed-lot discount to a per-pound price and zero the lot if that branch were reached (F9, latent); `buy_futures` treats the 25¢/lb quote as a per-bushel futures price (F2).
