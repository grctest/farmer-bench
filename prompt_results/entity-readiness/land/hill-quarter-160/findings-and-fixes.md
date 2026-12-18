# Findings and fixes — `hill_quarter_160`

Re-derived from current source at `4c62961e3`; the prior report (`04d291f4c`) is a historical lead only. Every finding below is **source-verified**. No runtime probe was authorized, so no finding claims runtime success.

## Ranking summary

| ID | Severity | Title |
|---|---|---|
| HQ-01 | Medium | `buy_land` creates the hill-quarter field without `stoneLoad`/`parcelFeatures`, splitting stone NAV and dockage by acquisition path |
| HQ-02 | Medium | `assertLand` does not assert parcel↔field existence, acreage or soil-class parity |
| HQ-03 | Medium | `get_land_auctions` publishes C soil class but not the C-derived slope/erosion exposure before acquisition |
| HQ-04 | Low | Two field-history helpers have no production caller (helper drift) |
| HQ-05 | Low | Starting-lease buyout price uses the catalog-wide minimum (not material to this parcel) |

No Critical or High finding was established: the core buy/lease/soil/zone/drainage/auction/sale loops are live, state-derived and settle once; no money-mint or harness-crash path was found in source for this entity.

---

## HQ-01 — Medium [source-verified] — acquisition-path stone/feature divergence

- **Where.** `src/farmbench/tools/registry/leases.ts#buy_land` field literal at lines 983–995 creates `{id, parcelId, acres, widthM, lengthM, soilClass, trafficable, gddAccrued, soil: createSoil(soilTextureForClass(parcel.soil_class))}` and omits `stoneLoad`, `parcelFeatures` and `drainage`. `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel:44-69` seeds `stoneLoad: initialStoneLoadForTexture(texture, uniform(parcelId,'land',0,\`stone-load:${fieldId}\`,0))` for the same catalog row. `scoring.ts#environmentalQualityBreakdown:610` reads `bounded(field.stoneLoad,0,3,0)`; `observability.ts:640,2636` publishes `field.stoneLoad ?? 0`.
- **Why.** A purchased `hill_quarter_160` (clay_loam, seeded stone risk 0.35 → 0–2 stones when won at auction) books stone factor `1 − (0/3)×0.15 = 1`, while an auction-won quarter books `0.95` or `0.90` for 1–2 stones. Over 160 ac at 8,000¢/ac that is a 0–24,000¢ NAV gap and removes the stone dockage on root crops, created purely by which public tool the agent used. `parcelFeatures` would be dropped for any featured parcel; this parcel has `features: []`, so that half of the defect is latent here.
- **Fix.** In `leases.ts#buy_land`, build the new field with the same authority as `fieldForParcel`: add `parcelFeatures: [...parcel.features]` (omit when empty), `stoneLoad: initialStoneLoadForTexture(soilTextureForClass(parcel.soil_class), uniform(parcel.id, 'land', 0, \`stone-load:${fieldId}\`, 0))`, and an explicit `drainage` record `{acres, tileInstalled:false, tile:null, wetSpotFraction:0, waterwayFraction:0}` (or call a shared `fieldForParcel` exported from `land-auctions.ts` / a neutral engine helper so both paths use one builder). Import `initialStoneLoadForTexture` and `uniform` in `leases.ts`.
- **Positive regression.** Buy `hill_quarter_160` and win `auction_hill_quarter_rent` from equivalent seeded state: both fields carry the same clay_loam soil and a stone load derived from the same seeded function; `get_field_status.stoneLoad` and the soil-quality NAV sub-bucket match for equal field ids/draws.
- **Negative regression.** No catalog feature or stone load from a *different* parcel id can appear on the new field; a guaranteed draw of 0 stays 0 and a guaranteed draw near 1 yields a non-zero stone load; a bought field never gains a stone penalty that its seeded draw does not justify.

---

## HQ-02 — Medium [source-verified] — parcel↔field invariant gap

