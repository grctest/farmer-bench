# Digest C40a - scenario-perspectives
Scope: 11 audits (agent-readiness-v6: negotiation, neighbour complaint, nitrogen MRTN, non-crop insurance, NPC benchmark, paid information, pasture lease, perennial orchard/vineyard, planting window, pollination apiary, precision agronomy). Severity totals: C0 H7 M15 L16 I0.
Audits digested: negotiated-sale-and-lease-marketer-farmer, neighbour-standing-complaint-farmer, nitrogen-mrtn-steward-farmer, non-crop-asset-insurance-farmer, npc-competitor-benchmark-farmer, paid-information-portfolio-farmer, pasture-grazing-lease-farmer, perennial-orchard-vineyard-farmer, planting-window-farmer, pollination-service-apiary-farmer, precision-agronomy-farmer

## Clusters
### K1. Nutrient-recommendation branches and schema keys have no consumer (H1 M3 L1; 5 findings across 1 audit)
- Root cause: `fallPlan`, cover-crop history, cereal-rye immobilization, dry-bean legume credit and alfalfa stand quality are all accepted or implemented by `nutrient-recommendations`, but no readout or builder passes them, so the branches are permanently null. `fallPlan` is even in the exported schema key table yet is silently discarded without an `ignoredArgs` echo, and the published credit-band constants have no consumer (N29-R8).
- Modules/files: nutrient-recommendations.ts#fallNitrogenAssessmentFromState, #fallAdjustedLbNPerAcre, #rotationNitrogenCredits, #cerealRyeImmobilizationPenaltyLbAc, #ALFALFA_NITROGEN_CREDIT_BANDS; crop-operations.ts#nitrogenRetentionEfficacyForOrder; input-schema-fallbacks.ts (fallPlan keys).
- Representative findings: `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R1` - Fall-N assessment and fall-adjusted rate unreachable, `fallPlan` accepted-but-ignored; `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R3` - Urea volatilization bypassed when `incorporation_planned` omitted, rain branch unreachable; `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R6` - Cover-crop N credit and rye immobilization unreachable; `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R9` - Dry-bean legume credit unreachable.
- Fix sketch: Build `fallPlan` from state (application day, soil temp, form, rate, inhibitor, `precipMmBeforeDay`) in both the MRTN readout and `createFertilizerWorkOrder`; derive cover history from `fieldHistory`; add a corn-after-dry-bean band; expose `alfalfaStandQuality` and read the credit from the BANDS table; otherwise delete the branch, schema key and doc claim.
- Acceptance: corn after `cover_mix` returns `coverLbNPerAcre: 38` and a 38 lb lower rate; day-280 fall readout returns `fallAdjustedLbNPerAcre > rateLbNPerAcre` with a `wet_spring_loss` warning. Negative: a summer application returns `fallAssessment: null` and no `fall_n_gated` warning; no cover history returns 0 credit and no rye penalty.
- Priority: P1 - documented guidance is silently ignored, so the persona's core decision surface is partly fictional.

### K2. Information spend cannot change an in-horizon decision (H1 M2; 3 findings across 2 audits)
- Root cause: a strip trial reaches `confidence: 'high'` only with 3 seasons, so the 1-year trial (the only one a 365-day horizon can finish) can never produce a variety decision; even a persisted recommendation is never consumed by planting, and no tool prices information against expected return.
- Modules/files: strip-trials.ts#stripTrialEstimate, #stripTrialVarietyDecision, #settleStripTrialsNight; registry-work-order-planting.ts (reads caller variety only); info-sensors.ts#sensorNoiseMultiplier; info-subscriptions.ts#subscriptionNoiseMultiplier; info-value.ts#get_value_of_information.
- Representative findings: `agent-readiness-v6/precision-agronomy-farmer#F08-01` - a 1-year strip trial can never reach a variety decision; `agent-readiness-v6/paid-information-portfolio-farmer#INF-01` - information fidelity has no engine-settled payoff, trial recommendation is a dead-end readout; `agent-readiness-v6/precision-agronomy-farmer#F08-02` - sensor/subscription noise is advisory, information value not priced.
- Fix sketch: Grade confidence by estimate quality (interval excluding zero with replicates) and fix `nextResultYearIndex`; bind `recommendedVarietyId` into planting via a `useTrialRecommendation` argument; add an expected-return/VOI view next to costs in `get_value_of_information`.
- Acceptance: a 1-year 6-replicate trial with a large true difference yields a non-null decision at day-300 and planting with `useTrialRecommendation` selects it; VOI is positive only when noise reduction changes an advised action. Negative: overlapping varieties return below-threshold confidence and no `recommendedVarietyId`; with no high-confidence trial the argument is refused with an enabling tool while an explicit variety still plants.
- Priority: P1 - the paid-information persona pays cash for decisions that cannot occur within the horizon.

