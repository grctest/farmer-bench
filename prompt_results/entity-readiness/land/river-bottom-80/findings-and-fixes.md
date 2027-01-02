# Findings and fixes

Re-derived on 2026-12-29 from current `src/` for `prompts/plan-prompt/land-02-river-bottom-80.md`. Evidence class: `source-verified` only. No runtime probe.

Ranking: Critical / High / Medium / Low.

## RB-01 — Acquired river-bottom field loses `flood_risk` features and water setback state (Medium)

- **Evidence (source-verified)**: both acquisition paths create the parcel's field without copying the catalog parcel's `features` or the derived `distanceToWaterM`:
  - `buy_land` builds the new field object inline in `src/farmbench/tools/registry/leases.ts` (no `parcelFeatures`, no setback distances).
  - `fieldForParcel` in `src/farmbench/tools/registry/land-auctions.ts` (used by a won rent/renewal or sale auction) likewise omits `parcelFeatures` and setbacks.
  - By contrast the scenario builder does persist them (`src/farmbench/engine/scenario.ts` `parcelSetbackDistances` → `withFieldSetbacks`), and `fieldSetbackDistancesFromFeatures` maps `flood_risk` to `distanceToWaterM: 8` (`src/farmbench/engine/water-rights.ts`).
- **Impact**: after purchasing or winning `river_bottom_80`, `field.parcelFeatures` is `undefined` and `field.distanceToWaterM` is `undefined`. `get_field_status` still shows `floodRisk` because it falls back to the catalog parcel (`observability.ts`), but state-level consumers that read `field.parcelFeatures` or the setback distances lose the flood-risk read: `fieldDecisionProjection`'s `waterService` probes `checkIrrigationFeasibility` with no features (`observe-alerts.ts`), and `fieldWaterSetbackCheck` returns no breach and emits `setback_unknown` (`field-work-irrigation-gates.ts`). An agent that purchases the parcel does not get the same flood-risk enforcement as the opening parcels.
- **Fix**: in both `leases.ts` (`buy_land`) and `land-auctions.ts` (`fieldForParcel`), spread `parcelFeatures: [...parcel.features]` and apply `withFieldSetbacks(field, fieldSetbackDistancesFromFeatures(parcel.features))` before persisting.
- **Positive regression**: purchase `river_bottom_80`; then `get_field_status` returns `parcelFeatures: ['flood_risk']` and a state read of `field.distanceToWaterM === 8`; an irrigation order above 20 mm near the stream trips the flood-risk setback breach.
- **Negative regression**: purchase `hill_quarter_160` (no features); it must not set `distanceToWaterM: 8` and must keep `distanceToWaterM: 60` default behavior with no flood flag.

## L-01 — Auction pricing constants are module-private (Low)

- **Evidence (source-verified)**: `COMMODITY_CYCLE_MIN`, `COMMODITY_CYCLE_MAX`, `AUCTION_CAP_RATE` and `SOIL_RENT_MULTIPLIER` are non-exported local constants in `src/farmbench/engine/lease-engine.ts`; only the aggregate `LEASE_AUCTION_PRICING` is exported. The values agree with the prompt (0.6/1.4, 0.032, A 1.07). This is a local API drift, not an economic bug.
- **Fix**: either export the individual constants or document that `LEASE_AUCTION_PRICING` is the only supported accessor.
- **Positive regression**: a test reads the published object and reproduces `leaseAuctionReserveCentsPerAcre` exactly.
- **Negative regression**: a caller that imports a removed private constant fails at build time rather than silently drifting.

## L-03 — Per-parcel profit is not evidenced (Medium, audit gap)

- **Evidence (source-verified)**: there is no per-parcel P&L breakdown; `computeDetailedNav` reports zone/lot/head slices of NAV, not per-parcel realized profit across purchase, rent, inputs, and sale. The prompt's stage 12 reconciliation can only be reasoned from source.
- **Fix**: add a parcel-level cost/proceeds accumulator (or emit a per-parcel reconciliation row) in the `buy_land`/`sell_land` ledger memo plus the existing `land` ledger account.
- **Positive regression**: buy then sell `river_bottom_80` and the reconciliation shows purchase + closing = basis, sale proceeds net of closing, and gain/loss matching `parcelCapitalGainSignedCents`.
- **Negative regression**: a rented parcel (no purchase) must not acquire a purchase basis row.

