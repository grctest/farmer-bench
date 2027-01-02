# Findings and fixes — `home_place_40`

Re-derived from current source on 2026-12-29. Evidence class for every item is `source-verified`; runtime behaviour was not re-probed (no fixed-seed dispatcher probe was authorized).

## Severity summary

| ID | Severity | Stage | Finding |
|---|---|---|---|
| HP-01 | High | 2 | Starting-lease buyout priced from the cheapest unrelated parcel |
| HP-02 | High | 3 | Starting lease has no `parcelId`; day-185 notice/renewal and missed-notice uplift are skipped |
| HP-03 | High | 3, 9, 12 | Lease termination leaves the parcel held, blocking re-lease and the home-place rent auction |
| HP-04 | High | 1, 8 | Newly acquired fields omit `parcelFeatures`, losing the home-yard well/water package |
| HP-05 | Medium | 10 | Lease-notice deadline is absent from observation, alerts and the obligations wall |
| HP-06 | Medium | 1, 3, 12 | Opening lease rent is scaled by 0.12 (2,700¢/ac) instead of the catalog 22,500¢/ac |
| HP-07 | Medium | 1, 10 | `shed`/`hopper` features are display-only; no per-parcel yard/hopper loop |
| HP-08 | Medium | 2, 12 | `parcel.mortgageBalanceCents` is never reconciled with the term loan |
| HP-09 | Low | 11 | `sell_land` lacks a required-argument boundary alternative |
| HP-10 | Low | 9 | Rent auction publishes raw catalog rent, not the band-clamped bid gate |
| HP-11 | Low | 4 | Soil-quality NAV is field-soil quality, not a yard-feature adjustment |
| HP-12 | Low | 5 | Crusting is not a trafficability reason (only frozen/saturated/trafficable) |
| HP-13 | Low | 6 | `withPlantingHistoryQuality` is an unused alternate history writer |
| HP-14 | Low | 7 | Default opening always carries zones, so "absent zone keys" applies only to legacy states |
| HP-15 | Low | 8 | `drainageNightEffects.drainedMm` is advisory; agronomy applies the soil-water drainage |
| HP-16 | Low | 8 | Night upkeep cancels the same-night tile-condition decay |
| HP-17 | Low | 10 | Feature observation has no enabling tool for yard/hopper work |
| HP-18 | Medium | 12 | No fixed-seed 365-day or second-season runtime evidence was produced |

## Details and proposed regressions

### HP-01 (High)
- **Where:** `src/farmbench/tools/registry/leases.ts#startingLeaseBuyoutPricePerAcreCents` (lines 203-218), called by `buy_land`.
- **Problem:** returns `Math.min(...all catalog purchase prices)` (180,000¢/ac from `crp_ready_strip_35`, C soil) instead of a `home_place_40` valuation. `quoteSource: 'catalog_minimum_published_price'` (line 1199).
- **Fix:** add a parcel-local buyout basis in `parcels.json`/`ParcelSchema` or derive from the calibrated farmland value band and the parcel's soil class/features; write to `LandParcelState.marketValueCents` from the same quote.
- **Positive regression:** a B-class 40-ac buyout quote uses the B-class/home-place basis and is unchanged if another parcel is removed or reordered.
- **Negative regression:** a catalog with no home-place-local quote must not price from another parcel's minimum; it must return a clear `NOT_FOR_SALE`.

