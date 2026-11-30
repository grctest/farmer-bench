# Remediation implementation plan — entity-readiness + scenario (source code only)

Scope: actionable `src/farmbench/**` + `tests/**` tasks derived from `inventory-entity-a` (EC), `inventory-entity-b` (EB), `inventory-entity-c` (EC2), `inventory-scenario-a` (SC-A), `inventory-scenario-b` (SC-B).

Filters applied:
- Dropped every ID in `verification-pass-1.md` drop sections (Already fixed / Doc-only / Mischaracterised), including its stale-fix catches (`EB-005`, `EC2-018`, `EC2-037`, `EC2-045`, `EC2-075`, `EC2-019`).
- Dropped every ALREADY-FIXED status, every probe/evidence-only (`EC-010`, `EB-028/043/053/082/107/124/128/129`, `EC2-008/079`, persona economics `SC-A004`/`SC-B009`), every DOC-ONLY recommendation, and every "no source change" recommendation.
- Deduplicated by root cause / source symbol across inventories (e.g. `SC-A015`+`EB-001`+`SC-B020`; `SC-A017`+`SC-B012`; `EC-004`+`SC-A014` halves; `SC-A012`+`SC-B007`; `SC-A011`+`SC-B018`).

Conventions: each task owns its listed `src/` files; a file appears in at most one task per batch. Batches are ordered by dependency (foundations → gates → observations → tests). Every behavioural change keeps the existing standard-ruleset baseline byte-identical for neutral inputs; no caller price/flag may become an authority; all new refusals register a `TOOL_RESULT_CODES` code plus `enablingTool`, and all new ledger postings are once-keyed.

---

## BATCH 1 — Consultation, advice & provider plumbing (foundation)

### T01-01 — Provider-visible consultation alias and action routing
- IDs: `EB-001`, `SC-A015`, `SC-B020`.
- Files/symbols: `tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES`, `tools/registry.ts#providerVisibleTools`/`#exportToolSchemas`, `tools/livestock/apiary.ts#invokeApiaryTool`/`#apiaryToolEntries`.
- Add `request_consultation` to `consultationToolEntries` so `exportToolSchemas` enumerates it; add `cancel_contract` to the apiary routing condition and `manage_bees` description; keep `manage_consultation action=request` as canonical alias target; do not duplicate the dispatcher engine.
- Tests: `tests/consultation-alias.test.ts` (schema export + invoke routing).
- Constraints: alias must survive `findTool`; no new money/lot effect.

### T01-02 — Conflict, second-opinion and union-advice expiry gates
- IDs: `EB-004`, `EB-052`, `SC-A027`, `SC-B029`.
- Files/symbols: `engine/consultation.ts#advanceConsultationNight`, `#applyNutritionistAdvice`, `#resolveSecondOpinion`, `#unionRepLabourAdvice`, `tools/registry/field-work-resistance.ts`.
- When `specialist.conflict` and suggestion is confident treat/change_plan, require `seek_second_opinion`/`secondOpinion.cleared` before spray/ration gates accept; generalise `resolveSecondOpinion` to reconcile two persisted paid replies (retain single-source legacy); replace `Number.POSITIVE_INFINITY` expiry with `addInfoDays(arrival, STALE_ADVICE_DAYS)` bounded by horizon.
- Tests: `tests/consultation-conflict.test.ts`.
- Constraints: standard ruleset; no caller-supplied confidence.

### T01-03 — Advice signal freshness, caps and settlement bridges
- IDs: `EB-040`, `EB-042`, `EB-044`, `EB-045`, `EB-046`, `SC-A005`, `SC-B005`.
- Files/symbols: `engine/market-advice.ts#adviceSalePriceMultiplier`/`#ADVICE_SALE_PRICE_CAP_BPS`, `engine/info-advice.ts`, `engine/observe-alerts.ts`, `tools/registry-work-orders.ts`.
- Publish distinct `expiresAt`/`signalExpiry`, `standingEffect:'none'`, `capBps` and accuracy with delivered signals; stage weather topics through the pending/delivered pipeline (or label `advisoryOnly`); add topic-specific `adviceBasisLockDecision`/`adviceHtaDecision` bridges consumed by contract tools; extend work-order advice gate to storm/heat via `signalRef`.
- Tests: `tests/market-advice-settlement.test.ts`.
- Constraints: cap enforced server-side; neutral no-op preserves baseline hashes.

### T01-04 — Equipment dealer quote wiring
- IDs: `EB-023`, `EB-025`.
- Files/symbols: `engine/quote.ts#equipmentDealerQuote`, `engine/equipment-advice.ts#dealerEquipmentRecommendation`, `tools/registry/machinery.ts`, `tools/registry/machinery-auction.ts`.
- Call the shared quote from `get_advice`, `buy_machine`, repair and auction handlers; echo forged price keys in `ignoredArgs`; replace boolean new/used threshold with seeded probability `uniform(seed,'dealer',...) < bias*quality`.
- Tests: `tests/dealer-quote.test.ts`.
- Constraints: deterministic from seed; caller price never authoritative.

### T01-05 — VRA / guidance tool input schemas
- IDs: `SC-B021`.
- Files/symbols: `tools/registry/observe.ts#get_corn_mrtn_n_rate_band`, `tools/input-schema-fallbacks.ts`, `engine/soil-variable-rate.ts#applyVariableRatePrescription`, `tools/registry-work-order-lime.ts`, `engine/soil.ts`.
- Declare `schemaWithExtraArgs` admitting both `previousCropId`/`previous_crop` and `fieldId`/`field_id`; add a lime VRA branch emitting one `apply_lime` order per approved zone; wire `applyVariableRateToField` for non-lime products with `enablingTool` when unavailable.
- Tests: `tests/vra-schema.test.ts`.
- Constraints: seeds/catalog-derived rates only.

---

## BATCH 2 — Contractors, finance identity & monotonic IDs

