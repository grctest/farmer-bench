# Stage 11 — Zonal settlement and NAV

## Verdict

**Partially functional.** Per-zone harvest settlement, the zone crop reader and the no-double-count
fallback are live. The soil-quality NAV bucket reads only the field mean, so zoned ground's soil
improvements do not reach NAV, and `fieldZonesYieldFactor`/`rollupZoneScalars` are readouts, not
settlement inputs.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Per-zone crop NAV | `realism/zone-nav.ts#zoneCropValues` | source-verified | sums each live zone stand (`growingCropValueCents` / `perennialStandValueCents`), scaled by `gridQuality.qDayByZone` |
| Called by scoring | `scoring.ts#cropAssetValues` (`:1586`) | source-verified | returns null for fields with no zone stands → field stand fallback (no double count) |
| Detailed NAV | `scoring.ts#computeDetailedNav` | source-verified | attaches `zoneGrowingLines` from `zone-observability.ts#zoneGrowingLines` |
| Zonal harvest settlement | `crop-zone-commit.ts#settleZonedHarvest` | source-verified | one `CommodityLot` per zone; moisture/grade/pest/contract helpers shared with whole-field |
| Zone yield potential | `crop-zones.ts#plantZone` (`:526`) | source-verified | scales the stand's `yieldPotentialPerAcre` by `yieldPotentialPct/100`; no second weighting in zone NAV |
| Scalar roll-up | `field-zones.ts#rollupZoneScalars` | source-verified | called by `describeFieldZones` (readout) |
| Yield factor | `field-zones.ts#fieldZonesYieldFactor` | source-verified | called by `describeFieldZones` (readout); not a settlement multiplier |
| Soil-quality NAV | `scoring.ts#environmentalQualityBreakdown` | source-verified | reads `field.soil` only; ignores `field.zoneSoils` |
| Standard fallback | `realism/zone-nav.ts#zoneCropValues` | source-verified | returns `null` when `field.zones` absent or no live zone stands |

## End-to-end trace

- **Public tools / actions / schemas** — `harvest_field` (zoned) creates the per-zone order;
  `get_nav_breakdown` reads the resulting NAV.
- **Registration and availability predicate** — harvest is in `field-work.ts`, interactive phase;
  `get_nav_breakdown` is read-only, phase `*`; `get_management_zones` publishes `yieldFactor`.
- **Handler** — the harvest handler fans out via `planHarvestFanout`; `settleZonedHarvest` mints a
  lot per zone id; `zoneCropValues` values each zone stand independently.
- **Engine mutation** — harvest completion writes zone history and the lot; zone stand returns to
  fallow or regrows as a perennial.
- **Scheduler / Night caller** — harvest completion runs in the scheduler commit path.
- **Persisted state and invariants** — lots in `inventory`, `field.zones[].cropStand`,
  `field.zoneHistories`; `assertHistoryAndGradedLots` validates histories and graded lots.
- **Observation / alert** — `get_nav_breakdown` returns holding and forced bases and the
  `zoneLines`; `get_management_zones` publishes `yieldFactor` and `scalars`.
- **Ledger / NAV settlement** — `computeNav` → `cropAssetValues` → `zoneCropValues`; zone stands
  replace (not add to) the field stand, preventing double count. The soil-quality bucket is
  computed from `field.soil` only.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | pass for crop NAV and lots; partial for soil-quality NAV |
| Observable | pass (`zoneLines`, `yieldFactor`, `scalars`) |
| Settled / durable | pass (lots and zone stands persist; one lot per zone-year) |
| Repeatable / economical | not re-probed |

## Findings

- **F-01** (High) — `environmentalQualityBreakdown` does not read `zoneSoils`; a zone-level soil
  improvement never moves the NAV soil-quality bucket.
- **F-11** (Low) — `fieldZonesYieldFactor` and `rollupZoneScalars` are readouts only; the prompt's
  wording ("roll per-zone yield … into the field lot") is satisfied by `plantZone`'s per-zone
  yield-potential scaling, not by these helpers.

