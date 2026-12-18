# Findings and fixes — `river_bottom_80`

Re-derived from current `src/` on 2026-12-18. Severity: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Finding counts

- Critical: **0**
- High: **1** (RB-01)
- Medium: **1** (LAND-D)
- Low: **1** (L-04, caveat needing runtime confirmation)

No money-mint, harness-crash or duplicate-registration defect was found in the river-bottom path.

---

## RB-01 — High [source-verified] — acquisition fields lose the persisted `flood_risk` feature

- **Where:** `src/farmbench/tools/registry/leases.ts#buy_land` (new field literal at lines ~984–994) and `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (lines 45–69, called at 487–493). Neither copies `parcel.features` onto the new `FieldState`, nor stamps `distanceToWaterM`; the persisted `LandParcelState` record also omits features. Opening fields get them at `engine/scenario.ts:714` (`parcelFeatures: [...lease.features]`), so the loss is specific to acquired parcels.
- **Why material:** `river_bottom_80` is defined by `flood_risk` (`catalog/data/parcels.json`, `features: ["flood_risk"]`). After `buy_land` or an auction win the engine truth for the field has no feature key. Engine-only readers that key on `field.parcelFeatures` — `engine/water-operations.ts#servicePivot` (irrigation-system gate, line 680) and `engine/observe-alerts.ts#fieldDecisionProjection` (water advisory, line 3789) — therefore cannot see the feature. **Mitigation found in current source:** provider-facing readers fall back to the catalog (`tools/registry/observability.ts#get_field_status` line 540, `tools/registry/water.ts#set_field_setbacks` line 611, `#get_land_auctions` uses catalog features at lines 235–245), so the agent-visible `floodRisk: true` badge and the 8 m `flood_risk` setback default are preserved. The defect is therefore a **persisted-state ↔ observation divergence / hidden state**, not a fully dead capability — but it is materially misleading because the state the agent reads back from `FieldState` disagrees with the status readout. (Historical lead: prior LAND-A/RB-01.)
- **Fix (exact):** in `fieldForParcel`, add `features: readonly string[]` to the input type, pass `parcel.features` at the call site (`land-auctions.ts:487–493`), and return `parcelFeatures: [...input.features]` plus `distanceToWaterM: fieldSetbackDistancesFromFeatures(input.features).distanceToWaterM` (or call `withFieldSetbacks`). In `leases.ts#buy_land`, add the same two keys to the new-field literal at lines 984–994 and, in the buyout branch, merge them onto the reused field. Optionally add `features` to `LandParcelState` so the parcel record itself carries its catalog truth.
- **Positive regression:** after `buy_land`/`bid_on_land_auction` for `river_bottom_80`, `state.fields.find(f => f.parcelId === 'river_bottom_80').parcelFeatures` contains `flood_risk` and `distanceToWaterM === 8` (matching `water-rights.ts#fieldSetbackDistancesFromFeatures`).
- **Negative regression:** acquiring `hill_quarter_160` (features `[]`) yields `parcelFeatures: []` / catalog default 60 m setback; no feature from another parcel leaks.

---

## LAND-D — Medium [source-verified] — `assertLand` does not guard parcel↔field parity

- **Where:** `src/farmbench/engine/state/invariants.ts#assertLand` (lines 1659–1673). It checks only "owned parcel has `marketValueCents`" and "leased parcel has no mortgage balance". It never asserts that a field exists for a parcel, that acres/soilClass agree, or that `field.parcelFeatures` matches the parcel's declared features.
- **Why material:** the nightly invariant gate (`engine/state/invariants.ts#assertStateInvariants`, called from `facade.ts#endPhase` and snapshot reads) therefore cannot catch RB-01 corruption; a flood-risk parcel can carry a featureless field across every tick and year boundary undetected. This is a hidden-state / partial-mechanic gap, not a current money loss.
- **Fix (exact):** extend `assertLand` (or add a pure `assertParcelFieldParity(state, catalog?)` helper called from the hub) to require, for every parcel, a field with matching `parcelId`, equal `acres` (within `ZONE_ACRES_TOLERANCE`-style epsilon), equal `soilClass`, and — when catalog context is available — `parcelFeatures` superset/equality; leave absent catalog seams neutral so standard opens stay valid.
- **Positive regression:** a state where a `flood_risk` parcel's field lacks `flood_risk` fails `assertStateInvariants` at the phase boundary.
- **Negative regression:** a valid owned/leased parcel with its correctly featured field passes; a leased parcel with zero mortgage passes (existing rules preserved).

---

## L-04 — Low [source-verified caveat; runtime not re-probed] — zone history is mirrored only on the zoned harvest path