- **Where.** `src/farmbench/engine/state/invariants.ts#assertLand:1660-1673` checks only `tenure==='owned' ⇒ marketValueCents !== undefined` and `tenure==='leased' ⇒ mortgageBalanceCents<=0`. There is no check that a field exists for each parcel, that `field.acres === parcel.acres`, or that `field.soilClass === parcel.soilClass`.
- **Why.** A `hill_quarter_160` field with drifted acres or a non-C soil class survives every tick and year boundary, silently mispricing the soil-quality NAV bucket (`scoring.ts:580-626` uses `field.acres`, `field.soil`) and yielding/erosion (`slopePctForField` reads `field.soilClass`). The design doc `land-water.md` claims land seams are validated structurally before NAV; they are not for the parcel↔field seam.
- **Fix.** Extend `assertLand(state)` to iterate `state.land.parcels`, find the field whose `parcelId` equals each parcel's id, require exactly one match for any parcel that has a field, require `Math.abs(field.acres - parcel.acres) <= ZONE_ACRES_TOLERANCE` (`field-zones.ts#ZONE_ACRES_TOLERANCE`) and `field.soilClass === parcel.soilClass`; permit a missing field only for parcels explicitly marked as still pending (introduce an explicit marker rather than an implicit absence). Keep buyout and auction paths passing.
- **Positive regression.** A normal `buy_land`/auction-rent acquisition of `hill_quarter_160` (matching 160 ac, class C) passes `assertStateInvariants` on the write and on the next Night.
- **Negative regression.** A hand-edited field with `acres: 159.5` or `soilClass: 'A'` for `hill_quarter_160` throws a `TypeError` naming the parcel and field id before NAV is computed.

---

## HQ-03 — Medium [source-verified] — pre-acquisition erosion/slope exposure not published

- **Where.** `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions:229-271` publishes `soilClass`, `reserveCentsPerAcre`, neighbour bids and window, but no `slopePct` or erosion exposure; `hill_quarter_160` has `features: []` (`catalog/data/parcels.json:34`), so no `floodRisk`/`programEligible` flag appears. `src/farmbench/engine/soil.ts#slopePctForField:1373-1381` is the authoritative C→6% slope helper and is used only by `agronomy-field-weather.ts`, `infrastructure.ts` and `observability.ts#get_erosion_status`, all of which require an owned field.
- **Why.** The prompt asks that the auction read disclose the parcel's low C soil class **and erosion exposure**; the agent must decide whether to buy/lease a *hill* quarter before it owns a field. Today the only pre-acquisition signal is the string `'C'`, from which slope and erosion must be inferred rather than read. This is material agent friction in the decision the entity audit is about.
- **Fix.** In `land-auctions.ts#get_land_auctions`, import `slopePctForField` from `engine/soil.ts` and add to each lot row `slopePct: slopePctForField({ soilClass: parcel.soil_class })` plus an advisory `erosionExposure` string/level derived from that slope (e.g. `hillslope` for C with `≥5%`), with `advisory: true` and `enablingTool: 'get_erosion_status'` so the agent knows the post-acquisition authoritative read. Keep it read-only and stable under `standard`.
- **Positive regression.** The `auction_hill_quarter_rent` row shows `soilClass:'C'`, `slopePct: 6` and an erosion note before any bid; an A+ lot shows a low slope.
- **Negative regression.** Adding the field does not change `reserveCentsPerAcre`, neighbour bids or any ledger/NAV value; a parcel with no soil class emits no slope key (bit-identical to today).

---

## HQ-04 — Low [source-verified] — unwired field-history helpers (helper drift)

- **Where.** `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality:663` and `#withFieldAndZoneHistoryOncePerCropYear:444` have no production callers (repository-wide grep outside `field-history.ts` is empty). The live writers are `withFieldHistoryOncePerCropYear` (`crop-completion.ts:1616`, `crop-operations.ts:1500`), `withFieldHistory` (`crop-completion-harvest.ts:391`) and `withFieldAndZoneHistory`/`withFieldZoneHistories`.
- **Why.** `lat.md/land-water.md#Crop history and rotation` presents a unified bounded history store; two of its advertised helpers are inert, which can mislead an audit or a future caller into using a non-authoritative writer. No current loop for `hill_quarter_160` is broken.
- **Fix.** Either wire the helpers into `crop-operations.ts`/`crop-completion.ts` at the same call sites as `withFieldHistoryOncePerCropYear` (so field+zone history is written atomically), or mark them `@deprecated advisory` in `field-history.ts` and remove them from the tool-catalog map. Do not leave an unlabelled public helper implying a live settlement path.
- **Positive regression.** A planting/harvest on a zoned hill quarter writes exactly one field row and one row per zone for the crop-year, and a duplicate call is a no-op.
- **Negative regression.** An empty or already-written crop-year produces no new history row; standard (zone-less) fields keep byte-identical history to today.