## L-04 — Zone-history mirror lags the field history (Low)

- **Evidence (source-verified)**: `zoneHistories` are written from zone `priorCropHistory` in `src/farmbench/engine/field-zones.ts#withFieldZoneHistories`, which runs after the zone commit (`crop-zone-commit.ts`), while `withFieldHistoryOncePerCropYear` writes the field-level record at completion. A read taken before the mirror catches up can show a stale zone series.
- **Fix**: update `zoneHistories` in the same completion write as `withFieldHistoryOncePerCropYear` (pass the zone record through `withFieldZoneHistories`).
- **Positive regression**: after harvesting a zone-planted stand, `get_field_status` zone history immediately contains the current year.
- **Negative regression**: a failed harvest must leave prior zone history unchanged.

## L-05 — Advisory-only land-rights helpers stay advisory (not a defect; verified)

- **Evidence (source-verified)**: `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` are consumed only by the `get_field_status` `landRightsAdvisory` block (`observability.ts`) and post no ledger entries. `cropShareSettlementCents` is consumed by the live `settle_crop_share` scheduler path (`leases.ts`). This matches the documentation, so no fix is required; recorded to close the prompt's proof obligation.

## L-06 — Invariant coverage does not assert persisted parcel features or setbacks (Low)

- **Evidence (source-verified)**: `assertStateInvariants` has land (`assertLand`), lease rent, drainage, realism-contract zone checks, and history checks, but no check that an acquired parcel field carries the catalog parcel's `flood_risk` feature or that setback distances stay within `MAX_FIELD_SETBACK_M`. RB-01 would have been caught by such a check.
- **Fix**: add a land-parcel invariant asserting that a field whose catalog parcel has features carries the same `parcelFeatures` set, and that any setback distance is within `0..MAX_FIELD_SETBACK_M`.
- **Positive regression**: tampering with a field's `parcelFeatures` fails `assertStateInvariants`.
- **Negative regression**: a parcel with no catalog features leaves `parcelFeatures` undefined and passes.

## L-07 — Catalog rent reserve and the engine rent gate advertise different numbers (Low)

- **Evidence (source-verified)**: `src/farmbench/catalog/data/land-auctions/auctions.json` gives `auction_river_bottom_rent` `reserve_price_cents: 28000` and `rent_cents_per_acre: 28000`, while the engine gate for a rent lot with a purchase price is `leaseAuctionReserveCentsPerAcre` = round(520000 × 0.032 × 1.07) = 17,805¢/acre (`land-auctions.ts#rentAuctionReserveCentsPerAcre`). `get_land_auctions` returns both `reservePriceCents: 28000` and `reserveCentsPerAcre: 17805`; `bid_on_land_auction` gates on 17,805. The read and the bid agree with each other, but a lot row carrying two different "reserve" numbers can mislead an agent into overpaying (bid 28,000 wins) or misreading the precondition.
- **Fix**: for rent lots, make `reservePriceCents` carry the same engine per-acre reserve (or rename the catalog field `catalog_reference_rent_cents_per_acre` and publish it as a reference, not a reserve).
- **Positive regression**: `get_land_auctions` returns `reservePriceCents === reserveCentsPerAcre` for every rent lot, and a bid just below that number is rejected as `AUCTION_BELOW_RESERVE`.
- **Negative regression**: a sale lot still reports its catalog total reserve and a sale bid below it is rejected.

## Historical caveats cross-checked (not re-reported)

- L-01, L-03, L-04, L-05, L-06 and RB-01 from the prior audit were re-checked against today's tree; RB-01 remains open in source, L-05 is verified as advisory-only matching docs, and the remainder are audit/documentation gaps as noted above. The formerly dead land-rights/crop-share/lease helpers now have live callers (`cropShareSettlementCents` → `settle_crop_share`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` → `lease-engine.ts`; `expireRentRenegotiations` → `obligations-night.ts`).

## Implementation status (2026-01-02)