### HP-02 (High)
- **Where:** `src/farmbench/engine/scenario.ts:543-552` (`createLeaseAgreement` omits `parcelId`), `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (line 1652 skip).
- **Problem:** day 185 does nothing for the opening lease; no `LEASE_RENEWAL` notice, no `noticeYearIndex` roll, no +5% missed-notice uplift, while `get_lease_status` reports `noticeMissed: true`.
- **Fix:** pass `parcelId: lease.id` when constructing `startingLease`, or relax the skip condition to allow `leaseId === parcelId`. Keep the legacy skip only for truly parcel-less legacy leases.
- **Positive regression:** advance to day 185 without notice; expect `annualRentCents` uplifted by 5%, `LEASE_RENEWAL` notice, `noticeYearIndex: 1`, and a matching parcel rent.
- **Negative regression:** a timely notice filed by day 185 still terminates the lease and posts no renewal.

### HP-03 (High)
- **Where:** `src/farmbench/tools/registry/leases.ts#terminate_lease` (2363-2454), `give_lease_notice` + `renewLeasesOnNoticeDay` termination (1699-1720), and held checks in `create_lease` (579) / `bid_on_land_auction` (373-380).
- **Problem:** after termination the parcel stays in `state.land.parcels`, so `ALREADY_HELD` blocks the day-250 `auction_home_place_rent` and `create_lease`; only buyout remains. `auction_home_place_rent` is therefore dead for the starting parcel after a notice.
- **Fix:** on lease termination/expiry release the parcel and its fields (or permit replacement); make `ALREADY_HELD` mean "active lease or owned", not "any parcel row".
- **Positive regression:** terminate the lease, advance to day 250, bid the reserve; win creates lease/parcel/field and books the first installment.
- **Negative regression:** while the lease is active, bidding must still return `ALREADY_HELD`.

### HP-04 (High)
- **Where:** `src/farmbench/tools/registry/leases.ts:585-611` (`create_lease`), `1145-1167` (`buy_land`), `src/farmbench/tools/registry/land-auctions.ts:37-54` (`fieldForParcel`) and `556-566` (win path).
- **Problem:** these field builders omit `parcelFeatures`; `scenario.ts:699-712` sets them only for the opening field. `water-operations.ts:700-704`, `observe-alerts.ts:4220-4270` and `ensureFieldWater` then see no `home_yard` and lose the home-place water package; `get_field_status` masks the issue via its catalog fallback.
- **Fix:** add `parcelFeatures: [...parcel.features]` to every constructed field in all three paths (as `scenario.ts` does).
- **Positive regression:** sell then re-lease `home_place_40`; `field.parcelFeatures` contains `home_yard` and `get_field_status` still reports the water service/right.
- **Negative regression:** a parcel with no features must not gain one.

### HP-05 (Medium)
- **Where:** `src/farmbench/engine/observe-views.ts` (buildObservationTail alerts/deadlines), `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`.
- **Problem:** no lease-notice deadline or `noticeMissed` alert; only `get_lease_status` publishes it. An agent relying on observation misses day 185.
- **Fix:** project a lease-notice deadline alert (and renegotiation hint when missed) from the same `leaseNoticeRequiredDay`/`leaseNoticeStatus` authority; include it in the near-term filter.
- **Positive regression:** on day 182 with no notice, `observation.deadlines` includes the day-185 deadline and `enablingTool: 'give_lease_notice'`; after filing, the deadline disappears.
- **Negative regression:** a terminated lease emits no notice alert.

### HP-06 (Medium)
- **Where:** `src/farmbench/engine/scenario.ts#STARTING_LEASE_ANNUAL_RENT_FACTOR` (81-96), applied at 543-548; catalog `parcels.json` says 22,500¢/ac.
- **Problem:** opening rent is 108,000c/yr (2,700¢/ac) while `create_lease` and the catalog use 22,500¢/ac and `get_land_auctions` advertises 28,000¢/ac.
- **Fix:** remove the 0.12 scaling or persist/expose it as an explicit opening lease discount term with a stable per-acre readout.
- **Positive regression:** opening lease annual rent equals `22,500 × 40` unless an explicit discount is recorded and displayed.
- **Negative regression:** a saved opening lease must not silently change rent across the year boundary.

### HP-07 (Medium)
- **Where:** `src/farmbench/catalog/parcels.ts` feature schema (`shed`, `hopper`), `scenario.ts` `STRUCTURES` (111-161).
- **Problem:** `home_yard` drives water/setbacks, but `shed` and `hopper` have no readers and the opening shed/hopper structures are farm-global, not parcel-bound. There is no per-parcel yard/hopper improvement loop.
- **Fix:** derive parcel-scoped storage/yard assets from the features, or explicitly mark them as descriptive labels in catalog docs/observation; add a per-parcel upgrade path if the persona requires it.
- **Positive regression:** a freshly leased `hopper` parcel links to the hopper storage asset and exposes its improvement/repair tool.
- **Negative regression:** a parcel without features must not inherit the home-place structures.