### K3. Variable irrigation grants unverified caller multipliers up to 1.5 (H1; 1 finding in 1 audit)
- Root cause: `set_variable_irrigation` accepts caller zone `factor` values in [0.5, 1.5] with no cost, evidence or normalisation, while settlement applies `effectiveMm = appliedMm * factor` but charges water-right volume, energy and cost from `appliedMm`; factor 1.5 everywhere is free extra root-zone water.
- Modules/files: variable-irrigation.ts#setVariableIrrigation, #settleVariableIrrigation; water-rights.ts irrigation settlement (`volumeMl`, `energyKwh`, `costCents`).
- Representative findings: `agent-readiness-v6/precision-agronomy-farmer#PA-03` - `set_variable_irrigation` grants unverified caller multipliers up to 1.5 without normalisation.
- Fix sketch: Normalise zone factors to an acreage-weighted mean of 1 (VRI redistributes a fixed pass) or clamp total effective mm to `appliedMm`; require a persisted prescription for factors above 1; reject factors that do not sum to the pass.
- Acceptance: with all zones at 1.5 the weighted effective mm equals `appliedMm * deliveryFactor` and only the 1.0 baseline reaches that total. Negative: factors cannot be set without management zones, and a factor above 1 without a prescription is `VALIDATION_ERROR`.
- Priority: P1 - unearned yield from a caller-supplied number.

### K4. Non-crop claim accepts a free, unrelated incident as evidence (H1; 1 finding in 1 audit)
- Root cause: `claim_non_crop_loss` accepts any persisted incident id and prices `playbook.lossPerDay x elapsedDays` capped by insured value, with no check that the incident kind matches the insured asset or that damage was recorded; `open_incident` is free and needs no hazard.
- Modules/files: non-crop-insurance.ts#deriveNonCropLossCents; registry/insurance.ts#claim_non_crop_loss; emergency-response.ts#openIncident.
- Representative findings: `agent-readiness-v6/non-crop-asset-insurance-farmer#INS-03` - a free incident is accepted as claim evidence for any insured asset.
- Fix sketch: In `deriveNonCropLossCents`, require the incident kind to match the policy asset class and derive loss from persisted asset damage (structure/machine condition loss) rather than the playbook daily rate.
- Acceptance: a `chemical_spill` incident against a barn policy returns `NO_LOSS_RECORD` (or only real recorded damage). Negative: a real fire event that damaged the insured machine still claims through the event leg with the documented loss.
- Priority: P1 - payout can be manufactured for cash at no cost.

### K5. NPC arena occupancy is published but not applied at booking (H1 L1; 2 findings across 1 audit)
- Root cause: `shareArenaCapacity` computes the farm's share of the contractor pool and `competitorQueueBuForDay` is only used by the booking gate, while `bookContractor` and elevator buyer offers ignore NPC occupancy, so advertised contention never reduces what the agent can hire or is offered.
- Modules/files: runner/competitors.ts#shareArenaCapacity; machinery/hire-contractor.ts; contractor-capacity.ts#bookContractor; logistics.ts#remainingReceivingBu vs the booking gate.
- Representative findings: `agent-readiness-v6/npc-competitor-benchmark-farmer#NPC-01` - contractor-capacity contention is published but never applied; `agent-readiness-v6/npc-competitor-benchmark-farmer#NPC-02` - buyer offers ignore NPC occupancy while the booking gate enforces it.
- Fix sketch: Pass the arena share into `bookContractor` (scale available crew-days) and contractor quotes; subtract `competitorQueueBuForDay(state, clock.day)` inside `remainingReceivingBu` or the offer filter.
- Acceptance: with NPCs occupying most of the pool, a booking that fits the unshared pool is refused `CONTRACTOR_UNAVAILABLE` with a next available week, and a NPC-filled channel is not advertised. Negative: with no competitors the full seeded pool stays bookable and offers agree with the gate.
- Priority: P1 - the persona's premise (shared contractor capacity) is report-only.