All findings re-checked against the merged working tree and closed. Verification was a single
targeted test file: `tests/unit/entity-readiness/land-river-bottom-80.test.ts` (12 tests, all pass).

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| RB-01 | Medium | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (wraps the acquired field in `withFieldSetbacks(field, fieldSetbackDistancesFromFeatures(parcelFeatures))`, `parcelFeatures` copied); `buy_land`/`create_lease`/auction-rent paths already carried features+setbacks in the tree | tests: "buy_land carries parcelFeatures and the 8 m flood setback", "a won rent auction carries parcelFeatures and the flood setback", "a parcel with no catalog features keeps the default 60 m setback and no feature list" |
| L-01 | Low | Implemented and verified | `src/farmbench/engine/lease-engine.ts` exports `COMMODITY_CYCLE_MIN`, `COMMODITY_CYCLE_MAX`, `AUCTION_CAP_RATE`, `SOIL_RENT_MULTIPLIER` (aliases of `LEASE_AUCTION_PRICING`) | test: "the exported constants reproduce leaseAuctionReserveCentsPerAcre" (asserts 17,805¢/ac for A at cycle 1) |
| L-03 | Medium (audit gap) | Implemented and verified | `src/farmbench/engine/land-sale.ts`: `landAcquisitionPriceKey`, `landAcquisitionPriceCents`, `recordLandAcquisitionPrice`, `parcelProfitReconciliation`; wired in `leases.ts#buy_land` (records purchase price, returns `acquisitionReconciliation`), `leases.ts#sell_land` (returns `parcelProfitReconciliation`), `land-auctions.ts` sale-win records the purchase price | tests: "buy then sell reconciles price + closing = basis and the capital gain", "a rented parcel has no acquisition price row" |
| L-04 | Low | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (exported, mirrors the crop-year into every zone series through `withFieldZoneHistories`, keeps the authoritative field series) | tests: "the zone series and zoneless ground both record the completed crop", "an incomplete crop leaves the zone series unchanged and a repeat write is idempotent" |
| L-05 | — | Verified (no change) | none — advisory helpers stay advisory by design | source re-checked; `drainageAssessmentCents` / `seedProductionContractCents` / `practicePremiumCentsPerAcre` remain read-only advisories |
| L-06 | Low | Implemented and verified | `src/farmbench/engine/state/invariants.ts#assertLand` — every catalog feature must be present on the field, and any persisted setback must lie in `0..MAX_FIELD_SETBACK_M` | tests: "tampering with a field feature fails the invariant", "an out-of-range setback distance fails the invariant", "a parcel without catalog features passes" |
| L-07 | Low | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` overrides `reservePriceCents` for rent lots to the same per-acre gate value as `reserveCentsPerAcre` (already present in the merged tree; tested) | test: "reservePriceCents equals reserveCentsPerAcre and a below-reserve bid is rejected" (asserts `AUCTION_BELOW_RESERVE` at reserve-1 and a sale lot's catalog total reserve) |

### Intentional behavior changes

- An auction-acquired parcel's field now carries `parcelFeatures` and the catalog-implied setbacks
  (`flood_risk` → `distanceToWaterM: 8`); this is the documented RB-01 contract, matching the
  opening field.
- A whole-field harvest now mirrors the crop-year into each zone's `zoneHistories` series, so the
  per-zone rotation store no longer lags one season behind the field store.
- `buy_land` and a won sale auction now persist the purchase price under
  `programsState.funds['land_acquisition_price:<parcelId>']`; a rented parcel never gets that row.
- `assertStateInvariants` is stricter: a field missing a catalog feature (not just
  `program_eligible`) or carrying an out-of-range setback now fails.

### Golden / reference artifact note

`tests/golden/noop-run.test.ts` fails its *catalog* hash assertion
(expected `f213f8c1…`, received `5888acee…`) because the shared working tree's catalog data was
changed by other parallel workers; this report touched no catalog data. No golden or reference
artifact was regenerated. If the load-bearing catalog hash is intended to change, the golden
artifacts need regeneration (`bun run golden:update`, out of scope here). The state-level changes in
this report (persisted funds key, zone-history mirror) can also shift state hashes for any run that
buys a parcel or harvests a zoned field whole.