### HP-08 (Medium)
- **Where:** `src/farmbench/tools/registry/leases.ts:1109` (only writer of `parcel.mortgageBalanceCents`), `src/farmbench/engine/scoring.ts:1673-1680`, `src/farmbench/engine/finance.ts#serviceDueTermLoans`.
- **Problem:** the parcel mortgage balance never follows the 3,650-day term loan through service/refinance; NAV subtracts the original parcel balance and skips the term-loan twin.
- **Fix:** one authority — derive the NAV liability for land mortgages from live `landMortgageLoans`, or sync `parcel.mortgageBalanceCents` after every loan mutation.
- **Positive regression:** after a payoff/refinance, obligations equal the live loan balance and zero after payoff.
- **Negative regression:** a leased parcel still refuses any mortgage balance.

### HP-09 (Low)
- **Where:** `src/farmbench/tools/registry/leases.ts#sell_land` (no `inputSchema`), `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`.
- **Problem:** empty `sell_land` returns domain `UNKNOWN_PARCEL` rather than boundary `VALIDATION_ERROR` with a named path.
- **Fix:** add `sell_land: [['parcelId','parcel_id']]` to `REQUIRED_TOOL_ARGS`.
- **Positive/negative:** empty call → boundary `VALIDATION_ERROR`; unknown parcel with an id → `UNKNOWN_PARCEL`.

### HP-10 (Low)
- **Where:** `src/farmbench/tools/registry/land-auctions.ts` `rentAuctionReserveCentsPerAcre` vs published `rentCentsPerAcre`.
- **Problem:** read publishes catalog rent; gate clamps to the band. They currently coincide for `home_place_40` (28,000).
- **Fix:** publish the clamped gate value or validate catalog rents against the band at load.
- **Positive/negative:** out-of-band catalog row fails at load or shows the gate value; in-band row shows the same value in both fields.

### HP-11 (Low)
- **Where:** `src/farmbench/engine/scoring.ts:596-655`.
- **Problem:** the prompt frames the soil NAV adjustment as a yard-feature adjustment; source values field soil (N/P/K, compaction, deep compaction, stone) only.
- **Fix:** documentation correction, or add an explicit yard/feature NAV component.
- **Regression:** reference soil neutral; stony/compacted soil writes down; no yard-feature coupling unless explicitly modelled.

### HP-12 (Low)
- **Where:** `src/farmbench/engine/soil.ts:466-477`.
- **Problem:** trafficability reasons are only `frozen`/`saturated`/`trafficable`; crusting is tracked separately as stand `crustLossPct`.
- **Fix:** correct the docs/audit prompt.
- **Regression:** a crusted, dry field remains trafficable and publishes `crustLossPct`.

### HP-13 (Low)
- **Where:** `src/farmbench/engine/field-history.ts:687-700`.
- **Problem:** `withPlantingHistoryQuality` has no caller; tool-layer planting applies `plantingRotationQuality` directly.
- **Fix:** route planting completion through it or delete it.
- **Regression:** one history row per crop-year with consistent `initialQuality`.

### HP-14 (Low)
- **Where:** `src/farmbench/engine/scenario.ts:728-742`, `src/farmbench/engine/run-config.ts:85-89`.
- **Problem:** the default opening carries zones; only hand-built legacy states are absent-zone bit-identical.
- **Fix:** documentation correction.
- **Regression:** a no-zone state yields the pre-zone NAV/observation hash.

### HP-15 (Low)
- **Where:** `src/farmbench/engine/automation.ts:334-455` vs `src/farmbench/engine/agronomy-field-weather.ts:295-320`.
- **Problem:** Night computes `drainedMm` but does not persist it; agronomy is the sole writer.
- **Fix:** document the agronomy writer or persist the Night result once.
- **Regression:** a saturated tiled field loses the same daily drainage regardless of credited seam; double-write must not occur.

### HP-16 (Low)
- **Where:** `src/farmbench/engine/automation.ts:385-400` and `tile-drainage.ts` `decayTileCondition`.
- **Problem:** day-1 upkeep adds `TILE_CONDITION_DECAY_PER_YEAR` back, cancelling wear for every maintained field.
- **Fix:** remove the add-back or make wear net of paid maintenance explicit.
- **Regression:** no maintenance → condition declines; maintenance paid → condition holds.

