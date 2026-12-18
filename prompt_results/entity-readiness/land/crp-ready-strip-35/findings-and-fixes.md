# Findings and fixes — `crp_ready_strip_35`

Re-derived from current `src/` and non-test `lat.md/` docs; persona seed `1`, standard ruleset/opening, 365-day horizon. Evidence classes: **source-verified** unless noted. No runtime probe.

Severity key: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Finding counts

- Critical: **0** · High: **0** · Medium: **3** (CRP-01, LAND-A/L-02, LAND-D/L-06) · Low: **2** (L-04, RES-FATE-01).

No money-mint, harness-crash or duplicate-registration defect was found in this parcel's paths.

---

## CRP-01 — Medium [source-verified] — CRP enrollment effects are response-only; no CRP NAV bucket; planting is gated only reactively

- **Where:** `src/farmbench/engine/programs.ts#crpEnrollmentEffects` (`:755–785`) is called **only** by `src/farmbench/tools/registry/leases.ts#enroll_crp` (`:2249`) to fill `data.enrollmentEffects`. Its outputs — `plantableAcres`, `cropInsuranceAcres`, `rentObligationAcres`, `landlordStandingDelta` — are never written to `FarmState`. `enroll_crp` does persist the `crp:<parcelId>` application and (for a lease) a `conservationRestriction: {code:'CRP_COVER',...}`; `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (`:349–472`) independently recomputes the annual rental, withholding, 25,000c fine / lease clawback and unenrollment from state. `src/farmbench/engine/scoring.ts#computeNav` has **no CRP bucket** (`FORCED_LIQUIDATION_HAIRCUTS`, `:1054–1080`, lists none).
- **Why material:** the tool advertises "blocks cash-crop planting while enrolled", but no plant-time gate consumes the enrollment; the only consequence is the Night breach check (`crpCoverCashCropBreached`, `transfers-night.ts:338–346`), so an agent can book a cash crop on the strip, see no rejection, and only discover the withheld rent at the October sweep. The quoted `enrollmentEffects` also cannot be reconciled to any persisted acreage term, and enrolled acres add no distinct NAV line (they only add the rental cash when paid).
- **Exact fix:** make `crpEnrollmentEffects` the single authority: (a) have `enroll_crp` persist the returned plantable/insurance/rent acres (or a `conservationUse` seam on the field/parcel) and have the planting tool + `computeNav` read that seam; (b) have `crpRentalNight` consume the same helper instead of re-deriving `crpAnnualPaymentCents` and breach logic; (c) either add a bounded CRP-contract NAV bucket with a live producer in `scoring.ts#NAV_BUCKET_PRODUCERS` or replace `enrollmentEffects` with an explicitly `advisoryOnly: true` readout plus a `plantableAcres` disclosure on `get_field_status`. Also pass the real gate object into the response call at `leases.ts:2249` (it currently omits it, so `gateCode` is always `'OK'` even when acreage-report/signup gates failed).
- **Positive regression:** after `enroll_crp` on the owned strip, a whole-field cash-crop `plant` is refused (or visibly flagged) before Night, and the response `enrollmentEffects` equals the state-derived values that `crpRentalNight` posts.
- **Negative regression:** a planted `cover_mix` on the enrolled strip receives the annual rental exactly once under `crp_paid:<year>`; a planted corn stand withholds it, posts the 25,000c fine (or lease clawback) once and removes the `crp:` application.

---

## LAND-A / L-02 — Medium [source-verified; historically High] — acquired strip loses `program_eligible` in persisted field state

- **Where:** `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (`:45–69`) and `src/farmbench/tools/registry/leases.ts#buy_land` new-field literal (`:980–995`) both omit `parcelFeatures`; `LandParcelState` (`engine/state/land-state.ts:17–25`) has no features field either. Opening fields receive them at `engine/scenario.ts:714` (`parcelFeatures: [...lease.features]`).
- **Why material (and why Medium here):** after `buy_land` or an auction win the field owns no `program_eligible` key. Engine readers keyed on `field.parcelFeatures` (e.g. `engine/observe-alerts.ts#fieldDecisionProjection:3789`, `engine/water-operations.ts:680`) cannot see it. **Mitigation found:** for this entity the flag is re-derived from the catalog at `get_field_status` (`observability.ts:540,612–614`), `get_land_auctions` (`land-auctions.ts:235–245`) and at CRP eligibility (`leases.ts#enroll_crp:2140–2145`, `programs.ts#crpCatalogParcelEligible:300–304`), so the agent-visible badge and the CRP loop still work. It is therefore a persisted-state ↔ observation divergence / hidden state, not a dead capability — unlike `flood_risk` / `irrigation_pivot` parcels, `program_eligible` has no live engine gate on the field seam.
- **Exact fix:** add `features: readonly string[]` to `fieldForParcel`'s input, pass `parcel.features` from the call site (`land-auctions.ts:487–493`), and return `parcelFeatures: [...input.features]`; add the same key to the `buy_land` field literal (and merge it onto the reused field in the `isBuyout` branch). Optionally add `features` to `LandParcelState` so the parcel record carries its own catalog truth.
- **Positive regression:** after acquiring `crp_ready_strip_35`, `state.fields.find(f => f.parcelId === 'crp_ready_strip_35').parcelFeatures` contains `program_eligible`, matching the catalog and `get_field_status`.
- **Negative regression:** acquiring a featureless parcel (`hill_quarter_160`) yields `parcelFeatures: []`; no feature from another parcel leaks.

