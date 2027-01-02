# Verification — `home_place_40`

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree. Source-first audit; runtime behaviour was **not** re-probed (no explicit operator authorization for a fixed-seed public-dispatcher probe).

## Evidence classes

- **source-verified** — read directly from current `src/` (or computed from current published constants).
- **committed-artifact** — not used to establish current status.
- **runtime-probed** — none in this pass.
- **historical** — prior reports read only after the source-derived findings; none used as current proof.

## Planned (not executed) probe

- Seed: `home-place-audit-01` (string seed supported by `uniform`); ruleset: `standard`; opening scenario: canonical `standard`; horizon: 365 days / 1,460 ticks, with an optional second-season check to day 730.
- Would exercise: `get_field_status`, `get_land_auctions`, `install_tile`, `create_lease`/`bid_on_land_auction` (after release), `buy_land` (cash and financed), day-185 notice paths, day 250 rent auction, `sell_land`, and terminal `assertStateInvariants`.

## Source reads performed

Docs: `lat.md/land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus root `README.md` and `CHANGELOG.md`. No `plans/` or `deferred/` files were used to establish status.

## Anchor and caller checks

| Symbol | File | Exported | Live caller(s) found |
|---|---|---|---|
| `parseParcelCatalog` | `catalog/parcels.ts` | yes | `loadParcelCatalog`, catalog loader |
| `LandParcelState` | `engine/state/land-state.ts` | yes | scenario, leases, scoring, invariants |
| `parseParcelCatalog` reads `home_place_40` | `catalog/data/parcels.json` | n/a | yes |
| `parcelClosingCostsCents` / `parcelCostBasisCents` / `parcelCapitalGainCents` / `parcelSaleQuoteCents` / `parcelSaleNetCashCents` | `engine/parcel-transfers.ts` | yes | `tools/registry/leases.ts` (`buy_land`/`sell_land`), `land-auctions.ts` |
| `createLeaseAgreement` | `engine/lease-engine.ts` | yes | scenario, create_lease, settle_negotiated_lease, rent auction |
| `LEASE_NOTICE_DAY`, `LEASE_INSTALLMENT_DAYS` | `lease-shared.ts` / `lease-engine.ts` | yes | renewal, rent posting, get_lease_status |
| `leaseRentDueToday`, `splitLeaseRent`, `flexLeaseRentCents`, `leaseStructureSettlement` | `lease-engine.ts` | yes | `obligations-night.ts`, `settleDueCropShare`, `leaseSettlementForAgreement` |
| `renewLeasesOnNoticeDay` | `engine/lease-engine.ts` | yes | `finance/lending-night.ts:178` |
| `expireRentRenegotiations` / `expireRentRenegotiationsForState` | `engine/lease-engine.ts` | yes | `financial-lifecycle.ts:354`, `obligations-night.ts:401` |
| `leaseNoticeRequiredDay` / `missedNoticeRecurrenceDay` | `lease-shared.ts` | yes | `lease-engine.ts`, `leases.ts`, public engine re-exports |
| `request_rent_renegotiation` / `decide_rent_renegotiation` | `tools/registry/land-auctions.ts` | registry | public tools; pending + 14-day expiry verified |
| `leaseAuctionReserveCentsPerAcre` / `neighbourAuctionBids` / `settleLeaseAuction` | `engine/lease-engine.ts` | yes | `get_land_auctions`, `bid_on_land_auction`, observation `auctions.land` |
| `createSoil`, `SOIL_NITROGEN_BASELINES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `phQualityFactor`, `nutrientSufficiency`, `applyLime`, `nutrientMassBalance` | `engine/soil.ts` | yes | agronomy, crop-nutrients, nutrient-demand, lime work order, tests |
| `isTrafficable` / `soilTrafficabilityReason` | `engine/soil.ts` | yes | planting/order gates, hire-contractor, observation, machinery |
| `updateSoilWithFlux` | `engine/soil.ts` | yes | `agronomy-field-weather.ts:313` |
| `waterStress` (soil.ts) | `engine/soil.ts` | yes | observation, automation, agronomy, spatial nutrients |
| `erosionLossKgHaPerYear` / `phosphorusPotassiumRunoffKgHa` | `engine/soil.ts` | yes | agronomy, observe-views |
| `withFieldHistory` / `rotationAcceptance` / `rotationDiversityIndex` / `plantingRotationQuality` | `engine/field-history.ts` | yes | crop completion, work-order planting, crop zones |
| `withPlantingHistoryQuality` | `engine/field-history.ts` | yes | **no caller** (Low finding HP-13) |
| `assertFieldZones`, `buildFieldZonesFromSamples`, `buildFieldZonesFromPlan`, `rollupZoneScalars`, `fieldZonesYieldFactor` | `engine/field-zones.ts` | yes | scenario, zones contract, describeFieldZones |
| `zoneCropValues` | `engine/realism/zone-nav.ts` | yes | `scoring.ts:1586` |
| `zoneBriefingAlerts` | `engine/realism/zone-observation.ts` | yes | `observe-views.ts:7597` |
| `installTile`, `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `applyTileBlowout`, `repairTileBlowout` | `engine/tile-drainage.ts` | yes | install_tile, agronomy, repair_tile, automation, spatial nutrients |
| `drainageNightEffects` | `engine/tile-drainage.ts` | yes | `automation.ts:363` |
| `computeNav` / `computeDetailedNav` / `SOIL_QUALITY_CENTS_PER_ACRE` | `engine/scoring.ts` | yes | scoring/NAV views, state/nav |
| `assertStateInvariants` | `engine/state/invariants.ts` | yes | facade/endPhase, snapshot read |
| `parcelSupportsIrrigation` | `engine/water-rights.ts` | yes | ensureFieldWater, water-operations, observe-alerts |
| `waterSetbackGate` / `boundedFieldSetback` | `engine/community.ts` / `engine/water-rights.ts` | yes | irrigation gates / water services |

## Tool-surface checks

- `buy_land`, `sell_land`, `create_lease`, `get_lease_status`, `give_lease_notice`, `terminate_lease` are registered in `leasesToolEntries`; `get_land_auctions`, `bid_on_land_auction`, `request_rent_renegotiation`, `decide_rent_renegotiation` in `landAuctionsToolEntries`; `get_field_status` in `observabilityToolEntries`; `install_tile` in `field-work`; `get_drainage_status`/`repair_tile` in `infrastructure`.
- No duplicate registrations for any of these names were found; `providerVisibleTools` filters admitted `TOOL_REGISTRY` entries and aliases.
- Required-argument alternatives exist for `buy_land` (hand-written), `create_lease`, `bid_on_land_auction`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `give_lease_notice`, `terminate_lease`; `sell_land` has none (HP-09).
- Caller-forged economics are refused or echoed: `buy_land` ignores `annualRentCentsPerAcre`; `sell_land` ignores `salePriceCents`/`costBasisCents`; `bid_on_land_auction` echoes `priceCents`/`purchasePriceCents`/`salePriceCents` in `ignoredArgs` and rejects rents outside the published band.
- Advisory-helper callers still exist as documented: `drainageAssessmentCents`/`practicePremiumCentsPerAcre`/`seedProductionContractCents` are quoted in `get_field_status` (`landRightsAdvisory`, no ledger posting); `cropShareSettlementCents` backs `settle_crop_share`; `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` are quoted in `terminate_lease` (`settlementAdvisory`, no cash).

## Source-derived arithmetic (not a runtime claim)

- Closing costs: `round(price × 0.02)`.
- Home-place buyout (current source): `min catalog sale price 180,000 × 40 = 7,200,000`; closing `144,000`; total `7,344,000c`. LTV floor: `min down = 7,344,000 − round(7,344,000 × 0.80) = 1,468,800c`.
- Year-0 buyout→sale round trip: quote `7,344,000`, closing `146,880`, net `7,197,120`, capital loss `146,880`.
- Rent listing: catalog `22,500 × 40 = 900,000c/yr`; opening persisted rent `108,000c/yr` (factor 0.12); home-place rent auction reserve/rent `28,000c/ac` = `1,120,000c/yr`.
- Drainage install: `40 × 95,000 = 3,800,000c`; blowout repair `8% = 304,000c`.

## Not verified

- No fixed-seed public-dispatcher run, no live model provider, no `bun test`, and no full check chain were executed.
- Runtime success of any tool path, terminal-state invariants across a 365/730-day run, and economic viability remain **not runtime-probed**.

## Post-implementation verification (2027-01-01)

All commands were run from `/workspace/farmer-bench`. Scope was kept to the
narrowest relevant check for the touched files.

### Regression tests added

- `tests/unit/entity-readiness/land-home-place-40.test.ts` (new; HP-01, HP-02,
  HP-03, HP-04, HP-05, HP-06, HP-07/HP-17, HP-09, HP-10).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/land-home-place-40.test.ts` | PASS — 11 tests, 48 expect calls (1 prior failure fixed: timely-notice test clock advanced to day 185) |