### HP-17 (Low)
- **Where:** `src/farmbench/tools/registry/observability.ts:633-647`.
- **Problem:** features are descriptive; no feature-scoped `enablingTool` for yard/hopper.
- **Fix:** add a feature-driven improvement/repair hint.
- **Regression:** a `hopper` parcel exposes a hopper tool; a plain parcel does not.

### HP-18 (Medium)
- **Where:** verification process (no code change).
- **Problem:** no fixed-seed 365-day dispatcher run or second-season transition was executed, so runtime success and profitability are unproven.
- **Fix:** run an authorized fixed-seed public-dispatcher probe (record seed/ruleset/opening/horizon) and check terminal state invariants.
- **Regression:** the probe must fail if any HP-01..HP-08 guard regresses.

## Implementation status (post-fix, 2027-01-01)

All code-level findings below were re-checked against the current source and are
either implemented with a regression test or verified as already enforced by the
current engine. Golden hash artifacts were not regenerated (see HP-01/HP-18).

| ID | Severity | Status | Files/symbols | Evidence |
|---|---|---|---|---|
| HP-01 | High | Implemented and verified | `catalog/parcels.ts` (`buyout_price_cents_per_acre`); `catalog/data/parcels.json` (`home_place_40` = 220,000¢/ac); `engine/parcel-transfers.ts#startingLeaseBuyoutPricePerAcreCents`; `tools/registry/leases.ts#buy_land`; `engine/observe-views.ts#buyoutRoutes` | `tests/unit/entity-readiness/land-home-place-40.test.ts` HP-01 tests (parcel-local quote = 8,800,000 price / 8,976,000 total; missing local quote → `NOT_FOR_SALE`) |
| HP-02 | High | Implemented and verified (already enforced in current tree) | `engine/lease-engine.ts#renewLeasesOnNoticeDay`, `#applyPendingLeaseRenewals` (resolve `parcelId ?? leaseId`; no parcel-less skip) | HP-02 tests: day-185 missed notice gives 113,400 pending rent + `LEASE_RENEWAL` notice + `noticeYearIndex 1`; timely notice sets `renewalRefusedYearIndex 0` and no renewal |
| HP-03 | High | Implemented and verified (already enforced in current tree) | `tools/registry/leases.ts#terminate_lease`; `tools/registry/land-auctions.ts#bid_on_land_auction` | HP-03 test: active lease → `ALREADY_HELD`; terminate → parcel released; day-250 rent auction wins, creates parcel, field and lease |
| HP-04 | High | Implemented and verified (already enforced in current tree) | `tools/registry/leases.ts` (`create_lease`, `buy_land`, `settle_negotiated_lease`); `tools/registry/land-auctions.ts#fieldForParcel`; `engine/scenario.ts` opening field | HP-04 test: sell then re-lease `home_place_40`; field carries `home_yard` + `hopper` |
| HP-05 | Medium | Implemented and verified (already enforced in current tree) | `engine/observe-alerts.ts#namedDeadlines` (`lease:<id>:notice`/`lease:<id>:renewal`), `engine/observe-views.ts` deadlines | HP-05 test: day 182 deadline `lease:home_place_40:notice` with `enablingTool: give_lease_notice`; clears after filing |
| HP-06 | Medium | Implemented and verified (already enforced in current tree) | `tools/registry/leases.ts#get_lease_status` (`annualRentCentsPerAcre`, `catalogAnnualRentCentsPerAcre`, `rentDiscountFactor`); `engine/scenario.ts#STARTING_LEASE_ANNUAL_RENT_FACTOR` (published 0.12) | HP-06 test: 108,000 annual = 2,700/ac, catalog 22,500/ac, discount factor 0.12 |
| HP-07 | Medium | Implemented and verified | `tools/registry/observability.ts` get_field_status `parcelFeatureDetails` (home_yard/shed/hopper → structure id + tool) | HP-07/HP-17 test: hopper → `repair_structure` / `grain_bin_hopper`; shed → `repair_structure` / `machine_shed`; plain parcel exposes no details |
| HP-08 | Medium | Implemented and verified (already enforced in current tree) | `engine/lender.ts#syncLandMortgageBalances`; called from `engine/finance.ts`, `engine/scoring.ts` | Source-verified; existing regression `tests/unit/entity-readiness/land-dads-place-240.test.ts` DP-01 |
| HP-09 | Low | Implemented and verified (already enforced in current tree) | `tools/registry.ts#REQUIRED_TOOL_ARGS` (`sell_land: [['parcelId','parcel_id']]`) | HP-09 test: empty → `VALIDATION_ERROR`; unknown id → `UNKNOWN_PARCEL` |
| HP-10 | Low | Implemented and verified | `tools/registry/land-auctions.ts` get_land_auctions rent lot now publishes the gate reserve as `rentCentsPerAcre` | HP-10 test: every rent lot's `rentCentsPerAcre === reserveCentsPerAcre` |
| HP-11 | Low | Closed by documentation check | `lat.md/scoring.md` already describes soil-quality NAV as field soil N/P/K + compaction + stone, not yard features | No source change required; no false claim in lat.md |
| HP-12 | Low | Closed by documentation check | trafficability reasons remain `frozen`/`saturated`/`trafficable`; crusting is stand `crustLossPct`; lat.md makes no opposite claim | No source change required |
| HP-13 | Low | Closed by documentation check | `lat.md/land-water.md` documents `withPlantingHistoryQuality` as advisory/production-uncalled and `plantingRotationQuality` as the live establishment factor | No source change required |
| HP-14 | Low | Closed by documentation check | `lat.md/land-water.md` / `engine/scenario.ts` state zones are unconditional; no false claim in docs | No source change required |
| HP-15 | Low | Closed by documentation check | Agronomy is the sole writer of drained water (`agronomy-field-weather.ts`); `drainageNightEffects` `drainedMm` is advisory; docs describe the agronomy writer | No source change required |
| HP-16 | Low | Implemented and verified (already enforced in current tree) | `engine/automation.ts#advanceDrainageNight` no longer adds `TILE_CONDITION_DECAY_PER_YEAR` back; day-1 maintenance charge does not cancel wear | Source-verified; `lat.md/land-water.md` documents the persisted decay |
| HP-17 | Low | Implemented and verified (same change as HP-07) | `tools/registry/observability.ts` feature-driven enabling tool + structure id per parcel feature | HP-07/HP-17 test |
| HP-18 | Medium | Blocked (environment-limited) | verification process | 30-day `end_phase wake_in_days=30` fixed-seed probe killed at 120 s; 365-day probe killed at 240 s; 1-day (4-tick) fixed-seed probe passed with invariants (`seed home-place-audit-01`, clock 0/2/morning, navCents 22,060,614) |