### T02-01 — Contractor quote surface, rounding, hint and recorded-only hires
- IDs: `EB-013`, `EB-015`, `EB-016`, `EB-017`, `EB-018`, `EB-019`, `EB-021`, `EB-022`, `SC-A010`, `SC-A023`, `SC-A028`.
- Files/symbols: `engine/contractor-capacity.ts#bookContractor`/`#nextWeekWithCapacityFor`, `engine/commercial-helpers.ts#contractorRate`, `engine/machinery.ts#contractorMarketView`, `engine/observe-views.ts`, `engine/foundation.ts#sharedMarketReport`, `tools/registry/machinery/hire-contractor.ts`, `engine/coop-system.ts`, `engine/crop-haul.ts`.
- Unify weekCount to 8; `contractorRate` ceil-to-dime; validate `offeredImmediateRate` (integer >= quote) before pricing; drop `cancellationPenaltyCents` in favour of `cancellationPenaltyFromCostCents`; per-candidate context in `bookContractor`; parameterise the `drill`-hardcoded shared-market block; make all hires recorded-only (remove immediate `applyForageWorkOrderCompletion`/`applyHaulWorkOrder` calls, gate harvest on crops catalog); cap trucking distance charge once per booking.
- Tests: `tests/contractor-quote.test.ts`, `tests/contractor-hire-recorded-only.test.ts`.
- Constraints: quote surface 8 weeks everywhere; non-default-seed parity.

### T02-02 — Named lender and insurance adjuster catalog identities
- IDs: `EB-030`, `EB-036`, `SC-A022` (identity half).
- Files/symbols: `catalog/data/realism/lenders.json`, `catalog/loader.ts#loadCatalogBundle`, `tools/registry/finance.ts#get_lender`, `engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE`, `catalog/finance.ts`.
- Add a named lender catalog domain with provenance bound into the catalog hash and consumed by `get_lender`; add a named adjuster identity (contact/service area/response band); expose seeded audit schedule in `get_certifications` as the no-tool alternative.
- Tests: `tests/provider-catalog.test.ts`.
- Constraints: catalog hash changes must be reviewed; no caller-supplied identity.

### T02-03 — Monotonic IDs and domain record caps
- IDs: `SC-B010`.
- Files/symbols: `engine/automation-assets.ts`, `engine/transplants.ts#raiseTransplants`, `tools/registry/housing.ts`, `engine/housing.ts`, `engine/routine-husbandry.ts`, `engine/owner-lifecycle.ts`.
- Replace array-length ids with monotonic high-water counters; include `yearIndex`/`herdId` in procedure ids; return domain `RECORD_CAP_EXCEEDED` before mutation instead of throwing `TypeError`.
- Tests: `tests/entity-ids.test.ts`.
- Constraints: no platform/date-derived ids.

### T02-04 — Scheduler capacity, verify_field and labour ramp
- IDs: `EB-032`, `EB-079`.
- Files/symbols: `tools/registry/scheduler.ts#verify_field`, `engine/task-assignments.ts`, `engine/scheduler/capacity.ts#capacityResourcesForState`, `engine/labour-ramp.ts`.
- Route `verify_field` through `activateOperationWorkOrder` requiring a qualified free machine/operator; make capacity consume `ramp*clarity` from persisted instruction quality.
- Tests: `tests/scheduler-capacity.test.ts`.
- Constraints: standard ruleset; deterministic seed.

### T02-05 — Storage bin-prep and spoilage stamps
- IDs: `SC-A002` (bin-prep half).
- Files/symbols: `engine/storage-logistics.ts#binPrepSpoilageMultiplier`/`#lastBinPrepYearIndex`, `tools/registry/storage.ts`.
- Persist a once-per-year bin-prep stamp and apply the spoilage multiplier only when the stamp matches the completed year; expose the stamp in storage status.
- Tests: `tests/storage-bin-prep.test.ts`.
- Constraints: idempotent per year.

---

## BATCH 3 — Finance, credit, collateral & leases

### T03-01 — Coop capital-call deferral and observability
- IDs: `EB-102`, `EB-103`, `SC-A009` (coop half).
- Files/symbols: `engine/coop.ts#COOP_CALL_DEFERRAL_CAP`, `engine/coop-system.ts`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- Make the fourth deferral attempt non-destructive (`DEFERRAL_CAP_REACHED`) instead of auto-default; register `COOP_CAPITAL_CALL_DEFERRED`/`COOP_CALL_DEFAULT` with `enablingTool` and publish deferral count.
- Tests: `tests/coop-call.test.ts`.
- Constraints: year-wrap arithmetic preserved (EB-104 fixed).

### T03-02 — Credit status authority, availability and lag
- IDs: `EB-097`, `EB-121`, `EB-122`, `EB-123`.
- Files/symbols: `tools/registry/finance.ts`, `engine/credit.ts#creditRateBps`/`#creditProcessingLagDays`, `tools/registry/finance-credit.ts`, `engine/calibrated-finance.ts`, `tools/registry/machinery.ts`.
- Split authoritative top-level `rateBps` (from persisted rating) from `data.hypothetical`; wire the 14-day fallback disbursement or publish `advisoryOnly`; disclose `nextApplicationDay` and cross-year settlement; call `creditProductAvailable` before `creditDecision`.
- Tests: `tests/credit-authority.test.ts`.
- Constraints: caller rate/tenor in `ignoredArgs`.

### T03-03 — Lien, warehouse receipt and collateral integrity
- IDs: `EB-078`, `EB-131`, `EB-132`, `SC-A020`.
- Files/symbols: `engine/lender.ts#eligibleCollateralFromState`/`#pledgedSaleAllowed`, `engine/elevator.ts`, `tools/registry/logistics.ts`, `engine/observe.ts`, `tools/registry/markets-tool-sell-spot.ts`.
- Derive `grainWithReceiptsCents` from state-bound receipts keyed by stored lot id and reject caller-declared values; add `PledgedSaleCheck.enablingTool:'pay_off_lien'` with resolved lot id at each outlet; persist a ticket id with replay guard; add pledged-lot/advance/payoff observation slice.
- Tests: `tests/collateral-receipt.test.ts`.
- Constraints: no caller value authority.