| `bun test tests/unit/land-fixes-tenure.test.ts tests/unit/catalog/parcels.test.ts` | PASS — 10 tests |
| `bun test tests/unit/land-fixes-auctions-observation.test.ts tests/unit/land-auction-fixes.test.ts` | 21 pass / 2 fail; both failures are the pre-existing shared-tree gridRef-invariant fixture issue (`field F-901/F-902 gridRef is invalid`), unrelated to this work; all auction tests pass |
| `bun test tests/unit/agent-sales-readiness-v2-structure-land-sale-farmer.test.ts` | 7 pass / 1 fail; the failure is the pre-existing opening-structures ledger assertion from a parallel worker's change, unrelated to this work; buyout/finance/sale tests pass |
| `bunx biome check <touched files>` | clean for the touched regions; only pre-existing `observability.ts` format line and pre-existing unused-import warnings outside the touched region |
| `bun run types` | KILLED at 240 s (environment-limited, full-repo type graph) |

### Fixed-seed runtime probes (public dispatcher)

- Seed `home-place-audit-01`; ruleset/default opening (`realism_v1` canonical
  standard); probes through `createSession`/`invokeTool`:
  - opening `buy_land(parcelId: home_place_40)` → `OK`, price 8,800,000,
    closing 176,000, total 8,976,000, `quoteSource:
    catalog_parcel_buyout_quote`;
  - `renewLeasesOnNoticeDay` at day 185 → `LEASE_RENEWAL` notice, pending rent
    113,400, `noticeYearIndex: 1`;
  - `terminate_lease` → parcel/field released; day-250
    `auction_home_place_rent` bid → `OK` (lease created, parcel/field restored);
  - day-182 observation publishes `lease:home_place_40:notice` with
    `enablingTool: give_lease_notice`; clears after filing;
  - `get_lease_status` publishes 2,700¢/ac effective rent, 22,500¢/ac catalog
    rate, `rentDiscountFactor: 0.12`.