- **Where:** `engine/field-history.ts#withFieldZoneHistories` is called only by `engine/field-zones.ts#createFieldZones` (line 502) and `engine/crop-zone-commit.ts#mirrorHarvestZoneHistories` (line 251, invoked at line 1120). The whole-field completion `engine/crop-completion.ts#applyHarvestCompletion` writes `fieldHistory` via `withFieldHistoryOncePerCropYear` (line 1616) but does not mirror `zoneHistories`.
- **Why:** a direct whole-field completion on a zoned field can leave `zoneHistories` stale by one season, so a subsequent zoned rotation check reads the older series. The tool layer fans out whole-field verbs on heterogeneous fields into zone operations (`lat.md/tool-domains.md`, `engine/zone-fanout.ts`), so in the normal agent path the practical lag is bounded. Recorded as a low-priority caveat, not a confirmed production defect; no runtime probe was run.
- **Fix (exact):** call `withFieldZoneHistories` from `applyHarvestCompletion` when `field.zones` is present, using the same `zoneHistoryContributions` the zoned path builds, or route whole-field harvest of zoned fields exclusively through `applyZoneDECommit`.
- **Positive regression:** after a zoned field's final harvest, `field.zoneHistories[z].at(-1).yearIndex` equals the harvest year for every zone.
- **Negative regression:** a standard field without `zones` keeps `zoneHistories` absent and its hash unchanged.

---

## Verified NOT findings (resolved since prior audit)

- **LAND-A/L-01 (prior):** auction pricing constants `SOIL_RENT_MULTIPLIER`, `AUCTION_CAP_RATE`, `COMMODITY_CYCLE_MIN/MAX` are no longer private — published via `lease-engine.ts#LEASE_AUCTION_PRICING` (lines 732–749). The reserve is reproducible by reads. RB-01 (feature loss) is a separate, still-open defect reported above.
- **LAND-B (prior, out of scope for this parcel):** `startingLeaseBuyoutPricePerAcreCents` still uses the catalog minimum price (`leases.ts:202–213`), but it applies only to `starting_lease: true` parcels. `river_bottom_80` has `purchase_price_cents_per_acre: 520000` and `starting_lease: false`, so this quote path never runs for this entity.
- **LAND-C (prior):** `get_land_auctions` and `bid_on_land_auction` now compute the same `engineReserveCentsPerAcre` from catalog price + soil class + cycle and disclose `reserveCentsPerAcre`, `engineQuoteCentsPerAcre`, `windowCode` and `daysUntilClose`; the bid refusal names the exact gate. No below-reserve rent can be forged.
- **LAND-E / L-05 (advisory-only helpers):** `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` are read only by `get_field_status` (`observability.ts:620–628`); `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` are read only by `get_lease_status` (`leases.ts:2085–2099`). Source matches the docs' "advisory quote callers only" claim — no doc/source drift, no finding.
- **Lease notice/renewal/renegotiation (prompt source-current note):** `expireRentRenegotiationsForState` is live via `obligations-night.ts#leaseRentNight` (`finance-system.ts:168`); `renewLeasesOnNoticeDay` and `settleDueCropShare` run in `lending-night.ts#settlementSweepsNight` (lines 130–131); `request_rent_renegotiation` stores `pending` with the 14-day `RENT_RENEGOTIATION_EXPIRY_DAYS` deadline and `renegotiateLeaseRent` is called by `land-auctions.ts:727`. `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` are live in `lease-engine.ts` (lines 1587, 1630, 1661). None is dead or advisory-only.
- **Capital gain / down-payment fixes:** `revaluedLandQuoteCents` bounds revaluation to book value + 3%/yr over ≤10 yr; `parcelCapitalGainCents` floors at 0; `parcelMinimumDownPaymentCents` enforces the 80% LTV floor (`leases.ts:851–861`). All live.
- **Zoned stands reach NAV:** `scoring.ts#cropAssetValues` calls `realism/zone-nav.ts#zoneCropValues` (line 1469).
- **Setback authority:** `water-rights.ts#MAX_FIELD_SETBACK_M = 1000`, `#fieldSetbackDistancesFromFeatures`, `#withFieldSetbacks`, `community.ts#WATER_SETBACK_NEIGHBOUR_ID` are present and live (`tools/registry/water.ts:612, 682`).

## Economic verdict

**Not verifiable.** No authorized fixed-seed dispatcher probe was run; catalog provenance for `river_bottom_80` is `estimate`/`low`. Source arithmetic confirms the purchase price (520,000¢/acre × 80 ac = 41,600,000¢; 2% closing = 832,000¢; financed 20% down = 8,486,400¢) and the rent-auction window (days 250–265) fall inside the 365-day horizon, but source-only arithmetic cannot prove profitability or dispatcher success. The scripted reference path is not evidence of this parcel's profitability.