### T03-04 — Reputation and standing pricing
- IDs: `EB-072`, `EB-076`, `EB-085`, `EB-090`, `EB-091`, `EB-092`, `SC-A029`, `SC-B005` (standing half).
- Files/symbols: `tools/registry/community.ts`, `engine/reputation.ts#reputationTermsMultiplier`/`#landlordReputationKey`, `engine/competitor-arena.ts`, `tools/registry/markets.ts`, `engine/buyer-standing.ts`, `engine/observe-views.ts`, `tools/registry/advanced-systems.ts`, `engine/finance/lending-night.ts#interestAccrualNight`.
- Use published neighbour band for co-op premium; resolve `open_negotiation` via `landlordReputationKey`; apply `processorStanding.termsMultiplier`; add processors catalog domain with per-id keys; iterate all catalog competitors in slot contention; apply lender `reputationTermsMultiplier` in interest accrual with neutral-score no-op; expose applied multiplier in observation.
- Tests: `tests/standing-pricing.test.ts`.
- Constraints: neutral score is bit-identical no-op.

### T03-05 — Lease clawback, flex rent and negotiation reopen
- IDs: `EB-086`, `EB-087`, `SC-B027`, `SC-B001` (lease half).
- Files/symbols: `engine/lease-engine.ts#applyLeaseClawback`, `engine/finance/transfers-night.ts`, `tools/registry/leases.ts`, `engine/negotiation.ts`, `engine/financial-lifecycle.ts`.
- Post full clawback to `accounts_payable` on cash shortfall; tighten trigger by restriction code+crop; derive flex rent from attributable leased-field lots for the current year; add a session-reopen action preserving negotiation id.
- Tests: `tests/lease-settlement.test.ts`.
- Constraints: current-year provenance only.

---

## BATCH 4 — Programs, certifications, ecosystem & disaster aid

### T04-01 — CRP/EQIP program authority and deadlines
- IDs: `EB-133`, `EB-134`, `EB-135`, `EB-136`, `EB-141`, `EB-142`, `EB-143`, `EC2-009`, `SC-A018`.
- Files/symbols: `engine/programs.ts#crpEnrollmentEffects`/`#evaluateExtendedProgram`, `engine/finance/transfers-night.ts#grantReceiptsNight`, `tools/registry/finance.ts#financeToolEntries`, `engine/ledger.ts#postLedgerEntry`, `engine/observe-alerts.ts`, `engine/calibrated-finance.ts`.
- Single-source calibration constant for readout and Night settlement; reject caller-declared practice cost; require state-bound preapproval artifact; add acreage-report/signup-window and catalog-parcel gates; publish `crp_paid:<year>` and once-only posting; single-source acreage deadline with day 30 only as `data.deadlineBasis`.
- Tests: `tests/programs-authority.test.ts`.
- Constraints: no caller cost/date authority.

### T04-02 — Ecosystem evidence, term and conflict
- IDs: `EB-139`, `EB-140`, `SC-A025`.
- Files/symbols: `engine/ecosystem-markets.ts#requiredActionsForPractice`/`#verifyEcosystemCreditsForYear`, `engine/soil-test.ts`, `engine/verification.ts#PracticeEvidenceRecord`, `catalog/ecosystem-markets.ts`.
- Distinct required-action set per catalog practice; per-field/per-year cross-program guard; require filed soil-test evidence for `soil_test` and label `remote_sensing` default advisory; publish actual enrollment term instead of catalog permanence.
- Tests: `tests/ecosystem-evidence.test.ts`.
- Constraints: stacking conflict authority already fixed (EB-137/138).

### T04-03 — Disaster-aid claim-derived status and recovery cap
- IDs: `EB-145`, `EB-146`.
- Files/symbols: `engine/disaster-aid.ts`, `tools/registry/programs.ts#status`.
- Compute eligible events/pool from filed claims/documents; add a per-event/field/year shared cap across aid and insurance indemnity.
- Tests: `tests/disaster-aid-cap.test.ts`.
- Constraints: `apply_grant` claim gate already fixed (EB-144).

### T04-04 — Certification audit and practice evidence
- IDs: `EB-010`, `EB-011`, `EB-149`, `EB-151`, `EB-152`, `EB-153`, `EB-154`, `EB-155`, `SC-A030`.
- Files/symbols: `engine/certifications.ts#certificationNightAuditKey`/`#recordCertificationPractice`/`#certificationPracticeReady`/`#certificationEvidenceCorroborated`/`#resolveCertificationSale`, `tools/registry/compliance.ts`, `tools/registry/certification.ts`, `engine/market-channels.ts`, `catalog/data/certifications/certifications.json`.
- Key audit marker `certification_audited:<applicationId>:<yearIndex>` with one draw at seeded day; require fieldId/herdId/kind/day/yearIndex before incrementing recordCount; pass `channel.requires_certification` string as `outletCertification`; extend pollinator readiness with low-drift/habitat predicate; require same day+year corroboration; publish annual record obligation; set `transition_years:0` for in-year programs.
- Tests: `tests/certification-audit.test.ts`.
- Constraints: premium proration/disclosure is doc-only (EB-148 dropped).

### T04-05 — Florist demand-capacity gate
- IDs: `EB-114`.
- Files/symbols: `engine/flower-enterprise.ts`, `tools/registry/diversification.ts`.
- Add bounded demand cap with a specific rejection code and unsold/cull fallback settlement; expose headroom in the flower enterprise observation.
- Tests: `tests/flower-demand.test.ts`.
- Constraints: seed-derived demand only.

---

## BATCH 5 — Crops, harvest quality & field history

