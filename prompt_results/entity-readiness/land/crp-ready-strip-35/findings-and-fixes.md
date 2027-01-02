# Findings and fixes

Re-derived on 2026-12-29 from current source for `crp_ready_strip_35`. All items below are **source-verified** unless explicitly marked otherwise; no dispatcher probe was run.

Prior caveats checked: `L-02` advisory-only land-rights and lease quote helpers still have only quote callers and match the documentation; `L-04` zone-history mirror lag is resolved by the completion-time `mirrorHarvestZoneHistories` write in `crop-zone-commit.ts`; `L-06` remains open below. `CRP-01` is retained for the previously noted CRP response-only effects finding.

## CRP-01 — High — CRP enrollment effects are display-only

**Evidence (source-verified).** `enroll_crp` returns `enrollmentEffects: crpEnrollmentEffects(...)` (`src/farmbench/tools/registry/leases.ts#enroll_crp`) with `plantableAcres: 0`, `cropInsuranceAcres: 0`, and `rentObligationAcres: 0` where appropriate (`src/farmbench/engine/programs.ts#crpEnrollmentEffects`). The actual mutation persists only `crp:<parcelId>` and, for leased land, `lease.conservationRestriction`. It does not persist those acreage effects. Planting is still allowed (with an inspection violation), crop insurance enrollment does not read the CRP effect, and `leaseRentNight` continues to charge the full lease rent.

**Fix.** Either make `crpEnrollmentEffects` authoritative by persisting the CRP acres/consent decision on the field/lease and consuming it in the planting, insurance and rent gates, or remove the non-persisted claims from the response and expose the true consequences. The preferred fix is a single derived helper used by `get_field_status`, `enroll_crp`, `plantableAcresForField` and `leaseRentNight`.

**Positive regression.** On a leased, program-eligible parcel with landlord consent, `enroll_crp` reports zero rent-obligation acres and Night charges only the consented portion; cash-crop planting is refused or flagged identically in both the response and the persisted gate.

**Negative regression.** An absent or non-eligible parcel still returns the distinct refusal code; an owner-enrolled parcel is unaffected.

## CRP-02 — High — CRP pays on day 200 instead of the advertised day 275

**Evidence (source-verified).** `crpPaymentDay()` derives day 275 from `paymentMonth: 10` (`src/farmbench/engine/calibrated-finance.ts#crpPaymentDay`). `enroll_crp` and `get_programs` advertise day 275. `crpRentalNight` enters its payment branch when `clock.day === crpPaymentDay() || clock.day === CRP_PAYMENT_DAY`, and `CRP_PAYMENT_DAY` is 200 (`src/farmbench/engine/calibrated-finance.ts:405`). The first matching day is 200; the once-per-year `crp_paid:<year>` marker then suppresses the day-275 payment. This is source-verified arithmetic, not a runtime claim.

**Fix.** Make `crpPaymentDay()` the sole due-day authority. If legacy day-200 compatibility is required, gate it on a persisted legacy marker rather than an unconditional OR; never let a legacy alias pre-empt the calibrated October sweep.

**Positive regression.** An enrollment before day 200 produces no cash debit at day-200 Night and posts one rental at day-275 Night; a replay at day 275 posts nothing extra.

**Negative regression.** A record already paid by a genuine legacy path retains its `crp_paid` marker and is not paid twice.

## CRP-03 — High — CRP breach ignores persisted violations and checks only a live stand

**Evidence (source-verified).** `crpCoverCashCropBreached` inspects only `field.cropStand` at payment time (`src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached`). Planting a cash crop on an enrolled parcel records a persisted `crp_planting` violation through `recordViolation` (`src/farmbench/engine/compliance.ts#recordViolation`; `tools/registry-work-order-planting.ts:932-944`). `crpRentalNight` never reads `extendedSystems.compliance.violations` or field history. A spring crop harvested or failed before day 200, or planted after the day-200 payment, therefore leaves the parcel eligible and can preserve the full 936,250¢ payment for `crp_ready_strip_35`.