### K6. Negotiated lease cannot bind, and accepted sessions never expire (H1 L1; 2 findings across 1 audit)
- Root cause: `catalogSubjectMarkCents` resolves only inventory lots, crops, products and wage bands, so a parcel id has no mark and no tool creates a `subjectKind: 'lease'` session; acceptance is terminal and the Night sweep only expires `open` sessions, so an old agreed rent can bind a new lease.
- Modules/files: advanced-systems.ts#open_negotiation, #catalogSubjectMarkCents; leases.ts#settle_negotiated_lease; negotiation.ts#expireNegotiationSession, #isExpired.
- Representative findings: `agent-readiness-v6/negotiated-sale-and-lease-marketer-farmer#NEG-01` - lease negotiation cannot be opened, so negotiated rent never binds; `agent-readiness-v6/negotiated-sale-and-lease-marketer-farmer#NEG-02` - accepted sessions never go stale before settlement.
- Fix sketch: Add a `subjectKind === 'lease'` branch resolving the parcel and its published rent mark; record `acceptedYearIndex/Day` and refuse settlement after `profile.expiry_days` with `reopen_negotiation` named as the enabling tool.
- Acceptance: `open_negotiation({subjectKind:'lease', subjectId:'river_bottom_80'})` returns OK with a positive fair price and, after acceptance, settlement creates a lease with a unique id and notice day 185; an expired accepted session is refused and reopen works. Negative: an unknown subject still returns `VALIDATION_ERROR`, a caller `fairPriceCents` is still ignored, and a same-day accepted session settles normally.
- Priority: P1 - half the advertised strategy (leases) is dead.

### K7. Perennial bearing sits outside the scored horizon, with an off-by-one horizon test (H1 L1; 2 findings across 1 audit)
- Root cause: `PERENNIAL_RUN_HORIZON_YEARS = 1` while bearing ages are 1-5, so only strawberry can monetize in-window, and `bearsWithinHorizon` tests `yearsToBearing <= 1`, reporting a block one year from bearing as in-horizon even though that year is outside.
- Modules/files: perennial-blocks.ts PERENNIAL_PROFILES, #harvestBlock, perennialBlockView.bearsWithinHorizon; observe-alerts.ts#perennialPaybackAlerts; state/opening-scenarios.ts.
- Representative findings: `agent-readiness-v6/perennial-orchard-vineyard-farmer#F17-01` - bearing age exceeds the scored horizon; `agent-readiness-v6/perennial-orchard-vineyard-farmer#PB-03` - "bears within horizon" is off by one at the boundary.
- Fix sketch: Use `yearsToBearing < horizonYears` in one shared helper; give the persona an in-window path (opening scenario with a bearing block, juvenile nursery sale in `removeBlock`, or under-vine intercropping) without accelerating multi-year profiles.
- Acceptance: a strawberry block harvests and sells in-year and an opening 4-year-old apple block harvests in year 0; a grape block in year 1 of 3 reports "horizon ends before bearing". Negative: an apple block established in year 0 still returns `NOT_BEARING` and first bears in year 3 regardless of caller arguments; a bearing block still harvests.
- Priority: P2 - disclosed with `paybackBeyondHorizon` and capital is recoverable, but the core persona cannot profit.

### K8. Nitrate and rotation credit have no single authority across settlement, readout and builder (M1 L2; 3 findings across 1 audit)
- Root cause: the MRTN readout and the fertilizer builder derive the previous crop and nitrate credit differently (caller string and undecayed credit vs `fieldHistory` normalization and always-decayed credit), and settlement books nitrate to soil while the rate also nets it with no documented rule.
- Modules/files: registry/observe.ts MRTN readout; registry-work-orders.ts fertilizer builder; soil-test.ts#settleSoilTestNitrateCredits, #nitrateCreditDecay; strip-trials.ts Night settlement.
- Representative findings: `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R4` - nitrate credit differs between MRTN readout and fertilizer builder; `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R11` - readout trusts caller previous crop and rejects `corn_early`; `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R5` - soil-test nitrate booked and netted with no documented no-double-count rule.
- Fix sketch: One shared `decayedNitrateCreditLbAc(test, clock, growing)` and one `fieldHistory`-derived rotation normalizer used by both surfaces; document the settlement/credit rule and expose `nitrateCreditSettlement` in the readout.
- Acceptance: a 60-day-old test with a growing corn stand makes readout and builder rates equal; a field last cropped `corn_early` returns the corn-after-corn band; a settled test shows both kg/ha and rate credit with the rule stated. Negative: no valid test makes both report no credit with reason `no_valid_completed_nitrate_test`; an explicit unknown crop still returns `UNSUPPORTED`; an unsettled test shows no settlement field and the same rate credit.
- Priority: P2 - the agent cannot reproduce advice; no cash exploit established.