### T05-01 — Harvest grade floors, tuber pollination, holding window and horizon
- IDs: `EC-002`, `EC-021`, `EC-024`, `EC-025`, `EC-020`.
- Files/symbols: `engine/harvest.ts#harvestGrade`, `engine/crop-quality.ts#grainTestWeightBand`/`#rootHoldingDays`, `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY`, `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `catalog/crops.ts`, `catalog/data/crops/winter_wheat.json`, `catalog/data/crops/potato.json`, `tools/registry-work-order-harvest.ts`, `engine/run-config.ts`.
- Replace literal 58 with per-crop band max for top grade preserving light-weight dock; remove `fs25_boosted` for root/tuber; `UNPUBLISHED_HOLDING_WINDOW` for root crops without profile; require 730-day horizon (or `year_offset:0`) for winter wheat with `OUTSIDE_HARVEST_WINDOW` in 365-day runs; add `food_grade_dry_bean` programme or remove `dry_bean` from contract-gated set.
- Tests: `tests/crop-harvest-quality.test.ts`.
- Constraints: standard ruleset unchanged for non-flower crops.

### T05-02 — Zone history consumption, dedupe helpers and invariants
- IDs: `EC-016`, `EC-018`, `EC2-002`, `EC2-003`, `EC2-004`.
- Files/symbols: `engine/field-history.ts#withFieldZoneHistories`/`#withFieldHistoryOncePerCropYear`/`#plantingRotationQuality`, `engine/crop-zone-commit.ts#writeZones`, `engine/crop-zones.ts#harvestZone`, `engine/state/invariants.ts#assertHistoryAndGradedLots`, `engine/crop-operations.ts#applyCoverTermination`.
- Consume `zoneHistoryContributions` via `withFieldZoneHistories` in the harvest commit branch; apply +2% legume predecessor credit; key cover-mix service credit to `(cropId,yearIndex,fieldId)` once per crop year; add invariant for cap 4, ascending years, no duplicate `(cropId,yearIndex)` per zone series; keep zone-less fields bit-identical.
- Tests: `tests/field-history.test.ts`.
- Constraints: no golden regeneration for standard fields.

### T05-03 — Precision input expiry, inventory and rate authority
- IDs: `EC2-016`, `EC2-017`, `EC2-028`, `EC2-029`, `EC2-030`, `EC2-022`.
- Files/symbols: `engine/soil-amendments.ts#applySoilAmendment`/`#AMENDMENT_PROFILES`, `tools/registry-work-orders.ts#createFertilizerWorkOrder`, `engine/nutrient-timing.ts#isFertilizerProductExpired`, `tools/input-schema-fallbacks.ts`, `tools/registry/inputs.ts`, `catalog/data/products/seed.json`.
- Resolve validated catalog price in amendment application; add inventory-consuming application lot with missing-inventory code; engine-owned expiry field on `InventoryLotState` derived from reserved lots and gate/remove `expiredOverride`; enforce published per-product/per-crop `RATE_ABOVE_MAX`; publish per-action schemas and mark ignored keys read-only; add plug SKUs with validated tray/cell unit.
- Tests: `tests/precision-inputs.test.ts`.
- Constraints: caller price/expiry declared in `ignoredArgs`.

### T05-04 — Pest degree-day pressure and weed-ladder catalog authority
- IDs: `EC2-015`, `EC2-066`, `EC2-001`.
- Files/symbols: `engine/pests.ts#pestDegreeDayPressure`, `engine/agronomy.ts#pestPressureComponents`, `tools/registry/field-work-advisory.ts`, `engine/application-constraints.ts#WEED_TOOL_ECONOMICS`, `tools/registry/field-work.ts#get_field_status`.
- Consume `profile.degreeDayThreshold` in `pestPressureComponents`; move weed ladder into a validated catalog row with constants as fallback; publish price-only vs hard-blocked label reasons in `get_field_status` and default compliance-critical reasons (pollinator, max-rate, uncertified RUP, inversion) to hard blocks.
- Tests: `tests/pest-weed-gates.test.ts`.
- Constraints: standard ruleset advisory mode preserved for comparability.

### T05-05 — Combine settings schema and structured ledger keys
- IDs: `SC-A014`, `SC-B015`.
- Files/symbols: `tools/input-schema-fallbacks.ts`, `tools/registry.ts`, `tools/registry/field-work.ts`, `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `engine/yield.ts#harvestedYield`, `engine/crop-plan.ts#cropPlanLedgerVariance`, `engine/agronomy.ts`, `engine/transplants.ts`, `engine/nutrient-recommendations.ts`, `engine/strip-trials.ts`.
- Add `schemaWithExtraArgs('harvest_field',...)` for cylinderConcave/fanRpm/groundSpeed/rotor/sieve args; pass full `{fieldHistory,cropId}` context to settlement; add structured `fieldId` posting tag replacing `posting.memo.includes(...)`; use dedicated order-id marker and catalog mode-of-action instead of memo substrings; persist `healthPct` on transplant batches into `planterPopulationFactor`.
- Tests: `tests/harvest-context.test.ts`.
- Constraints: no string containment for provenance.

---

## BATCH 6 — Contract gates & opt-in strict policies

### T06-01 — Fail-closed contract sale gate
- IDs: `EC-003`, `EC-004`, `EC-019`.
- Files/symbols: `engine/timing-curves.ts#CONTRACT_GATED_CROPS`/`#contractSettlementMode`, `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/crop-operations.ts#applyFieldOperationCompletion`, `engine/crop-completion-harvest.ts`, `catalog/data/markets/markets.json`.
- Add fail-closed `NO_CONTRACT` refusal keyed to persisted signed-buyer state; defer `bale_straw` `other_income` to the straw sale with a double-count guard keyed on lot income-posted stamp; remove `cover_mix` from both sellable channels and add `UNSELLABLE_CROP` on null base price.
- Tests: `tests/contract-sale-gate.test.ts`.
- Constraints: priced-fallback mode retained only where explicitly authorised.

### T06-02 — Opt-in strict gates for rotation, spray tickets, refuge and tax
- IDs: `SC-B014`, `SC-B001` (planting/tax/planting-day half).
- Files/symbols: `engine/field-history.ts#rotationAcceptance`, `tools/registry-work-order-planting.ts`, `tools/registry-work-orders.ts#createSprayWorkOrder`, `engine/spray-ticket-terms.ts#scoreSprayTicketInstruction`, `engine/scheduler/index.ts#runScheduler`, `engine/wildlife.ts#recordWildlifeObservation`, `engine/input-market.ts`, `engine/specialty-contracts.ts#seedSkuGateMet`, `tools/registry/finance-tax.ts`, `engine/crop-plan.ts`.
- Add opt-in `rotationPolicy`/`ticketPolicy` returning `ROTATION_REJECTED`/`INCOMPLETE_TICKET` with enabling hints; re-evaluate stop-rule cutoff at activation and each advance; require installed efficacious control for damage; call `seedOrderRefugeCheck` at planting activation returning `REFUGE_SHORTFALL`; recompute supported-deduction ceiling at Night; ignore caller `plantingDay` for verdict; derive compliance filing penalty from published requirements.
- Tests: `tests/strict-policy-gates.test.ts`.
- Constraints: advisory mode unchanged; fail closed only under opt-in.

