# Stage 2 — Bunch revenue by grade

## Scope

Verify `settledLotPriceCents`, `GRADE_DISCOUNTS` and the shared settlement
authority compute each cut's revenue from persisted grade and bunch count, that
the ladder is monotone (`florist_a > florist_b > florist_c > cull`), that every
flower outlet pays the same source truth, that no caller price exists, and that
oilseed 25c/lb or bushel conversion cannot leak into a bunch sale.

## Verdict

**Fully functional** for bunch revenue and grade pricing (`source-verified`).
One outlet-level defect (annual demand cap bypass at `sell_direct`) is recorded
under stage 6 as **FBE-08**.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Single haircut table, monotone ladder | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`: `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.22`, `cull: 0.65`; re-exported as `market-sale-paths.ts#GRADE_DISCOUNTS` | source-verified |
| Price resolver reads persisted grade | `market-sale-paths.ts#settledLotPriceCents` → `qualityAdjustedPriceCents(marketPrice, grade)`; grade resolves through `cropQualityRefusal`/refusal matrix; book value only caps (cost basis) | source-verified |
| Stored quality travels with floral lot | `lotQualityPricingInputs` passes `storageQuality`; `persistedFlowerSaleGrade` is the reader; caller `grade` is never read | source-verified |
| `settle_florist_demand` outlet | `flower-enterprise.ts#settleFloristDemand` prices each taken lot with `settledLotPriceCents` using `effectiveSaleGrade` (`cull` when `flowerLotHoldingFailed`), `marketPriceForLot` and persisted lot value | source-verified |
| `sell_direct` outlet | `market-channels.ts` `sell_direct`: `directSaleEffectiveGrade`, `channelAcceptsGrade`, `directSalePriceCents` (18% florist premium scaled by standing) → `settledLotPriceCents`; caller `price`/`grade` echoed in `ignoredArgs` | source-verified |
| `sell_spot` rejects ornamentals | `markets-tool-sell-spot.ts` calls `bushelOnlyCropBlock(crop)` before any quote/ledger write; `market-sale-paths.ts#bushelOnlyCropBlock` returns `NON_BUSHEL_LOT` for `FLOWER_CROP_IDS` | source-verified |
| `sell_product` rejects raw flower lots | `markets.ts` keys `cropSaleRedirectFor`; raw crop lot returns `VALIDATION_ERROR` with redirect (`['sell_spot','sell_direct']`), not a price | source-verified |
| Finished flower goods keep grade | `sellFinishedGoodLot` applies `persistedFlowerSaleGrade` haircut to the provisional register price; caller price echoed as ignored | source-verified |
| No oilseed 25c/lb leak | `isFlowerCropId('sunflower') === false`; `oil_crush` channel `crop_ids: ['sunflower']`; `flowerLotMassPathRefusal` and `bushelOnlyLotBlock` refuse bunch lots on mass paths | source-verified |
| `buildSettlementTicket` is grain-only | `elevator.ts#buildSettlementTicket` remains the elevator/scale-ticket authority; ornamental crops never reach it (`sell_spot`/`settle_elevator`/`haul_load` bushel-only gates) | source-verified |

## Complete trace

- **Public tool / action:** `settle_florist_demand` (order 136.6, domain
  `markets`, phase `M/A/E`), `sell_direct` (order 78, domain `markets`, phase
  `M/A/E`), `sell_spot` (phase `E`, rejects flowers), `sell_product` (phase
  `M/A/E`, redirects raw flowers).
- **Schema / registration / availability:** `settle_florist_demand` generated
  schema carries `cropId`/`crop_id`, `quantity`/`qty`; handler also reads
  `headroomBunches`, `demandCapBunches`, `capacityBunches`, `priceCents`,
  `price`, `grade` only to echo them in `ignoredArgs`. `sell_direct` accepts
  `channel`, `crop`, `quantity`, `lotId`; no caller price key. Both are admitted
  for every state in their phases (`availableToolsForState` has no predicate for
  them).
- **Handler:** `settleFloristDemand` filters `isFlowerLot` + `FLOWER_SALE_UNIT` +
  cooling + saleable grade, takes `min(requestedBunches, onHandBunches)`; prices
  each lot via `settledLotPriceCents`; posts one cash/crop_sales ledger entry;
  records the settlement once-key. `sell_direct` resolves a lot, enforces cooling,
  grade, lien, moisture gate, channel capacity, then settles through
  `settleLotPriceCents`/`sellSpotLot`.
- **Engine mutation:** inventory quantity decreased/taken lot removed; leftover
  bunch lot rewritten to `grade: 'cull'`; `ledger` and `finance.cashCents`
  updated; `extendedSystems.flowerDemand.settlements` appended (settle path);
  `marketSalePaths.directSales` / `counterpartyStanding` updated (direct path).
- **Scheduler / Night:** `advanceFlowerEnterpriseNight` reads the settlement
  seam to emit one `FLOWER_SETTLEMENT` notice per settlement key; `advanceFlowerQuality`
  runs in the Night crop-quality pass to decay grade/vase life before settlement.
- **Persisted state / invariants:** `flowerDemand.settlements` validated in
  `state/invariants-extra.ts` (unique key, known crop, dated, non-negative
  counts); ledger balance enforced by `assertStateInvariants`; lot quality
  validated by storage invariants.
- **Observation / alert:** `flowerEnterpriseObservation` publishes
  `gradeLadder` with each grade's haircut, `cullSharePct`, `bunchesOnHand`, and
  `culledBunches`; `advanceFlowerEnterpriseNight` emits expiry/deadline alerts.
- **Ledger / NAV:** one `postLedgerEntry` per florist settlement (cash debit,
  `crop_sales` credit); lot removal lowers inventory NAV; revenue counted by
  `flowerEnterpriseBudget` from `crop_sales` credits.
- **Exact source symbols:** `market-sale-paths.ts#settledLotPriceCents`,
  `#lotQualityPricingInputs`, `#GRADE_DISCOUNTS`, `#bushelOnlyCropBlock`,
  `#bushelOnlyLotBlock`; `grade-discounts.ts#GRADE_DISCOUNTS`;
  `flower-enterprise.ts#settleFloristDemand`; `direct-channels.ts#channelSaleUnit`,
  `#directSalePriceCents`; `market-channels.ts` `sell_direct`;
  `markets-tool-sell-spot.ts` `sell_spot`; `markets.ts#sellFinishedGoodLot`.

## Notes

- Flower crops are deliberately absent from `CONTRACT_DISCOUNTED_CROPS`, so
  `contractSaleMode('cut_flowers', …)` returns `'contract'` and no unsigned-buyer
  refusal applies; the demand cap is a separate annual gate (stage 6).
- `buildSettlementTicket` is the bushel settlement receipt and is not the flower
  revenue authority; the shared flower price authority is `settledLotPriceCents`,
  used by both live flower outlets.