---

## LAND-D / L-06 — Medium [source-verified] — `assertLand` does not guard parcel↔field parity

- **Where:** `src/farmbench/engine/state/invariants.ts#assertLand` (`:1660–1673`) checks only "owned parcel has `marketValueCents`" and "leased parcel has no mortgage balance". It never asserts that a field exists for a parcel, that acres/soil class agree, or that `field.parcelFeatures` matches the parcel's catalog features.
- **Why material:** the nightly invariant gate (`assertStateInvariants` via `facade.ts#endPhase`) cannot catch LAND-A corruption; a `program_eligible` parcel can carry a featureless field across every tick and year boundary undetected. Hidden-state / partial-mechanic gap, not a current money loss.
- **Exact fix:** extend `assertLand` (or add a pure `assertParcelFieldParity(state, catalog?)` helper called from the hub) to require, for every parcel, a field with the same `parcelId`, equal acres (within `ZONE_ACRES_TOLERANCE`-style epsilon), equal `soilClass`, and — when catalog context is available — a `parcelFeatures` superset/equality; leave the catalog seam absent as neutral so standard opens stay valid.
- **Positive regression:** a state where the `crp_ready_strip_35` field lacks `program_eligible` fails `assertStateInvariants` at the phase boundary.
- **Negative regression:** a valid owned/leased parcel with a correctly featured field passes; a leased parcel with zero mortgage still passes (existing rules preserved).

---

## L-04 — Low [source-verified caveat; runtime not re-probed] — zone history mirrored only on the zoned harvest path

- **Where:** `engine/field-history.ts#withFieldZoneHistories` has live callers only at `engine/field-zones.ts#createFieldZones:502` and `engine/crop-zone-commit.ts#mirrorHarvestZoneHistories:251`. The whole-field completion `engine/crop-completion.ts#applyHarvestCompletion` writes `fieldHistory` via `withFieldHistoryOncePerCropYear` (`:1616`) but does not mirror `zoneHistories`.
- **Why:** a direct whole-field completion on a zoned field can leave `zoneHistories` stale by one season, so the next zoned rotation check (`plantingRotationQuality` → `zonedRotationPenaltyFactor`) may read the older series. In the normal agent path whole-field verbs fan out per zone (`zone-fanout.ts`), so the practical lag is bounded. Recorded as a Low caveat; no runtime probe.
- **Exact fix:** call `withFieldZoneHistories` from `applyHarvestCompletion` when `field.zones` is present using the same `zoneHistoryContributions` the zoned path builds, or route whole-field harvest of zoned fields exclusively through `applyZoneDECommit`.
- **Positive regression:** after a zoned field's final harvest, `field.zoneHistories[z].at(-1).yearIndex === harvestYear` for every zone.
- **Negative regression:** a standard field without `zones` keeps `zoneHistories` absent and its hash unchanged.

---

## RES-FATE-01 — Low [source-verified] — advertised optional `ResidueFate` cover-termination branch has no live tool caller

- **Where:** `engine/soil.ts#residueFateNitrogenCreditKgHa` (`:974`) carries the comment "ADVISORY until a termination caller threads fate", but `engine/crop-operations.ts#applyCoverTermination` (`:1482–1490`, reached from `applyFieldOperationCompletion:1596–1627`) *does* call `residueFateCreditForBiomass` when `residueFate` is supplied. No tool or scheduler caller ever supplies the optional 5th argument (`hire-contractor.ts:1208`, `custom-job-market.ts:185`, `coop-system.ts:1049`, `scheduler/index.ts:2616` all pass only `state, order, clock, seed`), and no tool schema declares `residueFate`.
- **Why:** `lat.md/crops.md` says the handler "accepts an optional `ResidueFate` on cover termination", but an agent cannot reach it; every termination silently uses the legacy `coverCropNitrogenCredit` + 0.85 seedbank factor. This is the doc/source drift the scope guardrails ask to flag (the stale "ADVISORY" comment versus a live code caller, and the doc versus the schema).
- **Exact fix:** either expose `residueFate: 'returned'|'removed'` on the cover-termination work-order tool schema and forward it to `applyFieldOperationCompletion`, or update the `soil.ts` comment and `lat.md/crops.md` to say the fate branch is engine-only/unwired and remove the optional parameter from the advertised handler surface.
- **Positive regression:** a cover termination with `residueFate:'removed'` posts zero N credit and leaves the seedbank factor at 1.0.
- **Negative regression:** omitting fate keeps the existing legacy N credit and 0.85 factor byte-identically.