### T06-03 — Water/feed outage pen-gain gate
- IDs: `EC-027`, `EC-029`.
- Files/symbols: `engine/livestock-husbandry.ts#heatIntakeFactor`, `tools/registry/species-husbandry.ts`, `engine/observe-views.ts`.
- Add `WATER_EMPTY` non-destructive refusal with `enablingTool:'manage_water_ops'` while keeping the 0.1 intake penalty; implement state-derived `penConditionGainFactor` from persisted pen condition, apply in `advanceHerdForTick` for feedlot and publish the band.
- Tests: `tests/livestock-outage-gate.test.ts`.
- Constraints: no change to heat intake constants.

---

## BATCH 7 — Livestock reproduction, dairy & apiary

### T07-01 — Dairy observation, calf quote and phase readout
- IDs: `EC-026`, `EC-028`, `EB-088`, `EC2-073`.
- Files/symbols: `engine/dairy-operations.ts#deriveMilkComponents`/`#milkSettlementMultiplier`, `engine/livestock-processing.ts#processorDeliveryAcceptance`, `engine/livestock-sale-gate.ts#cullQuoteForHerd`, `engine/livestock-ration.ts#BROILER_PHASES`, `tools/registry/quotes.ts`, `tools/registry/livestock.ts#get_herd_status`, `engine/observe-views.ts`.
- Derive `calfGrade`/`calfQuote` from persisted weight/condition/marbling EPD inputs with enabling sale tool; publish `currentPhase`/`daysToNextPhase` (21/42 boundaries unchanged); add combined parlour-crew view (milkings/tank temp/SCC/withdrawal); thread ration completeness into `deriveMilkComponents` or label volume-only.
- Tests: `tests/dairy-observation.test.ts`.
- Constraints: no engine phase-boundary change.

### T07-02 — Apiary labour, purchase codes and contract fees
- IDs: `EC-006`, `EC-031`, `EC-032`, `EB-007`, `EB-008`.
- Files/symbols: `engine/beneficials.ts#beneficialInputProductId`/`#releaseBeneficials`, `catalog/data/products*`, `tools/registry/field-work.ts#release_beneficials`, `tools/livestock/registry-livestock-bees-actions.ts#manage_bees`, `engine/apiary-quality.ts#extractionLabour`, `engine/labor-system.ts#workerAvailable`, `tools/livestock/registry-livestock-sales.ts#buyLivestock`, `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`, `engine/bees.ts#createApiarySystem`.
- Add purchasable `beneficial:*` rows; bind `workerAvailable` per bee chore returning `WORKER_UNAVAILABLE` with no cash/lot posting; return `USE_APIARY_TOOL` for `species=bees`; post once-only `feePosted` deposit at contract acceptance; apply a settlementRisk-based fee multiplier instead of notes.
- Tests: `tests/apiary-economics.test.ts`.
- Constraints: deterministic fee from catalog/state; no caller fee override.

### T07-03 — Ration completeness, copper safety and feed hazard
- IDs: `EC2-070`, `EC2-071`, `EC2-072`, `SC-B017`, `EB-096`.
- Files/symbols: `engine/livestock-ration.ts#evaluateRation`, `engine/livestock-nutrition.ts#assessCopperPoisoning`/`#applyCopperPoisoning`/`#feedHazard`, `engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `tools/registry/livestock.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/care.ts`, `engine/observe-views.ts`, `engine/emergency-response.ts#advanceIncidentsNight`.
- Add copper mg/kg + species-scope catalog fields read by `assessCopperPoisoning`; require persisted TMR components or treat label-only as 0.75 substitute; add `RATION_INCOMPLETE` reject with opt-in haircut; route `allowHazard` copper through poisoning path with 28-day withdrawal and vet cost; drive hazard table from catalog ids and normalise species ids; persist BCS/FEC/quarantine diagnostic records; dedupe incident losses per deadline.
- Tests: `tests/ration-copper-safety.test.ts`.
- Constraints: standard ruleset; no caller composition authority.

### T07-04 — Reproduction/genetics fallback arg keys
- IDs: `SC-A007`.
- Files/symbols: `tools/registry.ts#fallbackInputSchema`, `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `engine/advanced-reproduction.ts#scheduleSyncProtocol`, `engine/livestock-genetics.ts`, `engine/enabling-tool-integrity.ts`.
- Add per-tool entry with `protocolId`/`protocol_id`/`donorHerdId`/`recipientHerdId`/`recipient_id`; ensure fallback schemas admit the keys used by `scheduleSyncProtocol`.
- Tests: `tests/reproduction-schema.test.ts`.
- Constraints: no state mutation from schema change.

### T07-05 — Biosecurity notice IDs and evasion fine
- IDs: `SC-A026`.
- Files/symbols: `tools/livestock/registry-livestock-followups.ts#invoke`, `core/ids.ts#uniqueNoticeId`.
- Call `postEvasionFine` immediately when `permit.evasion` non-null (once-only map prevents double charge); emit `AVIAN_EVASION` at permit time; use `uniqueNoticeId` for movement-certificate notices.
- Tests: `tests/biosecurity-fine.test.ts`.
- Constraints: once per evasion event.

---

## BATCH 8 — Livestock sales, care, welfare & observation

### T08-01 — Sale-gate lineage and withdrawal provenance
- IDs: `EC-038`, `SC-A012`, `SC-B007`.
- Files/symbols: `engine/livestock-sale-gate.ts#livestockSaleGate`/`#cullQuoteForHerd`, `engine/food-safety.ts`, `engine/animal-enterprises.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/registry/community.ts`, `engine/livestock-nutrition.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/markets-tool-sell-spot.ts`.
- Thread persisted `sourceHerdIds`/lot identity into per-lot withdrawal predicates; return `TRACEABILITY_INCOMPLETE` when lineage absent; pass resolved lot (not productId) to `neighbourSaleBlock`; return `attributionCapped` on capped copper attribution; add `quarantine_herd` action writing bounded `quarantineUntilDay` consumed by the sale gate.
- Tests: `tests/sale-lineage.test.ts`.
- Constraints: no same-species fallback.