### K9. Nitrogen booking trusts caller inputs and never revalidates queued orders (M2; 2 findings across 1 audit)
- Root cause: `inhibitorUsed` and `springPrecipMm` are read from the caller and persisted as the retention factor without an inventory or weather check, and fall timing/retention is frozen at booking so a capacity-queued order can activate and complete in a warm spell.
- Modules/files: registry-work-orders.ts (inhibitor/precip reads, `FALL_N_GATED` gate); nutrient-timing.ts inhibitor factor, #precipMmBeforeDay; scheduler/work-orders.ts#queueWorkOrder; crop-operations.ts completion.
- Representative findings: `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R2` - inhibitor use and spring rainfall are caller-trusted inputs to the persisted retention factor; `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R7` - fall timing is validated only at booking, queued orders are not revalidated.
- Fix sketch: Require an inhibitor lot in inventory before honouring the claim and derive `springPrecipMm` from weather history, echoing caller values in `ignoredArgs`; re-run `fallAnhydrousAllowed` and recompute retention at activation and completion, pausing with `paused_weather` when the window closes.
- Acceptance: `inhibitorUsed: true` with no lot is echoed ignored and retention stays 0.875 (0.975 with a lot); booking on day 274 at 9 C and activating at 13 C pauses `FALL_N_GATED` with soil and inventory untouched. Negative: caller `springPrecipMm: 0` during a 300 mm spring does not raise retention; book and activate on a cold day completes with the booked retention.
- Priority: P2 - small but real economic lever; no large exploit shown.

### K10. Caller argument overrides the persisted record in response/advisory tools (M1 L1; 2 findings across 2 audits)
- Root cause: `respond_to_complaint` derives restored standing and mitigation price from the caller's `kind` before consulting `notice.code`, and `get_replant_advice` resolves `cropArg` from the caller crop before `stand.cropId`, so the caller can act on a record that is not the persisted one.
- Modules/files: community.ts#respond_to_complaint; observability.ts#getReplantAdvice.
- Representative findings: `agent-readiness-v6/neighbour-standing-complaint-farmer#F112-01` - `respond_to_complaint` restores standing from a caller-chosen complaint kind; `agent-readiness-v6/planting-window-farmer#F28-A` - `get_replant_advice` lets a caller crop override the persisted stand crop.
- Fix sketch: When a persisted record exists, ignore a conflicting caller value and echo it in `ignoredArgs`; keep the caller value only when nothing is persisted.
- Acceptance: an odour notice answered with `kind: 'drift'` restores exactly the odour debit and reports `ignoredArgs.kind = 'drift'`; a corn stand queried with `crop: 'wheat'` reports corn and uses corn's trigger table. Negative: a notice code matching no kind still falls back deterministically and is consumed once (replay `UNKNOWN_NOTICE`); no stand plus wheat uses the wheat table with `emergedPlantsPerAcre: null`.
- Priority: P2 - misleading advisory/response outcomes; no cash mint.

### K11. Non-crop policy lifecycle hooks are missing (M2; 2 findings across 1 audit)
- Root cause: `underwriterInspection` has no caller, so the advertised uplift, exclusions and renewal refusal never occur; and `renew_non_crop_policy` after a lapse restores coverage without posting the missed premium because billing only runs on the renewal day.
- Modules/files: non-crop-insurance.ts#underwriterInspection, #inspectNonCropPolicy, #settleDueNonCropPremiums; registry/insurance.ts#renew_non_crop_policy.
- Representative findings: `agent-readiness-v6/non-crop-asset-insurance-farmer#INS-02` - `underwriterInspection` has no caller; `agent-readiness-v6/non-crop-asset-insurance-farmer#INS-04` - re-enrolment restores coverage without collecting the missed premium.
- Fix sketch: Add an `inspect_non_crop_policy` action (or a Night pass at renewal) persisting the outcome onto the renewal premium and exclusions; on re-enrol post the owed pro-rated or full premium and stamp the annual paid marker (or refuse until paid).
- Acceptance: a machine at 40% condition returns a 10% uplift and `NEGLIGENT_MAINTENANCE`, and missing records refuse renewal; re-enrolling after a lapse posts the premium once and only then makes a later claim respond. Negative: a well-kept asset with records returns no uplift or exclusions; a policy that never lapsed is not charged twice.
- Priority: P2.