**Fix.** Derive breach from the persisted current-year `crp_planting` violation and current-year non-cover field history as well as a live stand. Reconcile breaches after the payment sweep (with a separate clawback once-key) so a post-payment planting cannot retain the rental.

**Positive regression.** Enroll, plant corn after the payment date, advance to the breach sweep: the rental is clawed back, the 25,000¢ fine or lease clawback posts once, and the parcel is unenrolled.

**Negative regression.** A valid `cover_mix` stand or an unplanted enrolled field remains enrolled and receives one rental.

## CRP-04 — High — Leases created after day 1 or 215 skip contracted rent

**Evidence (source-verified).** `create_lease` creates a lease with installments on `LEASE_INSTALLMENT_DAYS = [1, 215]` but, unlike the auction rent path, does not post the already-due installments at creation (`src/farmbench/tools/registry/leases.ts#create_lease`). `leaseRentNight` only runs when `clock.day === 1 || clock.day === 215` (`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`). `remainingContractedLeaseRentCents` in `scoring.ts#contractedLeaseRentCents` treats any installment day earlier than the current day as paid. Leasing `crp_ready_strip_35` on day 216 therefore incurs neither cash rent nor a NAV liability for the rest of the year while the parcel is still eligible for CRP.

**Fix.** Extract the first-installment settlement logic already used by the auction path into one helper and call it from `create_lease` and `settle_negotiated_lease`; post every installment whose due day has passed at creation (or make the term schedule start at the next unpaid installment). Keep the posting idempotent with a per-lease/year/day once-key.

**Positive regression.** A lease created on day 216 with 165,305¢ annual rent posts both installments or records the elapsed balance as a payable; a lease created on day 1 still posts exactly once on day-1 Night.

**Negative regression.** A replayed settlement does not post the same installment twice.

## CRP-05 — Medium — Any timely acreage report unlocks CRP

**Evidence (source-verified).** `enroll_crp` accepts any `parseAcreageReportKey` record for the current year with a timely filed day; it does not require the report to name the parcel, the cover crop, or an acreage covering the parcel (`src/farmbench/tools/registry/leases.ts:2502-2514`). A one-acre report for an unrelated crop unlocks the 35-acre CRP strip.

**Fix.** Validate the filed report against the parcel's field id/acres and the enrolled cover use (or add a parcel-scoped cover report key). Return `MISSING_ACREAGE_REPORT` with the specific missing dimensions.

**Positive regression.** A report naming the 35-acre cover field unlocks enrollment; a missing or undersized report refuses it.

**Negative regression.** A report for another crop or field remains insufficient, with no state mutation.

## CRP-06 — Medium — Field status and observations omit CRP conservation use and next step

**Evidence (source-verified).** `get_field_status` publishes `programEligible` and `parcelFeatures` (`src/farmbench/tools/registry/observability.ts:634-646`) but no `crpEnrolled`/conservation-use field. `observe-alerts.ts` only creates a CRP rental deadline after an application exists (`src/farmbench/engine/observe-alerts.ts:1245-1247`); `observe-views.ts` only publishes `programHints` for already-enrolled applications (`:2498-2508`). There is no opportunity alert with `enroll_crp` and the FSA acreage deadline for an unenrolled `program_eligible` parcel.

**Fix.** Project a read-only `conservationUse`/`crpEnrollment` state on each field status row, and add an opportunity for eligible parcels when the acreage deadline is approachable. Use the same source-derived eligibility helper as `enroll_crp`.

**Positive regression.** After enrollment, `get_field_status` and `buildObservation` show the CRP use and the October payment date; before enrollment, they show `enroll_crp` plus the acreage-report deadline.

**Negative regression.** An unenrolled non-eligible parcel does not receive a CRP opportunity, and a post-sale parcel does not leave a stale CRP marker.

## CRP-07 — Medium — Auction purchases do not record the actual cost basis