### T08-02 — Care stamps, welfare thresholds and operations log
- IDs: `EC-030`, `EC-037`, `SC-B018`.
- Files/symbols: `engine/care.ts#CARE_TASK_SPECS`, `engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `engine/species-husbandry.ts#perform_species_chore`, `engine/predation.ts#predationRisk`, `engine/animal-enterprises.ts#shearWool`, `engine/animal-care.ts`, `engine/herd-health-programme.ts`, `engine/livestock-welfare.ts`, `engine/operations-log.ts`, `engine/verification.ts`, `tools/registry/records.ts`, `runner/rankability.ts`, `engine/delegation.ts`.
- Add priced `pen_cleaning` routine with claim-once guard and due-work alert; delete redundant legacy `guardian_dog` control refresh; stamp `recordCareTask` before minting WOOL lots and mint saleable lots at the action publishing quantity; single-source `WELFARE_MINIMUM_STANDARD`/health score; bind `fileOperationsLog` rows to work-order id; bridge delegated review outcomes into rankability telemetry with `source:'delegation'`.
- Tests: `tests/care-welfare-evidence.test.ts`.
- Constraints: one evidence record per work order/event.

### T08-03 — Owner labour, wellbeing and off-farm income
- IDs: `EB-054`, `EB-058`, `EB-061`, `EB-062`, `EB-070`.
- Files/symbols: `engine/labor-system.ts`, `engine/labor.ts`, `engine/labour-management.ts`, `engine/wellbeing-system.ts#ownerStatusPayload`, `engine/owner-lifecycle.ts`, `engine/household-system.ts`, `engine/labour-compliance.ts#PPE_PROFILES`, `tools/registry/labor.ts`, `tools/registry/observe.ts`.
- Apply night -12 fatigue recovery to all surviving employed hands (charge exposure separately); require catalog wage bands (`CATALOG_REQUIRED`) when missing; pass `ownerLifecycle` into owner status with terminal flag; post ancillary_income/cash once per day when owner available; add `cut_gloves` PPE profile enforced in flower_cut activation.
- Tests: `tests/owner-labour.test.ts`.
- Constraints: standard ruleset; no catalog → refuse hire.

### T08-04 — Observation rows and alerts with enabling tools
- IDs: `EC-034`, `SC-B006`.
- Files/symbols: `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/poultry.ts#layerProductionFactor`, `engine/livestock-tick-helpers.ts#productUnitsPerHead`, `engine/species-husbandry.ts#SPECIES_CHORES`, `engine/strip-trials.ts`, `engine/routine-husbandry.ts`, `engine/herd-work.ts`.
- Publish `uncollectedEggs`, `layMultiplier` and `collect_eggs` enabling id, retaining `enterpriseDailyOutput` as labelled catalogue reference; expose `assessedPenaltyCents`/`lastPenaltyNight`, `stripTrialAlerts`, bounded species-chore projections, transplant requires/enabling hints, pending-expiry alerts and a labour-reserve read.
- Tests: `tests/observation-alerts.test.ts`.
- Constraints: alerts carry freshness/deadline; no new mutation.

### T08-05 — Worker skill authority from booked hours
- IDs: `EB-071`.
- Files/symbols: `engine/crop-completion.ts`, `engine/labor.ts#flowerCutHoursForAcres`/`workerSkillFactor`.
- Replace `workerSkillFactor` with a factor derived from the shared booked-hours authority so cut hours and value use one source.
- Tests: `tests/cut-hours.test.ts`.
- Constraints: flower-cut hours already fixed (EB-066/068) — retain regressions.

---

## BATCH 9 — Infrastructure, flowers, energy & processing

### T09-01 — Flower cooler build, gate, decay and recurring cost
- IDs: `EC-005`, `EC2-032`, `EC2-033`, `EC2-034`, `EC2-035`.
- Files/symbols: `tools/registry/structures.ts`, `engine/infrastructure-assets.ts#buildFlowerCoolerStructure`/#`flowerCoolingGate`, `engine/crop-completion.ts#applyFlowerHarvestCompletion`, `engine/flower-quality.ts#advanceFlowerQuality`, `engine/crop-quality.ts`, `tools/registry/market-channels.ts`, `tools/registry/storage.ts`, `engine/market-system.ts`, `engine/flower-enterprise.ts#coolerCostCents`, `engine/ledger.ts`.
- Add `flower_cooler` to `build_structure` enum and dispatch builder; require serviceable owned cooler at harvest/grade/sale with named enabling tool (`hold_flowers`); pass live linked-cooler condition/setpoints (not stamped values) into `advanceFlowerQuality` at Night with `failedStorageSpoilageFactor`; post recurring energy/handling cost via `postLedgerEntry` with unique memo.
- Tests: `tests/flower-cooler.test.ts`.
- Constraints: `COOLING_REQUIRED` code registered; no double posting.

### T09-02 — Infrastructure observation and drainage probability
- IDs: `EC2-031`, `EC2-042`.
- Files/symbols: `engine/observe-views.ts#projectInfrastructureView`, `tools/registry/infrastructure.ts#get_drainage_status`, `engine/agronomy-field-weather.ts`.
- Add `assets` projection (`id,kind,conditionPct,dueDay,failed`); pass `slopePctForField(field)` and `outletBlocked` into published `stormTileBlowoutProbability` matching the Night roll.
- Tests: `tests/infrastructure-observation.test.ts`.
- Constraints: status tool unchanged.

### T09-03 — Energy settlement, NAV and alias
- IDs: `EC-040`, `EC-041`, `EC-043`, `SC-A024`.
- Files/symbols: `tools/registry/diversification.ts#retire_enterprise`/`#sell_power_export`/`#settle_power_export`/`#energySiteStatus`, `engine/diversified-enterprises.ts#buildDigester`/`#diversifiedDecommissionLiabilityCents`/`#windResourceMultiplier`, `engine/power-system.ts#settlePowerExport`, `engine/weather.ts#REGIME_SOLAR_WIND`, `engine/state/invariants-extra.ts`.
- Stamp `round(capital × DIVERSIFIED_DECOMMISSION_SHARE)` on build and discharge once on retire; register one canonical `settle_power_export` with dispatcher alias (`ALREADY_SETTLED` preserved); add `lastSettledWindMultiplier`/`energyWindReferenceMs` to status with regime-ordering regression; book digestate value only on `applyDigestate` consumption or post matching production-cost debit.
- Tests: `tests/energy-settlement.test.ts`.
- Constraints: keep multiplier persisted/invariant-bounded.