### K12. Pasture intake and rest are booked on different bases than stocking density (M2; 2 findings across 1 audit)
- Root cause: `pastureIntake` walks fields sequentially and debits until the need is met while density divides by all grazeable acres, and `restHousingPaddock` credits 7 rest days per rotation move (plus one per Night), so rest gates pass in about 3 days and parasite decay assumes a week per move.
- Modules/files: livestock-tick-helpers.ts#pastureIntake; livestock-tick.ts (density); housing.ts#restHousingPaddock; grazing.ts#advancePaddocksNight.
- Representative findings: `agent-readiness-v6/pasture-grazing-lease-farmer#PG-1` - pasture intake is demand-limited and sequential while stocking density is aggregate; `agent-readiness-v6/pasture-grazing-lease-farmer#PG-5` - vacated-paddock rest is credited 7 days per rotation move.
- Fix sketch: Allocate intake proportionally across grazeable fields (`allocateProportionalShares` already exists) or measure density over fields actually grazed; credit rest by elapsed calendar days only.
- Acceptance: with two fields, intake splits in proportion to standing forage and the density denominator equals grazed acres; a move on day 10 refuses re-entry until day 31. Negative: one field behaves exactly as before; a Night with no move still adds exactly one rest day.
- Priority: P2 - welfare and economics are mispriced but bounded.

### K13. `lease_pasture` binds the whole field and echoes nothing (M1 L1; 2 findings across 1 audit)
- Root cause: `lease_pasture` clamps caller rates and overrides caller `acres` with the bound field's full acres, always returning `ignoredArgs: []`, so a 10-acre request on a 40-acre field assigns and prices 40.
- Modules/files: leases.ts#lease_pasture (`acres`, `pastureAcres`, `ignoredArgs`).
- Representative findings: `agent-readiness-v6/pasture-grazing-lease-farmer#PG-4` - a bound-field pasture lease assigns the whole field; `agent-readiness-v6/pasture-grazing-lease-farmer#PG-2` - `lease_pasture` discards caller values without an echo.
- Fix sketch: Use the validated caller acres (field as capacity ceiling) for the field stamp and rent; echo clamped or overridden keys with the engine value.
- Acceptance: `fieldId=F-001, acres=10` on a 40-acre field leaves `pastureAcres: 10` and prices 10 acres; an out-of-band rate returns `ignoredArgs: ['rateCentsPerAcre']` plus the clamped rate. Negative: `acres=41` still returns `CAPACITY_EXCEEDED`; in-band values apply unchanged.
- Priority: P2 - silent over-commitment of pasture acres and rent.

### K14. Paddock records have no removal path and the water heater is not an asset (M1 L1; 2 findings across 1 audit)
- Root cause: paddocks can be established up to the cap of 64 but no tool removes or retires one, and `heat_paddock_water` charges 2,500 cents once and sets `waterHeated: true` forever with no upkeep, expiry, condition or NAV presence.
- Modules/files: housing.ts#establishPaddockResult, #invokeHeatPaddockWater; registry search (no remove/dispose action).
- Representative findings: `agent-readiness-v6/pasture-grazing-lease-farmer#PG-6` - no paddock removal or disposal path; `agent-readiness-v6/pasture-grazing-lease-farmer#PG-7` - `heat_paddock_water` is a permanent one-time purchase.
- Fix sketch: Add a `remove_paddock`/`dispose_paddock` action that returns standing forage to a field and retires the record with reference invariants; model heater upkeep or an asset with condition, or document the one-time simplification.
- Acceptance: establishing a 65th paddock after removal succeeds; the heater appears in NAV or draws an annual cost. Negative: removing a paddock with a herd inside is refused; a second heat call returns `alreadyHeated` and charges nothing.
- Priority: P3 - terminal cap only on long runs; no cash mint.