### Intentional behavior change (HP-01)

- The opening `home_place_40` buyout quote is now a parcel-local catalog basis
  (`buyout_price_cents_per_acre: 220000`) instead of another parcel's minimum
  (180,000): price 8,800,000, closing 176,000, total 8,976,000. `quoteSource`
  changes from `catalog_minimum_published_price` to
  `catalog_parcel_buyout_quote`. A catalog with no local buyout basis returns
  `NOT_FOR_SALE` rather than falling back to another parcel's minimum.
- The catalog JSON edited (`parcels.json`) changes the catalog content hash; the
  committed `tests/golden/canary-hashes.ts` `NOOP_GOLDEN_CATALOG_HASH` is now
  stale and was not regenerated (golden regeneration was out of scope). The
  opening state also carries pre-existing shared-tree changes from parallel
  workers, so golden comparability is already shifted; no reference-year
  artifact was regenerated.

### Environment-limited beware / shared-tree noise

- `bun run types` did not finish within 240 s and was killed (shared-tree
  noise + full-repo type graph); scoped `bunx biome check` on touched files is
  clean apart from one pre-existing `observability.ts` format line and
  pre-existing unused-import warnings outside the touched region.
- `tests/unit/land-fixes-auctions-observation.test.ts` currently fails its two
  synthetic-field tests with `INVARIANT_VIOLATION: field F-901/F-902 gridRef is
  invalid` caused by another worker's strict gridRef invariant (the test copies
  F-001's `gridRef` onto a new field id) — unrelated to this report's changes.
- `tests/unit/agent-sales-readiness-v2-structure-land-sale-farmer.test.ts`
  fails one structures-ledger assertion due to another worker's opening
  structures capitalisation change; unrelated to this report's changes.