- 1-day fixed-seed run through the public dispatcher (`end_phase`, 4 ticks):
  PASS — clock `{yearIndex: 0, day: 2, phase: 'morning', ticks: 4}`,
  `navCents: 22060614`, `stateHash: 21ef082e9f6dc766e100e7f674140d9bcd7686c4c2c79f5e2ec42078be9e7fb1`.
- 30-day fixed-seed `end_phase wake_in_days=30` probe: KILLED at 120 s
  (timeout exit 124). 365-day probe: KILLED at 240 s (timeout exit 124).
  HP-18 is therefore **Blocked (environment-limited)**; exact commands:
  `timeout 120 bun /tmp/probe-30.ts` and `timeout 240 bun /tmp/probe-365.ts`.

### Artifacts deliberately not regenerated

- `tests/golden/canary-hashes.ts` (`NOOP_GOLDEN_CATALOG_HASH`) is stale after
  adding `buyout_price_cents_per_acre` to `catalog/data/parcels.json`; no
  `golden:update`, `reference:year` or `api:manifest` regeneration was run.
  The opening-state golden hash is independently shifted by parallel workers'
  uncommitted scenario/finance changes.

### Additional shared-tree noise observed (unrelated to HP-01..HP-18)

- `bun test tests/unit/engine/scenario.test.ts` — 4 failures from parallel
  workers' uncommitted scenario changes (opening structures capitalisation:
  `owner_equity` 16,808,000 vs legacy 10,308,000; small NAV delta from the same
  shared tree).
- `bun test tests/unit/land-fixes-zones-advisories.test.ts` — 1 failure
  (`run.state.fields[0].zones` now present in the opening), also from a
  parallel worker's zone change.
- `bun run farmbench catalog check` — PASS (`catalogHash
  8fa90931cbe956c910b99c507c67d9b067aab8a707119de6d2d0a6507111f373`).