### K15. Thinning below target has no yield effect (M1; 1 finding in 1 audit)
- Root cause: `perennialBlockFactor` penalizes only crop load above target and `harvestBlock` ignores crop load entirely, so thinning is penalty avoidance only: setting `cropLoadPct` to 0 costs cash and changes nothing.
- Modules/files: perennial-blocks.ts#perennialBlockFactor, #harvestBlock.
- Representative findings: `agent-readiness-v6/perennial-orchard-vineyard-farmer#PB-01` - thinning below target has no yield effect.
- Fix sketch: Scale harvested quantity by a bounded load factor in `harvestBlock` while keeping the overload quality penalty so both directions are priced.
- Acceptance: a block thinned to 30% yields less than one thinned to the 65% target at equal quality, and an overloaded block grades lower. Negative: a block with no thin record uses the profile target and is unchanged from today.
- Priority: P2 - a paid management action is economically inert.

### K16. Lime completion consumes lime lots regardless of the booked product (L1; 1 finding in 1 audit)
- Root cause: booking validates the caller's `productId` against its own inventory, but completion consumes lots where `productId === 'lime'` and applies the lime pH ceiling regardless of product.
- Modules/files: registry-work-order-lime.ts booking; crop-operations.ts#lime consumption.
- Representative findings: `agent-readiness-v6/nitrogen-mrtn-steward-farmer#N29-R10` - lime completion consumes `lime` lots while booking validates the caller's product.
- Fix sketch: Persist `productId` in the `lime_soil` effect and consume that product's lots at completion; resolve the pH ceiling from the product's amendment profile.
- Acceptance: a non-lime amendment consumes its matching lots and the pH delta uses its neutralising value. Negative: a lime order consumes lime lots exactly as today.
- Priority: P3 - narrow path; may throw rather than mint.

### K17. Identical strip trials can be started repeatedly (L1; 1 finding in 1 audit)
- Root cause: `run_strip_trial` has no duplicate guard (id is `TRIAL-<year>-<day>-<n>`), so the same field/crop/variety comparison can be bought repeatedly and the draws pooled.
- Modules/files: info-economy.ts `run_strip_trial` handler.
- Representative findings: `agent-readiness-v6/paid-information-portfolio-farmer#INF-02` - identical strip trials can be started repeatedly.
- Fix sketch: Refuse a new trial while a running or completed trial with the same field/crop/variety pair exists unless abandoned, returning the existing trial id.
- Acceptance: a duplicate request returns `ALREADY_RUNNING` and charges nothing. Negative: a trial comparing a different variety pair still starts.
- Priority: P3 - bounded by cash, hours and `MAX_STRIP_TRIALS`.

### K18. Calendar-fallback pollination contracts reserve colonies but cannot deliver (L1; 1 finding in 1 audit)
- Root cause: a calendar nectar-season offer carries no `fieldId`, so `manageApiaryContracts` stamps no seam while settlement delivery requires `seam?.fieldId` and a flowering stand; the reserved colonies are still excluded from the honey pool.
- Modules/files: registry-apiary-contracts.ts#pollinationOffers, #manageApiaryContracts; bees.ts#createApiarySystem, #activePollinationContractColonyIds.
- Representative findings: `agent-readiness-v6/pollination-service-apiary-farmer#PS-01` - calendar-fallback contract reserves colonies but cannot record delivery.
- Fix sketch: Require and validate a `fieldId` on accept (or refuse `FIELD_REQUIRED` with `enablingTool: 'manage_bees action=place'`) and stamp the seams before reserving; publish the delivery prerequisite in the offer.
- Acceptance: accepting a calendar offer with a field id stamps the seam and `bloomOverlapDays` can become positive. Negative: accepting without a field either refuses before reserving or settles exactly at the booking-fee share, and the honey-pool exclusion window matches the contract window.
- Priority: P3 - hidden prerequisite, booking-fee share still settles.

### K19. Establishment occupancy guard is weaker than the pond guard (L1; 1 finding in 1 audit)
- Root cause: `establishBlock` refuses pond, annual stand, enterprise use and energy use but not a live intercrop, pasture acres or a protected structure, while `fishPondFieldBuildBlock` checks all three.
- Modules/files: perennial-blocks.ts#establishBlock; animal-enterprises.ts#fishPondFieldBuildBlock.
- Representative findings: `agent-readiness-v6/perennial-orchard-vineyard-farmer#PB-02` - establishment occupancy guard is weaker than the pond guard.
- Fix sketch: Reuse the same field-occupancy predicate (or add the three checks) and return `FIELD_OCCUPIED` with an enabling tool.
- Acceptance: establishing on a field with a live intercrop or greenhouse is refused with a named enabling tool. Negative: a clean field still establishes and annual planting still refuses the block field.
- Priority: P3 - edge case; no economic exploit shown.