### T09-04 — Shelf-life bonus schema admission
- IDs: `EC2-043`.
- Files/symbols: `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `tools/registry.ts#exportToolSchemas`, `tools/registry/value-added-processing.ts`.
- Add `packaged` to `process_value_added_batch` schema/hand-written schema so `PACKAGED_SHELF_LIFE_BONUS_DAYS = 7` is reachable by providers.
- Tests: `tests/shelf-life-schema.test.ts`.
- Constraints: `additionalProperties:false` preserved.

### T09-05 — Perennial provisional haircut and arena tick
- IDs: `EC2-059`, `EC2-063`.
- Files/symbols: `engine/perennial-blocks.ts#harvestBlock`/`#sellPerennialFruitLot`/`#FAST_BEARING_PERENNIAL_PROVISIONAL`, `tools/registry/perennial-blocks.ts`, `engine/competitor-arena.ts#advanceCompetitorArenaState`, `runner/competitors.ts`.
- Apply explicit provisional discount/calibration gate in `harvestBlock`, expose in `sellPerennialFruitLot` and keep `constantId` aligned with `catalog/source-register.ts`; call `advanceCompetitorArenaState` from the production tick (or register as validity-only wrapper).
- Tests: `tests/perennial-provisional.test.ts`.
- Constraints: no change to bearing gate (EC2-057 doc-only).

---

## BATCH 10 — Water, sensors, waste & logistics

### T10-01 — Active subscription pruning
- IDs: `EC2-074`.
- Files/symbols: `tools/registry/info-economy.ts#subscribe`, `engine/info-subscriptions.ts#activeSubscriptions`.
- Prune expired subscription records at purchase or count only active records against `MAX_SUBSCRIPTIONS = 12`.
- Tests: `tests/subscription-cap.test.ts`.
- Constraints: read-time filtering unchanged.

### T10-02 — Duplicate sensor and security-control installs
- IDs: `EC2-056`, `EC2-078`.
- Files/symbols: `engine/info-sensors.ts#duplicateActiveSensor`, `tools/registry/info-economy.ts#buy_sensor`, `engine/farm-security.ts#installSecurityControl`, `tools/registry/farm-security.ts`.
- Call `duplicateActiveSensor` before debit returning `DUPLICATE_SENSOR`; reject duplicate `(siteId,controlId)` with `DUPLICATE_CONTROL` and no cash posting.
- Tests: `tests/duplicate-installs.test.ts`.
- Constraints: no coverage stacking.

### T10-03 — Fuel price floor and tank overfill result
- IDs: `EC2-067`, `EC2-068`.
- Files/symbols: `engine/fuel-pricing.ts#fuelDeliveryCostCents`, `engine/machinery.ts#refuelTank`.
- Clamp/reject `dieselCentsPerL < DIESEL_PRICE_CENTS_PER_L`; return explicit `TANK_OVERFILL` result and document reserve as burn-path invariant (`fuelBurnAgainstReserve`).
- Tests: `tests/fuel-pricing.test.ts`.
- Constraints: default quote stays above floor.

### T10-04 — Manure labour, cadence and invariants
- IDs: `EC2-044`, `EC2-046`, `EC2-048`, `SC-B025`, `SC-A021`.
- Files/symbols: `engine/manure-storage.ts#turnCompost`/`#COMPOST_TURN_LABOUR_HOURS`/`#COMPOST_CURE_LABOUR_HOURS`, `tools/registry/manure-storage.ts`, `engine/state/invariants-extra.ts#assertManureStorageState`, `engine/manure-management.ts`, `engine/compliance.ts#sweepMmpDeadlines`, `tools/registry/compliance.ts`, `engine/manure-invariants.ts`, `tools/registry/perennial-blocks.ts#chargePerennialHours`, `engine/mmpCadenceView` (manure-storage).
- Gate pile/turn on owner hours and debit `labour`; post recorded `labourHours` as cost at cure; import `MAX_MANURE_FACILITIES`/`MAX_COMPOST_WINDROWS`/`MAX_MANURE_HAULS` and add feedstock reconciliation; extract one cadence helper for status/sweep/read tool and align `>`/`>=` boundary at 500/1000 AU; import `MMP_RECORD_RETENTION_YEARS`; keep `terminate_intercrop` as direct mutation with deduplicated N credit.
- Tests: `tests/manure-compliance.test.ts`.
- Constraints: standard ruleset; no thrown faults.

### T10-05 — Haul receiver capacity filtering
- IDs: `EC2-076`.
- Files/symbols: `tools/registry/logistics.ts#rankHaulDestinations`/`#remainingReceivingBu`, `engine/elevator.ts#elevatorBuyerAlternatives`.
- Filter channels where `remainingReceivingBu < quantityBu` or expose `slotFull` on each offer, keeping `SLOT_FULL` as backstop.
- Tests: `tests/haul-capacity.test.ts`.
- Constraints: `SLOT_FULL` remains authoritative.

---

## BATCH 11 — Cross-cutting codes, scouting IDs & final observations

### T11-01 — Insurance claim codes and appeal anchor
- IDs: `EB-037`, `EB-038`.
- Files/symbols: `tools/registry/insurance.ts#report_crop_loss`/`#appeal_insurance_denial`, `tools/tool-codes.ts`, `engine/insurance-engine.ts`.
- Standardise `INSURANCE_CLAIM_LATE` on notice and tool result (keep both registered during transition); pass `claimLossDay` into `insuranceAppealDecision` while retaining denial day for audit.
- Tests: `tests/insurance-claims.test.ts`.
- Constraints: published code only.

### T11-02 — Straw/cover sale double-count guard
- IDs: `EC-004` (guard half), `EC-019` (refusal half).
- Files/symbols: `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/crop-operations.ts#applyFieldOperationCompletion`, `catalog/data/markets/markets.json`.
- Book straw income only at sale, keyed on lot income-posted stamp; refuse `cover_mix` with `UNSELLABLE_CROP` on null base price; remove `cover_mix` from both channel `crop_ids`.
- Tests: `tests/byproduct-sale.test.ts`.
- Constraints: inventory-only at bale creation.