**Evidence (source-verified).** `buy_land` records purchase basis through `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)` (`src/farmbench/tools/registry/leases.ts:1084-1088`). The sale-auction branch of `bid_on_land_auction` posts the land ledger and cash but never records that basis (`src/farmbench/tools/registry/land-auctions.ts:714-782`). `sell_land` then derives basis from catalog purchase price through `parcelCostBasisCents` (`src/farmbench/tools/registry/leases.ts:1325-1329`; `src/farmbench/engine/parcel-transfers.ts#parcelCostBasisCents`). An over-reserve auction bid therefore understates or misstates capital gain and sale economics.

**Fix.** Call `recordPurchaseBasis` with the auction total (bid plus closing) in the sale-auction branch, and have `sell_land` prefer the persisted tax basis before the catalog fallback.

**Positive regression.** A 6,500,000¢ auction bid plus 2% closing records a 6,630,000¢ basis, and a same-year sale reports the correct gain/loss against that basis.

**Negative regression.** A direct `buy_land` purchase keeps its existing 6,426,000¢ basis and the sale path remains unchanged.

## CRP-08 — Medium — Zoned fields drop the legume predecessor quality credit

**Evidence (source-verified).** `plantingRotationQuality` applies `legumePredecessorQualityCredit` only on the non-zoned branch (`src/farmbench/engine/field-history.ts:662-680`). The zoned branch returns `zonedRotationPenaltyFactor` alone (`:671`), so a `soybean`, `alfalfa` or `cover_mix` predecessor gives the +2% initial-quality credit on a legacy/whole-field history but loses it once `crp_ready_strip_35` has zones. The legume nitrogen credit itself remains live through harvest settlement (`crop-completion-harvest.ts:915-936`; `crop-zone-commit.ts:866-916`), so this is specifically the quality credit.

**Fix.** Apply the predecessor credit per zone in `zonedRotationPenaltyFactor` using each zone's latest history record, then acre-weight the combined result.

**Positive regression.** Harvest a cover crop on a two-zone field, then plant corn: the zone-weighted initial quality includes the 1.02 credit.

**Negative regression.** A corn-after-corn zone receives no credit and keeps the documented rotation penalty.

## CRP-09 — Low — Acquired fields omit persisted `parcelFeatures`

**Evidence (source-verified).** `FieldState.parcelFeatures` documents catalog features carried onto the field (`src/farmbench/engine/state/field-state.ts:35-43`). The field objects created by `buy_land`, `create_lease` and `bid_on_land_auction` do not set `parcelFeatures`. The primary reads compensate by looking up the catalog (`observability.ts:546`; `land-auctions.ts:185-206`), but water/agronomy readers that consume `field.parcelFeatures` can miss the flag.

**Fix.** Populate `parcelFeatures: [...parcel.features]` in every field-materialization path and assert it in the invariant hub where catalog data is available.

**Positive regression.** `get_field_status` and a direct state read both show `program_eligible` after acquisition.

**Negative regression.** A parcel with no features still materializes without an invented feature.

## L-06 — Low — Invariant hub does not reconcile mortgage balance or parcel features

**Evidence (source-verified).** `assertLand` only checks that owned parcels have a market value and leased parcels have no mortgage (`src/farmbench/engine/state/invariants.ts:1838-1854`). It does not tie `parcel.mortgageBalanceCents` to the matching `landMortgageLoanId` term loan, nor reject a field whose catalog parcel features are absent. This was previously recorded as L-06 and remains open.

**Fix.** Add a reconciliation in `assertLand` that sums `landMortgageLoans(state, parcelId)` and requires equality with `mortgageBalanceCents`; extend the invariant context with the catalog features (or a persisted feature projection) and reject missing features for a catalog-eligible parcel.

**Positive regression.** Tampering with either the loan balance or the parcel feature list fails `assertStateInvariants`.

**Negative regression.** A clean financed purchase passes and an unfinanced owned parcel remains neutral.

## CRP-10 — Low — Held auction lots remain advertised as open

**Evidence (source-verified).** `get_land_auctions` derives lot status only from the catalog window (`src/farmbench/tools/registry/land-auctions.ts`); it does not check `state.land.parcels` for an already-held parcel. `bid_on_land_auction` does check and returns `ALREADY_HELD`. The agent can therefore see an open auction for a parcel it already owns.