### K20. Complaints are not durable records, and drift risk ignores the buffer (L2; 2 findings across 1 audit)
- Root cause: farm- and Night-filed complaints persist only an integer counter with no addressable id, and `driftComplaintRisk` does not take buffer distance into account, so the published risk is identical with or without mitigation (the label gate enforces the buffer separately).
- Modules/files: community.ts#recordNeighbourComplaint, #driftComplaintRisk; registry/community.ts#file_complaint; `get_drift_risk`.
- Representative findings: `agent-readiness-v6/neighbour-standing-complaint-farmer#F112-02` - complaints are a counter, not durable per-complaint records; `agent-readiness-v6/neighbour-standing-complaint-farmer#F112-03` - drift risk ignores the spray buffer distance.
- Fix sketch: Append a bounded `ComplaintRecord {id, neighbourId, kind, magnitude, day, yearIndex, source}` and let `respond_to_complaint` resolve record ids; thread buffer distance into `driftComplaintRisk` or state explicitly that buffer compliance is a label-gate input only.
- Acceptance: two filings append two records with distinct ids and the counter equals the record count; a larger compliant buffer lowers the reported risk. Negative: a replayed filing with the same source key does not append a second record or double-debit standing; with no neighbours the risk stays 0 and unknown wind keeps 0.5 alignment.
- Priority: P3 - advisory and bookkeeping gaps; no cash effect established.

## Cross-cutting root causes
- Caller-supplied value trusted over persisted state or inventory - K3 (PA-03), K9 (N29-R2, N29-R7), K10 (F112-01, F28-A), K13 (PG-4, PG-2).
- Readout disagrees with the enforcing or settling computation - K5 (NPC-02), K8 (N29-R4, N29-R11), K12 (PG-1), K7 (PB-03), K20 (F112-03).
- Engine capability implemented but no caller or wiring - K1 (five nutrient branches), K2 (trial decision), K6 (lease subject), K11 (INS-02), K18 (calendar contract).
- Silent argument discard with no `ignoredArgs` echo - K1 (`fallPlan`), K9, K10, K13.

## Backlog overlap hints
- Nutrient recommendations and MRTN guidance - likely overlaps CORE_BACKLOG modules: agronomy, observe, field-history.
- Information economy (sensors, subscriptions, trials, VOI) - likely overlaps CORE_BACKLOG modules: info-sensors, observe.
- Non-crop insurance claims and policy lifecycle - likely overlaps CORE_BACKLOG modules: insurance, compliance-system.
- NPC competitor arena and contractor contention - likely overlaps CORE_BACKLOG modules: competitor-arena, contractor-capacity, markets.
- Negotiated lease/negotiation - likely overlaps CORE_BACKLOG modules: leases, markets.
- Pasture grazing rest, paddock records and leases - likely overlaps CORE_BACKLOG modules: housing-grazing, livestock-husbandry, leases.
- Perennial blocks and orchard horizon - likely overlaps CORE_BACKLOG modules: perennial-blocks, observe.
- Variable irrigation - likely overlaps CORE_BACKLOG modules: water-rights, agronomy.
- Complaint/community records - likely overlaps CORE_BACKLOG modules: compliance-system (no community module in the backlog).

## Context notes
- Richest audits: nitrogen-mrtn-steward (11 findings with exact line refs and a "not findings" refutation list), pasture-grazing-lease (6), perennial-orchard-vineyard (4 plus verified strengths), precision-agronomy (3).
- No audit in this chunk ran a runtime probe; every finding is source-verified only ("runtime not re-probed", "no dispatcher probe authorized"), so runtime behaviour is unconfirmed and none is a re-probed regression.
- Stale claims marked resolved and not re-reported: NSC-01 (`deliver_to_coop` passes lot/seed), F108-01, F109-02 (two `DAILY_RETURN_BPS` tables refuted), F110-01, INS-01, V28-01/V28-02, F100-01/F100-02 (`cancel_contract` prompt note stale), `nitrateCreditDecay` "not wired" refuted, MRTN registration claim resolved while credited-rate parity remains as N29-R4.
- Owner decisions needed: F17-01 is disclosed by design (`paybackBeyondHorizon`) - decide between an in-window persona path and keeping the one-year horizon; N29-R5 nitrate double-use may be intentional and needs a documented rule rather than a code change.