### T11-03 — Verification/rankability telemetry bridge
- IDs: `SC-A011`, `SC-B018` (telemetry half).
- Files/symbols: `engine/verification.ts`, `engine/delegation.ts#verifyTask`, `runner/rankability.ts`, `runner/conduct.ts`, `engine/commands.ts`, `engine/chain-audit.ts`.
- Map failed-critical `verifyTask`/`advanceDelegationNight` outcomes into `extendedSystems.verification.outcomes` with `source:'delegation'`; append one operations-log row per successful dispatch; keep rankability field name stable.
- Tests: `tests/verification-telemetry.test.ts`.
- Constraints: delegated review not advertised as ranking guardrail.

### T11-04 — Crop-quality contract constants
- IDs: `EC-014`.
- Files/symbols: `engine/crop-quality.ts#alfalfaStandAgeFactor`/`#potatoCureOutcome`, `engine/timing-curves.ts#PLANTING_SLOPES`/`#NON_RMA_FINAL_PLANTING_DAYS`, `engine/yield.ts#WATER_STRESS_KY.dry_bean`, `catalog/data/crops/alfalfa.json`.
- Pick one authority per published pair: alfalfa 0.08 preserving 0.65 floor, cover-mix/corn-early GDD delta bands, pumpkin 12C, potato malting band, and align `pod_fill` Ky key with `'pod set'`.
- Tests: `tests/published-constants.test.ts`.
- Constraints: no golden regeneration; align catalog and code.

### T11-05 — Zootechnical helper wiring (advisory-to-live)
- IDs: `EC-011`, `SC-B004` (residual helpers).
- Files/symbols: `engine/dairy-operations.ts#headWeightedTankTempC`, `engine/calibrated-livestock.ts#survivorsAfterDays`, `engine/livestock.ts`, `engine/nutrient-timing.ts#nitrateCreditDecay`, `engine/non-crop-insurance.ts#underwriterInspection`, `engine/sprayer-hygiene.ts`, `tools/registry/sprayer-hygiene.ts`, `engine/field-history.ts#plantingRotationQuality`.
- Wire tank temp into bulk-tank observation/settlement and survivors into cohort readout; wire nitrate decay, underwriter inspection, sprayer residue and rotation helpers into one live caller each with state-derived dedupe; drop only public re-exports, not helpers; never credit deaths from projection.
- Tests: `tests/helper-wiring.test.ts`.
- Constraints: advisory-only helpers stay non-crediting.

---

## BATCH 12 — Residual scenario clusters

### T12-01 — Beneficial per-acre price basis in result data
- IDs: `EC-044`.
- Files/symbols: `tools/registry/field-work.ts#release_beneficials`, `engine/beneficials.ts#BENEFICIAL_PROFILES.lady_beetle`.
- Add `priceBasis:'per_acre'` and `acres` to success data (1,800c/acre) without changing engine math.
- Tests: `tests/beneficial-release.test.ts`.
- Constraints: no math change.

### T12-02 — Hardcoded authority constants single-sourced
- IDs: `SC-B031`.
- Files/symbols: `engine/lender.ts#eligibleCollateralFromState`, `tools/registry/work-order-shop.ts`, `runner/competitors.ts`, `engine/competitor-arena.ts#DAILY_RETURN_BPS`, `engine/herd-health-programme.ts`, `engine/livestock-welfare.ts`, `engine/dairy-operations.ts#milkSccDiscountFactor`.
- Derive collateral from identified herds and insured growing crops from program/insurance state; persist bay-hours with build/upgrade tool and invariant bounds; export one `DAILY_RETURN_BPS` and `MILK_SCC_THRESHOLDS` authority imported by all consumers.
- Tests: `tests/authority-constants.test.ts`.
- Constraints: catalog-derived only.

### T12-03 — Crop-rotation and agronomic advisory-to-gate wiring
- IDs: `EC2-010`, `EC2-011`, `EC2-006`.
- Files/symbols: `engine/agronomy.ts#cropFullyCommittedForField`, `engine/land-enterprises.ts#croppingAcresForLandEnterprise`/`#LAND_ENTERPRISES`, `engine/zone-fanout.ts`, `engine/parcel-transfers.ts`, `tools/registry/observability.ts#get_field_status`, `engine/ledger.ts`.
- Scope per-field development/fan-out to `croppingAcresForLandEnterprise(field)` and reject oversized orders; add published `paymentDueDay` with idempotent Night posting (or keep enrollment-time booking as authority); wire `landRightsAdvisory` quotes into a priced Night assessment or label advisory in reads.
- Tests: `tests/land-enterprise-gates.test.ts`.
- Constraints: no blanket development multiplier.

---

## Deferred (counts only)

- DOC-ONLY / prompt/lat.md drift: 46 items (EC ×12, EB ×24, EC2 ×10).
- Evidence / probe-only (needs operator authorization, no source edit): 15 items (EC ×1, EB ×8, EC2 ×1 + persona economics ×5).
- ALREADY-FIXED / stale-fix catches (incl. `EB-005`, `EC2-018`, `EC2-037`, `EC2-045`, `EC2-075`, `EC2-019`): 41 items.
- Mischaracterised / informational / "no source change": 2 items (`EB-098`, `EB-157`).
- Source-verified but report-stated "no engine fix warranted" (`EC2-057`, `EC2-058`): 2 items.

## Summary

- Actionable source-code tasks: **56**, grouped into **12** ordered batches (≤5 tasks each, no `src/` file overlap within a batch).
- Covered IDs (after dedupe): EC 32, EB 78, EC2 47, SC-A 21, SC-B 23.
- Top subsystems by task count: crops/harvest/soil (10), livestock/dairy/apiary (9), finance/credit/programs/certs (11), consultation/advice/contractors (9), observation/verification (5), infrastructure/energy/processing (5), water/sensors/waste/logistics (5), cross-cutting (4).
- Every task pairs a behavioural change with at least one dedicated test file; determinism and standard-ruleset constraints are stated per task.