---

## Resolved since prior audit (cross-checked, NOT re-reported as open)

These were historical leads in the target folder and/or the prompt's caveats; current source shows them closed or out of scope.

| Historical ID | Current status | Source evidence |
|---|---|---|
| **LAND-B** (buyout from catalog minimum) | Out of scope for this parcel: `crp_ready_strip_35` has `starting_lease:false` and a published price, so `startingLeaseBuyoutPricePerAcreCents` never runs. | `parcels.json:52–61`; `leases.ts#buy_land:824–830` |
| **LAND-C / L-01** (private auction constants; published rent vs bid gate) | Resolved: `LEASE_AUCTION_PRICING` publishes `commodityCycleMin/Max 0.6/1.4`, `auctionCapRate 0.032`, `soilRentMultiplier C=0.82`; `get_land_auctions` and `bid_on_land_auction` share `engineReserveCentsPerAcre`, publish `reserveCentsPerAcre`/`engineQuoteCentsPerAcre`/`windowCode`, refuse below-reserve bids with `AUCTION_BELOW_RESERVE`. | `lease-engine.ts:732–749,791–813`; `land-auctions.ts:174–221,362–421` |
| **LAND-E / L-05** (advisory-only land quotes) | Resolved / matches docs: `drainageAssessmentCents`, `practicePremiumCentsPerAcre`, `seedProductionContractCents` are read only by `get_field_status#landRightsAdvisory` with `advisoryOnly:true, noLedgerPosting:true`; `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents` read only by `get_lease_status` with "no cash posts" note. No doc/source drift. | `observability.ts:616–633`; `leases.ts:2085–2112` |
| **Lease notice / renewal / renegotiation** (prompt source-current note) | Live, not advisory: `leaseRentNight` pays on days 1/215 and calls `expireRentRenegotiationsForState`; `lending-night.ts#settlementSweepsNight` calls `settleDueCropShare` and `renewLeasesOnNoticeDay`; day-185 notice with missed-notice uplift + `request_rent_renegotiation` (14-day deadline). | `obligations-night.ts:393–401`; `lending-night.ts:130–131`; `lease-engine.ts:1583–1702` |
| **Crop-share settlement** (`cropShareSettlementCents`) | Live: consumed by `settle_crop_share` handler. | `leases.ts:1843–1846`; `engine/leases.ts:30` |
| **`fsaEligibility` / `fsaEligibilityForState`** | Live through `get_programs`, sharing authority with `postFsaArcPlc`. | `observe.ts#get_programs:1330–1373`; `programs.ts:300–304,350–400` |
| **CRP enrollment + Night rental** | Live: `enroll_crp` persists the marker/restriction; `crpRentalNight` pays from state with breach withholding, fine/clawback and once-per-year marker. (The remaining gap is the *effects readout*, CRP-01, not the payment path.) | `leases.ts:2118–2257`; `transfers-night.ts:349–472` |
| **`coverFractionForField` / `nitrateLeachingKgHa`** (new authorities) | Present and live in conservation reads/settlement: soil `:1383/1421`, `agronomy-field-weather.ts:300`, `observability.ts:2552/2698`, `observe-views.ts:3672`. | grep call sites |
| **Capital gain bounded; LTV floor** | `revaluedLandQuoteCents` bounds to book + 3%/yr ≤10 yr; `parcelCapitalGainCents` floors at 0; `parcelMinimumDownPaymentCents` enforces 80% LTV in `buy_land`. | `parcel-transfers.ts:34–80,91–102`; `leases.ts:851–861` |
| **Zoned stands reach NAV; resource helpers live** | `scoring.ts#cropAssetValues` calls `realism/zone-nav.ts#zoneCropValues:1469`; `zoneBriefingAlerts` is additive (empty without zones). | `scoring.ts:1469`; `zone-observation.ts:45–69` |
| **`waterStress` advisory vs live ET path** | Docs match source: `yield.ts#waterStressFactor` has no production caller; `etDeficitYieldFactor`/`WATER_STRESS_KY` carry settlement; `soil.ts#waterStress` is a live reader (automation/agronomy) but not the yield multiplier. No drift. | `yield.ts:96,184,199,312`; `agronomy.ts:201–252,1949` |

## Economic verdict

**Not verifiable.** No authorized fixed-seed dispatcher probe was run. Source arithmetic places the CRP strip's sale auction (days 120–135), FSA acreage deadline (137), CRP rental sweep (≈275) and lease installments (1, 215) inside the 365-day horizon, but cannot establish cash flow, NAV delta, or a profitable second season. The scripted reference artifact is dated committed evidence, not proof that today's source behaves identically for this entity.