---

## HQ-05 — Low [source-verified, scope-limited] — starting-lease buyout uses catalog-wide minimum

- **Where.** `src/farmbench/tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents:202-213` returns `Math.min` of every non-null `purchase_price_cents_per_acre` in the catalog; it is called from `buy_land` only when `parcel.starting_lease === true` (`leases.ts:813-830,1026-1035`).
- **Why.** The buyout quote for the starting lease (`home_place_40`) is driven by the cheapest unrelated listing (`crp_ready_strip_35`, 180,000¢/ac) rather than a term on that lease. **This is not material to `hill_quarter_160`**: it is not a starting lease and has its own 340,000¢/ac published price, so `buy_land` never calls this helper for it. Recorded for completeness because the prior parcel-family audit instantiated it here.
- **Fix.** Publish an explicit `buyout_price_cents_per_acre` term on `home_place_40` (or on the lease record) and read it in `startingLeaseBuyoutPricePerAcreCents`; keep a catalog-minimum fallback only with an explicit `quoteSource` label. No change to `hill_quarter_160` behavior.
- **Positive regression.** The starting-lease buyout quote equals the published buyout term and `quoteSource` names it.
- **Negative regression.** Changing `crp_ready_strip_35`'s sale price does not move the starting-lease buyout quote.

---

## Resolved since prior audit

These prior/historical items were re-checked against current source and are **not** re-reported as open:

| Prior ID / note | Current status | Source evidence |
|---|---|---|
| LAND-C — published rent vs bid gate | **Resolved.** For `auction_hill_quarter_rent`, `get_land_auctions` publishes `reserveCentsPerAcre = engineReservePerAcre` because `purchase_price_cents_per_acre` is non-null, and `bid_on_land_auction` gates on the same value; `engineReserveCentsPerAcre` is also exported separately. | `land-auctions.ts:195-197,369-380,188-201` |
| LAND-E — advisory-only land quotes | **Resolved by labeling.** `land-rightsAdvisory` now carries `advisory:true`, `advisoryOnly:true`, `settlementAuthority:'none'`, `noLedgerPosting:true` and a note; `drainageAssessmentCents`/`practicePremiumCentsPerAcre`/`seedProductionContractCents` have only that read caller. `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` have only quote callers at `leases.ts:2085,2099`, matching the doc. | `observability.ts:616-633`; `leases.ts:2085,2099` |
| LAND-A — acquisition drops parcel features | Structurally still true in `leases.ts#buy_land` and `land-auctions.ts#fieldForParcel`, but **not material to this parcel** (`features: []`). The material part (stone load) is HQ-01. | `parcels.json:34`; `leases.ts:983-995`; `land-auctions.ts:44-69` |
| LAND-B — buyout from another parcel's minimum | Still true but out of scope for `hill_quarter_160`; retained as HQ-05 with a scope note. | `leases.ts:202-213` |
| Prompt note ("formerly dead helpers now live") | Confirmed: `expireRentRenegotiationsForState` via `finance/obligations-night.ts:401`; `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` via `lease-engine.ts:1587,1661`; `cropShareSettlementCents` via the crop-share settlement flow; `renewLeasesOnNoticeDay`/`settleDueCropShare` via `finance/lending-night.ts:130-131`; `zonedRotationPenaltyFactor` via `agronomy.ts:2042`. | as cited |
| Prompt note ("capital gain bounded; financed LTV floor") | Confirmed: `parcelCapitalGainCents` floors at 0 (`parcel-transfers.ts:101`); `parcelMinimumDownPaymentCents` overrides a low caller down payment (`leases.ts:851-881`). | as cited |
| Prompt note ("soil class/parcel features in reads; zoned stands reach NAV") | Confirmed: `observability.ts:600` and `land-auctions.ts:234` publish `soilClass`; zoned stands reach NAV via `zoneCropValues`/`computeDetailedNav` (`engine-support.md:75`). | as cited |
| Prompt caveats L-02/L-03/L-05/L-07 | L-02 advisory quotes are now labeled (above); L-03 parcel profit remains **Not verifiable** (no authorized run); L-05 is HQ-04 (two unwired helpers) — not the lease/renegotiation helpers, which are live; L-07 catalog provenance is `estimate/low` (committed-artifact, recorded in Stage 1). | `parcels.json` provenance; `verification.md` |