**Fix.** In the read mapping, set a `held` status and `isOpen: false` when the parcel is already held, while keeping the bid refusal.

**Positive regression.** After buying `crp_ready_strip_35`, `get_land_auctions` marks its lot held and no longer suggests a bid.

**Negative regression.** An unheld sale lot remains open during days 120–135.

## CRP-11 — Low — `enroll_crp` description overstates immediate payment

**Evidence (source-verified).** The `enroll_crp` description says it "pays a provisional annual rental" (`src/farmbench/tools/registry/leases.ts#enroll_crp`), but the handler posts no cash; payment occurs in `crpRentalNight`. `get_programs` also sets the CRP rental deadline's `enablingTool` to `get_programs` itself (`src/farmbench/tools/registry/observe.ts:1495-1503`).

**Fix.** Describe enrollment as recording the CRP election and quote, not paying it, and use the actual next actionable tool or a read-only marker for the automatic rental deadline.

**Positive regression.** The tool description and enrollment response both say payment is at the October Night sweep.

**Negative regression.** A genuinely payable grant response still reports its own distinct payment semantics.

## CRP-12 — Low — `get_field_status` omits resolved runoff and microclimate reads

**Evidence (source-verified).** `get_field_status` publishes persisted `erosionLossKgHa` and stand frost/hail readings but not the computed P/K runoff or resolved microclimate (`src/farmbench/tools/registry/observability.ts:597-756`). Those values are available through `get_erosion_status` and `get_field_microclimate` (`observability.ts:2531, 2680`). The prompt's stage-5 observation requirement is therefore only partially met on the primary field read.

**Fix.** Add the same bounded runoff and resolved microclimate values (or explicit `nextReadTool` links) to the field status row; compute them through the existing `runoffForField` and `fieldWeatherProfileForField` authorities.

**Positive regression.** A rain event on `crp_ready_strip_35` makes the P/K runoff and frost-pocket fields visible from `get_field_status`, matching the dedicated tools.

**Negative regression.** Absent microclimate/runoff state remains `null`, not fabricated zeroes.

---

## Implementation status (re-verified 2027-01-01 against current source)

All thirteen findings are implemented and verified with targeted tests/probes. No item is left as a follow-up.

| # | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| CRP-01 | High | Implemented and verified | `src/farmbench/engine/programs.ts#crpEnrollmentEffects` (owned `rentObligationAcres` 0, gate codes); `src/farmbench/engine/finance/obligations-night.ts#crpLeaseRentObligationFactor` + `leaseRentNight` consumes the persisted CRP enrollment/consent so conserved leased acres leave the cash-rent obligation | `tests/unit/entity-readiness/crp-ready-strip-35-impl.test.ts` "CRP-01 ... owes no cash rent"; `tests/unit/entity-readiness/crp-implementation.test.ts` CR-11 |
| CRP-02 | High | Implemented and verified | `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (single `crpPaymentDay()` gate; removed legacy `CRP_PAYMENT_DAY` OR); `calibrated-finance.ts#crpPaymentDay` is the sole authority | `crp-implementation.test.ts` CR-09 (nothing on day 200, posts day 275) |
| CRP-03 | High | Implemented and verified | `transfers-night.ts#crpCoverCashCropBreached` reads persisted `crp_planting` violations + current-year non-cover stand; new `crpBreachReconciliation` runs after the sweep (separate `settlement:crp-breach-clawback:<parcel>:<year>` once-key) so a post-payment planting claws back the rental, posts the fine/lease clawback once and unenrolls | `crp-ready-strip-35-impl.test.ts` "CRP-03 post-payment breach reconciliation" (2 tests); `crp-implementation.test.ts` CR-04; `crp-carbon-double-dip.test.ts` |
| CRP-04 | High | Implemented and verified | `obligations-night.ts#leaseRentNight` backfills **every** missed installment of the current term (not just the latest) under the existing per-lease/year/day once-keys; `create_lease`/`settle_negotiated_lease` persist `createdDay` | `crp-ready-strip-35-impl.test.ts` "CRP-04 late lease backfills every missed installment" (day-216 lease posts both installments; replay zero); `enh-night-exactly-once.test.ts` |
| CRP-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/leases.ts#enroll_crp` requires a current-year, timely, `cover_mix` acreage report whose filed acres pass the 5% `acreageSpotCheck` against the parcel | `crp-implementation.test.ts` CR-05 (matching report accepted, undersized fails, corn report refused) |
| CRP-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_field_status` publishes a `conservationUse` block per field (`eligible`, `enrolled`, `nextEnablingTool`, `acreageReportDeadlineDay`, `enrolmentDeadlineDay`, `paymentDay`, contract term); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` emits `crp_enrollment` (`enroll_crp`) and `crp_acreage_report` (`file_acreage_report`) opportunities for eligible unenrolled parcels | `crp-ready-strip-35-impl.test.ts` "CRP-06 field status and alerts disclose conservation use" (3 tests) |
| CRP-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts#bid_on_land_auction` sale branch calls `recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents)`; `src/farmbench/engine/land-sale.ts#parcelSaleEstimate` prefers the persisted tax basis before the catalog fallback | `crp-ready-strip-35-impl.test.ts` "CRP-07 auction purchases record their real purchase basis" |
| CRP-08 | Medium | Implemented and verified | Legume predecessor +2% successor credit is owned by `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (applied per zone via `zone.priorCropHistory` in `src/farmbench/engine/agronomy.ts`) instead of the non-zoned-only `plantingRotationQuality` branch | `crp-ready-strip-35-impl.test.ts` "CRP-08 zoned rotation keeps the legume quality credit"; `tests/field-history.test.ts` |
| CRP-09 | Low | Implemented and verified | `parcelFeatures: [...parcel.features]`; fees: `src/farmbench/tools/registry/leases.ts#create_lease` + `buy_land` (with `withFieldSetbacks`), `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` | `crp-ready-strip-35-impl.test.ts` "CRP-09 acquired fields persist parcelFeatures" |
| L-06 | Low | Implemented and verified | `src/farmbench/engine/state/invariants.ts#assertLand` now reconciles `parcel.mortgageBalanceCents` against `landMortgageLoans` and rejects a `program_eligible` catalog parcel whose field omits the persisted feature; `StateInvariantContext.parcelFeatures` + `parcelFeatureContext` wired from `dispatcher.ts`, `facade.ts`, `scenario.ts` | `crp-ready-strip-35-impl.test.ts` "L-06 invariant hub reconciles mortgage and features" (2 tests) |
| CRP-10 | Low | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts#get_land_auctions` filters parcels already held out of the advertised lots (the bid handler still returns `ALREADY_HELD`) | `tests/unit/land-auction-fixes.test.ts` F-06 |
| CRP-11 | Low | Implemented and verified | `leases.ts#enroll_crp` description now describes election + quote and the October Night sweep (no "provisional"); `observe.ts#get_programs` publishes the `crp_rental` deadline pointing at the read-only `get_programs` readout | `crp-implementation.test.ts` CR-10, CR-12 |
| CRP-12 | Low | Implemented and verified | `get_field_status` row now includes `runoffPKgHa`, `runoffKKgHa`, `microclimate` (resolved `publishedFieldWeatherForField`) alongside persisted erosion/stand values | `test/unit/land-fixes-auctions-observation` (land row read), `crp-ready-strip-35-impl.test.ts` field-status reads |

Intentional behaviour changes: (1) a leased CRP parcel with the landlord's conservation consent owes no cash rent on the conserved acres; (2) a lease created after day 1/215 now posts every elapsed installment; (3) a post-payment CRP breach claws the already-booked rental back once; (4) `get_land_auctions` omits lots for parcels already held.

Shared-tree note: `tests/unit/land-fixes-auctions-observation.test.ts` has two pre-existing failures from another worker's new `gridRef` invariant in `invariants-advanced-systems.ts` (`field F-901 gridRef is invalid`), unrelated to this report's scope.
