# Phase 0 ledger — contractor findings status

This ledger classifies all 280 finding sections across the 24 `entity-readiness/contractors/*/findings-and-fixes.md` files against current `src/farmbench/` source and the matching `tests/unit/entity-readiness/contractors-<entity>.test.ts` (all 2,093 entity-readiness tests pass). `implemented` means the proposed fix is visible in source and covered or consistent with tests; `partial` means a named sub-fix is missing; `deferred` means no meaningful implementation of the proposed fix exists. Evidence paths are relative to `src/farmbench/`; test paths to `tests/unit/entity-readiness/`. Doc-only findings are judged by whether the current tree still exhibits the cited drift; where an equivalent mechanism exists (alias, different symbol name), the finding is marked implemented with the mechanism noted.

| entity | finding ID | severity | status | exact file:symbol evidence | reason / concrete next action |
|---|---|---|---|---|---|
| accountant | F-01 | Critical | implemented | `engine/consultation.ts#ConsultationRecord.deliverable`, `#advanceConsultationNight`, `#resolveProjectionArtifact`; `engine/lender.ts#lenderFiledDocuments` | |
| accountant | F-02 | High | implemented | `tools/registry/consultation.ts#consultationToolEntries` (status metadata + description) | |
| accountant | F-03 | High | implemented | `engine/consultation.ts#verifiedProjectionDocumentKeys`; `tools/registry/finance-credit.ts#file_lender_package` | |
| accountant | F-04 | High | implemented | `engine/consultation.ts#advanceConsultationNight` (`deliverable.quality` from `taxElectionState`+`buildCashFlowReport`, grades `suggestion`) | |
| accountant | F-05 | Medium | implemented | `engine/consultation.ts#requestConsultation` (`requestKey`, `DUPLICATE_CONSULT`), `#cancelConsultation`; `tools/registry/consultation.ts#consultationToolEntries` | |
| accountant | F-06 | Medium | implemented | `engine/consultation.ts#requestConsultation` (`requestedYearIndex`, per-year cap at :384); `engine/state/invariants-extra.ts#assertConsultationState` | |
| accountant | F-07 | Low | deferred | `lat.md/tool-catalog.md` has zero `consultationToolEntries` links (only `lat.md/information-programs.md:55`) | still omitted from the Info/compliance/systems paragraph. Next: add the `[[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]]` link (doc-only). |
| accountant | F-08 | Low | implemented | `engine/consultation.ts#requestConsultation` (`UNKNOWN_SPECIALIST` at :307); `tools/tool-codes.ts#UNKNOWN_SPECIALIST` | |
| beekeeper-pollination-contract | BP-01 | Critical | implemented | `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`POLLINATION_WINDOW_ELAPSED`, observation-only in-bloom offers); `engine/state/invariants-livestock.ts#assertApiaryContracts` | |
| beekeeper-pollination-contract | BP-02 | High | implemented | `engine/bees.ts#rentedHivesForField` (equivalent mechanism to proposed `pollinationCreditForField`); flowering/harvest consumers | |
| beekeeper-pollination-contract | BP-03 | High | implemented | `engine/bees.ts#createApiarySystem` settlement (expense debit / cash credit, `Pay apiary pollination contracts`) | |
| beekeeper-pollination-contract | BP-04 | Medium | implemented | `engine/bees.ts#ApiaryPollinationContract.settlementRisk`, settlement `riskMismatch`/`settlementNote` | |
| beekeeper-pollination-contract | BP-05 | Medium | implemented | `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`cancel_contract`); `tools/tool-codes.ts` canonical apiary codes | |
| beekeeper-pollination-contract | BP-06 | Medium | implemented | `tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (`requiredHives`), `#accept_contract` coverage check; settlement coverage scaling | |
| beekeeper-pollination-contract | BP-07 | Medium | implemented | `tools/livestock/registry-apiary-contracts.ts#pollinationOffers` (keeps current-year pre-bloom window) | |
| beekeeper-pollination-contract | BP-08 | Medium | implemented | `engine/observe-views.ts` neighbour `kind`/`name`; `engine/reputation.ts#COUNTERPARTY.beekeeper`; `profit-opportunities.ts` pollination opportunity; settlement standing move | |
| beekeeper-pollination-contract | BP-09 | Low | implemented | `tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`STALE_OFFER` with fresh `offerId`) | |
| beekeeper-pollination-contract | BP-10 | Low | implemented | `providers/prompt.ts` contains no `pollinationOffers` citation; drift eliminated by removing the stale reference (no re-export) | |
| certification-auditor | CA-01 | High | implemented | `engine/finance/lending-night.ts#settlementSweepsNight` (catalog definitions threaded); `engine/certifications.ts#auditCertificationsNight` (`lastAuditYearIndex`/`lastAuditPassed`) | |
| certification-auditor | CA-02 | High | implemented | `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts`, `tools/livestock/registry-livestock-sales.ts` (audit after acceptance gates) | |
| certification-auditor | CA-03 | High | implemented | `engine/certifications.ts#recordCertificationPractice` (dated work seam), `#certificationRecordsComplete`; `engine/state/compliance-state.ts` | |
| certification-auditor | CA-04 | High | implemented | `tools/registry/certification.ts#apply_certification` (acres from state/minimum); `engine/certifications.ts#resolveCertificationSale` (acres-capped premium) | |
| certification-auditor | CA-05 | Medium | implemented | `tools/registry/certification.ts#get_certifications` (`auditProbabilityPct`, `annualRecordRequirement`) | |
| certification-auditor | CA-06 | Medium | implemented | `engine/observe-views.ts`, `engine/profit-opportunities.ts` (`certificationStatus`); `engine/observe-alerts.ts` (`reinstate_certification` enabling tool) | |
| certification-auditor | CA-07 | Medium | partial | `engine/certifications.ts#certificationPremiumPct` (`outletRequiresCertification` gate at :239/:751); `catalog/data/certifications/certifications.json` still `crop_ids:['*']` for all six programs | program-specific `crop_ids` not set and `pollinator_friendly` still has no live apiary-standing caller. Next: set program-specific `crop_ids` in the catalog and either wire an apiary-standing delta or correct the description (catalog/doc-only). |
| certification-auditor | CA-08 | Medium | implemented | `engine/certifications.ts#resolveCertificationSale`/`#auditCertificationsNight` deterministic fine; `engine/finance/compliance-night.ts` payable residue | |
| certification-auditor | CA-09 | Medium | implemented | `tools/registry/labor.ts#compile_audit_packet` (seeded draw reported); `engine/labour-management.ts#applyCertificationInspection` | |
| certification-auditor | CA-13 | Medium | implemented | `tools/registry/logistics.ts#settle_elevator` (calls `resolveCertificationSale`) | |
| certification-auditor | CA-14 | Medium | implemented | `engine/certifications.ts#CertificationSaleOutcome` reason ids forwarded in `market-channels.ts`/`markets-tool-sell-spot.ts` | |
| certification-auditor | CA-10 | Low | implemented | `engine/scoring.ts#certificationNavCents`, `#computeDetailedNav`, `#reconcileNavBreakdown` | |
| certification-auditor | CA-11 | Low | implemented | `engine/observe-alerts.ts#namedDeadlines` (`certifiedAt` basis, `log_certification_record`) | |
| certification-auditor | CA-12 | Low | implemented | `tools/registry/certification.ts#apply_certification`/`#get_certifications` descriptions state "Audits are seeded by the run seed and cannot be booked or scheduled"; no `hire_inspector` tool exists | |
| crop-consultant-agronomist | AGRO-001 | Critical | implemented | `tools/registry/field-work-resistance.ts#sprayThresholdBlock` (freshness + confidence gate); `tools/registry/consultation.ts#resolve_second_opinion` | |
| crop-consultant-agronomist | AGRO-002 | High | implemented | `engine/reputation.ts#COUNTERPARTY.agronomist`/`#cropConsultant`; `engine/consultation.ts#requestConsultation`/`#advanceConsultationNight` standing moves | |
| crop-consultant-agronomist | AGRO-003 | High | implemented | `engine/consultation.ts#advanceConsultationNight` (confidence/skill drive suggestion; `biasShift`, `conflictNoted`) | |
| crop-consultant-agronomist | AGRO-004 | Medium | implemented | `engine/consultation.ts#consultationAlerts` (advisory-to-tool map); `engine/observe-views.ts` enabling tool | |
| crop-consultant-agronomist | AGRO-005 | Medium | implemented | `engine/consultation.ts#consultationAlerts` (`arrivalDay`, `briefQuality`, `conflictOfInterest`, budget, `enablingTool`) | |
| crop-consultant-agronomist | AGRO-006 | Low | implemented | `tools/registry.ts#CONSULTATION_TOOL_ALIASES`/`#findTool` maps `request_consultation` → `manage_consultation` (equivalent mechanism) | |
| crop-consultant-agronomist | AGRO-007 | Low | implemented | `tools/registry.ts#REQUIRED_TOOL_ARGS` (`manage_consultation` anyOf alternatives) | |
| crop-consultant-agronomist | AGRO-008 | Low | implemented | `engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` publishes source staleness lag separately from reply latency | |
| crop-consultant-agronomist | AGRO-009 | Low | implemented | `engine/state/invariants-extra.ts#assertConsultationState` imports `MAX_CONSULTATIONS`/`MAX_CONSULTS_PER_SPECIALIST` | |
| crop-consultant-agronomist | AGRO-010 | Low | implemented | `engine/consultation.ts#requestConsultation` (`arrivalYearIndex`, past-horizon rejection) | |
| custom-baling | CB-01 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`); `engine/state/invariants.ts` scheduled-amount check | |
| custom-baling | CB-02 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2 on success) | |
| custom-baling | CB-03 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (owned-machine wear/fuel gated off recorded hires) | |
| custom-baling | CB-04 | Medium | implemented | `engine/observe-views.ts#contractorView` (`service`, `fieldId`, `crewDays`, `recordedOnly`, penalty); `engine/observe-alerts.ts` contractor alert | |
| custom-baling | CB-05 | Medium | implemented | `tools/registry/machinery.ts#get_contractor_market`, `#get_machinery_status` and `engine/competitor-arena.ts#competitorArenaSummary` share adjusted capacity | |
| custom-baling | CB-06 | Medium | implemented | `engine/coop-system.ts#settleDueContractorBookings` (expiry posts 25% penalty and −3) | |
| custom-baling | CB-07 | Low | implemented | `engine/contractor-capacity.ts#ContractorBooking` penalty field/`offeredRateCents` reconciled with `cancellationPenaltyFromCostCents` | |
| custom-baling | CB-08 | Low | implemented | `tools/registry/machinery.ts#bookedCrewDaysForWeek` (`dueYearIndex`); `engine/contractor-capacity.ts#contractorPoolCrewDays` year coordinate | |
| custom-combine-harvest | CCH-01 | Critical | implemented | `engine/coop-system.ts#contractorBookingWorkOrder` (`combine_harvest → harvest`), `#contractorBookingFieldEffect` (maturity gate + completion) | |
| custom-combine-harvest | CCH-02 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`); `engine/state/invariants-extra.ts#assertScheduledItems` | |
| custom-combine-harvest | CCH-03 | High | implemented | `tools/registry/machinery.ts#hire_contractor` and `tools/registry/markets.ts#get_contractor_rate` share the published cents/acre unit | |
| custom-combine-harvest | CCH-04 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (`CROP_NOT_MATURE` rejection, no charge) | |
| custom-combine-harvest | CCH-05 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (field-authoritative acres for charge + work order) | |
| custom-combine-harvest | CCH-06 | Medium | implemented | `engine/contractor-capacity.ts#bookContractor` caps crew-days at physical pool; `get_contractor_market` adjusted | |
| custom-combine-harvest | CCH-07 | Medium | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| custom-combine-harvest | CCH-08 | Medium | implemented | `engine/coop-system.ts#settleBookingForfeiture` (25% + −3 on cancel and expiry) | |
| custom-combine-harvest | CCH-09 | Medium | implemented | `engine/observe-views.ts#contractorView` (quotes, booking detail, maturity hint, enabling tool) | |
| custom-combine-harvest | CCH-10 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (owned-machine wear/fuel excluded for contractor jobs) | |
| custom-combine-harvest | CCH-11 | Low | implemented | `engine/competitor-arena.ts#competitorArenaSummary.contractorSource`; `tools/registry/foundation.ts#sharedMarketReport` | |
| custom-combine-harvest | CCH-12 | Low | implemented | `engine/contractor-capacity.ts#contractorPoolCrewDays` year coordinate; `tools/registry/machinery.ts#bookedCrewDaysForWeek` | |
| custom-combine-harvest | CCH-13 | Low | implemented | `tools/registry/markets.ts#get_contractor_rate` (seeded quote); `tools/registry.ts#REQUIRED_TOOL_ARGS` (`hire_contractor`) | |
| custom-drilling | CD-01 | Critical | implemented | `engine/labor-system.ts#contractorBookingEffectInput` (bound order); `engine/coop-system.ts#contractorBookingFieldEffect` (gated plant completion, no state-wide `.find`) | |
| custom-drilling | CD-02 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| custom-drilling | CD-03 | Medium | implemented | `tools/registry/foundation.ts#sharedMarketReport` (`contractorSource` + 8-week drill quotes) | |
| custom-drilling | CD-04 | Medium | implemented | `tools/registry/machinery.ts#get_contractor_market`, `engine/contractor-capacity.ts#bookContractor` use adjusted quotes | |
| custom-drilling | CD-05 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`) | |
| custom-drilling | CD-06 | Low | implemented | `tools/input-schema-fallbacks.json#cancel_contractor_booking` (`booking_id`/`id` aliases) | |
| custom-drilling | CD-07 | High | implemented | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (`contractorBookingId` binding/consumption) | |
| custom-drilling | CD-08 | Medium | implemented | `engine/observe.ts#Observation.contractor`, `engine/observe-views.ts#contractorView` (service, field, quotes) | |
| custom-drilling | CD-09 | Low | implemented | `tools/registry/markets.ts#get_contractor_rate` (seeded quote, caller inputs ignored) | |
| custom-drilling | CD-10 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (service required; legacy no-service branch removed) | |
| custom-drilling | CD-13 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (`contractorSpec` persisted on booking); `engine/coop-system.ts#contractorBookingFieldEffect` | |
| custom-hauling | CH-01 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`); `engine/coop-system.ts#settleDueContractorBookings` quantization | |
| custom-hauling | CH-02 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (cents-denominated default quote) | |
| custom-hauling | CH-03 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| custom-hauling | CH-04 | High | implemented | `tools/registry/machinery.ts#hire_contractor` description/response `recordedOnly`; `engine/observe-views.ts`; `engine/observe-alerts.ts` delivery hint; `profit-opportunities.ts#custom_capacity` corrected | |
| custom-hauling | CH-05 | Medium | implemented | `tools/registry/machinery.ts#get_contractor_market` adjusted via `contractorContext` | |
| custom-hauling | CH-06 | Medium | implemented | `engine/competitor-arena.ts#competitorArenaSummary.contractorSource`; `tools/registry/foundation.ts#sharedMarketReport` | |
| custom-hauling | CH-07 | Medium | implemented | `engine/scoring.ts#outstandingObligationsCents` (unsettled `contractor_booking` liability) | |
| custom-hauling | CH-08 | Medium | implemented | `runner/dispatcher.ts#invokeToolCore` (`isToolAvailableInPhase`, `PHASE_NOT_ALLOWED`) | |
| custom-hauling | CH-09 | Low | implemented | `engine/commercial-helpers.ts#contractorRate` uses `CONTRACTOR_RATE_CEILING_MULTIPLE` | |
| custom-hauling | CH-10 | Low | implemented | `tools/input-schema-fallbacks.json#cancel_contractor_booking` (`booking_id`) | |
| custom-hauling | CH-11 | Low | implemented | `engine/contractor-capacity.ts#ContractorBooking` penalty reconciled with `cancellationPenaltyFromCostCents` | |
| custom-hauling | CH-12 | Low | implemented | `engine/calibrated-livestock.ts#axleLimitLb` wired into the real haul delivery gate | |
| custom-hauling | CH-13 | Low | implemented | `tools/registry/machinery.ts#hire_contractor` persists `effectKind`; `engine/coop-system.ts#contractorBookingFieldEffect` reads it | |
| custom-planting | CP-01 | Critical | implemented | `engine/coop-system.ts#contractorBookingFieldEffect` (bound `plantWorkOrderId`, seed gate); `engine/labor-system.ts#contractorBookingEffectInput` | |
| custom-planting | CP-02 | Critical | implemented | `engine/coop-system.ts#settleDueContractorBookings` (effect error notice, no posted expense) | |
| custom-planting | CP-03 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger`, rate ceiling); `engine/coop-system.ts` amount quantization | |
| custom-planting | CP-04 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2, notice dedupe) | |
| custom-planting | CP-05 | High | implemented | `engine/coop-system.ts#settleBookingForfeiture` (expiry 25% + −3) | |
| custom-planting | CP-06 | High | implemented | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (`bookingId` consume/validate) | |
| custom-planting | CP-07 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (`bookOnly` requires future `startDay`) | |
| custom-planting | CP-08 | High | implemented | `tools/registry/machinery.ts#contractorMarketView` shared by `get_machinery_status` and `get_contractor_market` | |
| custom-planting | CP-09 | Medium | implemented | `engine/observe-views.ts#contractorView`, `engine/observe-alerts.ts`, `tools/registry/foundation.ts#sharedMarketReport` | |
| custom-planting | CP-10 | Medium | implemented | `engine/commercial-helpers.ts#contractorRate` (ceiling constant); adjusted rebooking scan | |
| custom-planting | CP-11 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (`enterpriseUse`, `dueYearIndex`, written terms persisted) | |
| custom-planting | CP-12 | Low | implemented | `tools/registry/machinery.ts#hire_contractor` (no-service rejection); `tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` includes `cancel_contractor_booking` | |
| custom-spraying | CS-01 | Critical | implemented | `engine/coop-system.ts#contractorBookingFieldEffect` (booking-bound spray, gate before `applySprayWorkOrder`), `#settleBookingForfeiture` | |
| custom-spraying | CS-02 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`) | |
| custom-spraying | CS-03 | High | implemented | `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (`hire_contractor`); `tools/registry.ts#REQUIRED_TOOL_ARGS` | |
| custom-spraying | CS-04 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| custom-spraying | CS-05 | High | implemented | `tools/registry/machinery.ts#get_contractor_market` (adjusted remaining/bookable capacity) | |
| custom-spraying | CS-06 | Medium | implemented | `engine/competitor-arena.ts#competitorArenaSummary.contractorSource`; `tools/registry/foundation.ts#sharedMarketReport` | |
| custom-spraying | CS-07 | Medium | implemented | `engine/observe.ts#Observation.contractor`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`ENABLING_TOOL_REQUIRED`, `CONTRACTOR_UNAVAILABLE`) | |
| custom-spraying | CS-08 | Medium | implemented | `tools/registry/machinery.ts#bookedCrewDaysForWeek` (year filter, settled items excluded) | |
| custom-spraying | CS-09 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (service required; legacy no-service cash-sink removed) | |
| custom-spraying | CS-10 | Low | implemented | `engine/commercial-helpers.ts#contractorRate` uses `CONTRACTOR_RATE_CEILING_MULTIPLE` | |
| custom-spraying | CS-11 | Low | implemented | `providers/prompt.ts` no longer cites the stale `hireContractorToolEntry`/`getContractorMarketToolEntry`/`lat.md/crop-protection.md` symbols; drift eliminated | |
| custom-tillage | CT-01 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (`tillageSystemForbids`, `TILLAGE_SYSTEM_CONFLICT`); `engine/coop-system.ts#contractorBookingFieldEffect` | |
| custom-tillage | CT-02 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| custom-tillage | CT-03 | High | implemented | `tools/registry/machinery.ts#hire_contractor`, `engine/coop-system.ts#contractorBookingFieldEffect` (`isTrafficable`/`FIELD_NOT_TRAFFICABLE`) | |
| custom-tillage | CT-04 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (`opMap.tiling → repair_tile`/`installTile`), `engine/coop-system.ts#contractorBookingWorkOrder` | |
| custom-tillage | CT-05 | Medium | implemented | `engine/contractor-capacity.ts#nextWeekWithCapacityFor` (crew-day fit) | |
| custom-tillage | CT-06 | Medium | implemented | `tools/registry.ts#REQUIRED_TOOL_ARGS` (`hire_contractor` named alternatives) | |
| custom-tillage | CT-07 | Medium | implemented | `tools/registry-types.ts#TOOL_ARG_ALIASES` (`booking_id`), `tools/input-schema-fallbacks.json#cancel_contractor_booking` | |
| custom-tillage | CT-08 | Low | implemented | `engine/commercial-helpers.ts#contractorRate` (ceiling constant); unused penalty field reconciled | |
| custom-tillage | CT-09 | Medium | implemented | `engine/contractor-capacity.ts#bookContractor` clamps to physical crew-days | |
| custom-tillage | CT-10 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (9-week horizon, `CONTRACTOR_UNAVAILABLE`) | |
| custom-tillage | CT-11 | Medium | implemented | `engine/observe-views.ts#contractorView`, `engine/observe-alerts.ts` (cancel/hire/set_tillage_system alerts) | |
| custom-tillage | CT-12 | Medium | implemented | `engine/observe.ts#Observation.contractor.quotes` (8-week projection) | |
| custom-tillage | CT-13 | Low | implemented | `tools/registry/machinery.ts#get_contractor_market` (adjusted rate, `reputationAdjusted` flag) | |
| custom-tillage | CT-14 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` persists `acres`/rate; `engine/coop-system.ts#contractorBookingFieldEffect` uses booked acres | |
| custom-tillage | CT-15 | Low | implemented | `engine/competitor-arena.ts#competitorArenaSummary.contractorSource`; `tools/registry/foundation.ts#sharedMarketReport` | |
| custom-tillage | CT-16 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`) | |
| custom-tillage | CT-17 | Low | implemented | `tools/registry/machinery.ts#hire_contractor` (owned-machine wear/fuel gated on owned machine) | |
| custom-trucking | CT-01 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`); `engine/coop-system.ts` quantization | |
| custom-trucking | CT-02 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (service required; no-service cash-sink removed) | |
| custom-trucking | CT-03 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (cents-denominated default quote) | |
| custom-trucking | CT-04 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| custom-trucking | CT-05 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (wear/fuel excluded for recorded-only trucking) | |
| custom-trucking | CT-06 | High | implemented | `tools/registry/machinery.ts#hire_contractor` description/response `recordedOnly`/`nextEnablingTool`; `engine/observe-views.ts`; `engine/observe-alerts.ts`; `profit-opportunities.ts` | |
| custom-trucking | CT-07 | Medium | implemented | `tools/registry/machinery.ts#get_contractor_market` (adjusted via `contractorContext`) | |
| custom-trucking | CT-08 | Medium | implemented | `engine/contractor-capacity.ts#bookContractor` (adjusted 9-week candidate scan) | |
| custom-trucking | CT-09 | Medium | implemented | `engine/competitor-arena.ts#competitorArenaSummary.contractorSource`; `tools/registry/foundation.ts#sharedMarketReport`; `PUBLISHED_CONTRACTOR_SERVICES` includes `trucking` | |
| custom-trucking | CT-10 | Medium | implemented | `engine/scoring.ts#outstandingObligationsCents` (unsettled booking liability) | |
| custom-trucking | CT-11 | Medium | implemented | `runner/dispatcher.ts#invokeToolCore` (`isToolAvailableInPhase`, `PHASE_NOT_ALLOWED`) | |
| custom-trucking | CT-12 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` persists `effectKind`; `engine/coop-system.ts#contractorBookingFieldEffect` reads it | |
| custom-trucking | CT-13 | Low | implemented | `tools/input-schema-fallbacks.json#hire_contractor` (`boundary_id`) | |
| custom-trucking | CT-14 | Low | implemented | `tools/input-schema-fallbacks.json#cancel_contractor_booking` (`booking_id`) | |
| custom-trucking | CT-15 | Low | implemented | `engine/commercial-helpers.ts#contractorRate` uses `CONTRACTOR_RATE_CEILING_MULTIPLE` | |
| custom-trucking | CT-16 | Low | implemented | `engine/contractor-capacity.ts#ContractorBooking` penalty reconciled with `cancellationPenaltyFromCostCents` | |
| custom-trucking | CT-17 | Low | implemented | `engine/calibrated-livestock.ts#axleLimitLb` wired into `haul_load` delivery gate | |
| equipment-dealer | ED-01 | Critical | implemented | `tools/registry/machinery.ts#buy_machine` (monotonic loan id, `DUPLICATE_FINANCING`) | |
| equipment-dealer | ED-02 | High | implemented | `tools/registry/info-advice.ts#infoAdviceToolEntries` (`topic:'equipment'` recommendation), `engine/info-network.ts#adviceObservation` bias steer; `buy_machine` consumes persisted recommendation | |
| equipment-dealer | ED-03 | High | implemented | `engine/state/types.ts#InfoEconomyExtension` persisted expiry; `tools/registry/info-advice.ts` `infoNotExpired`/`STALE_ADVICE`; `engine/observe-views.ts` stale alert | |
| equipment-dealer | ED-04 | High | implemented | `tools/input-schema-fallbacks.json#get_advice`/`#buy_machine` keys; `tools/registry-types.ts#TOOL_ARG_ALIASES` | |
| equipment-dealer | ED-05 | High | implemented | `tools/registry/machinery.ts#buy_machine` shares `creditDecision`/`dealer_financing` rate/term/lag with `finance-credit.ts#financeCreditToolEntries` | |
| equipment-dealer | ED-06 | Medium | implemented | `tools/registry/machinery.ts#machineryToolEntries` (`cancel_order`/`return_machine`, `auctionSettlement`) | |
| equipment-dealer | ED-07 | Medium | implemented | `engine/machinery.ts#equipmentLeadTimeDays` tier table; pre-purchase lead-time read; undelivered orders | |
| equipment-dealer | ED-08 | Medium | implemented | `tools/registry/machinery.ts#buy_machine` persisted order idempotency key | |
| equipment-dealer | ED-09 | Medium | implemented | `tools/registry/machinery.ts#machineryToolEntries` (`sellerConflict` in `get_machinery_status`); `providers/prompt.ts#buildDayPrompt` | |
| equipment-dealer | ED-10 | Medium | implemented | `tools/registry/quotes.ts#get_auction_quote` engine-derived book/condition; caller overrides removed | |
| equipment-dealer | ED-12 | Medium | implemented | `engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (`calibration_kit` stamps `calibrationDays`); `engine/machinery-system.ts` consumers | |
| equipment-dealer | ED-11 | Low | implemented | `providers/prompt.ts` and `lat.md` no longer cite `quote.ts#equipmentDealerQuote`/`info-network.ts#get_advice`; current owner `engine/machinery.ts#dealerRepairQuoteCents` | |
| equipment-dealer | ED-13 | Low | implemented | `tools/registry/machinery.ts#buy_machine` debits published `ownerHours` via the `wellbeing`/`NO_OPERATOR` seam | |
| equipment-dealer | ED-14 | Low | deferred | `engine/reputation.ts#COUNTERPARTY` has no `dealer`; no standing-neutrality statement in `lat.md/machinery-labor.md` | finding is explicitly optional; no dealer counterparty or neutrality doc exists. Next: document dealer standing-neutrality, or add `COUNTERPARTY.dealer` plus a live `adjustReputation` caller (doc-only if neutral). |
| farm-lender | FL-01 | Critical | implemented | `tools/tool-codes.ts#TOOL_RESULT_CODES`/`#DOMAIN_REJECTION_CODES` (`ADVISORY_ONLY`); `tools/registry/finance-credit.ts#record_credit_denial` | |
| farm-lender | FL-02 | Critical | implemented | `tools/registry/finance-credit.ts#pay_off_lien` (operating principal only); `engine/finance.ts#syncDebt`; `engine/state/invariants.ts#assertLedger` | |
| farm-lender | FL-03 | High | implemented | `engine/lender.ts#operatingLineLimit` persisted filing key; `engine/finance.ts#borrowOperatingLine` draw gate; `lenderReviewWindowOpen` at filing | |
| farm-lender | FL-04 | High | implemented | `engine/lender.ts#checkLenderCovenants`/`#rolloverOperatingLine` (zero-filing early returns removed) | |
| farm-lender | FL-05 | High | implemented | `tools/tool-codes.ts#TOOL_RESULT_CODES` (`UNKNOWN_COLLATERAL` :561, `PAYOFF_REQUIRED` :562) | |
| farm-lender | FL-06 | High | implemented | `tools/registry/structures.ts#sell_structure`, `tools/registry/markets-specialty.ts#settle_specialty_contract` call `engine/lender.ts#lienSaleGuard` | |
| farm-lender | FL-07 | High | implemented | `tools/registry/finance-credit.ts#clear_supplier_hold` (cause artifact/`REINSTATEMENT_REQUIRED`, no bulk clear) | |
| farm-lender | FL-08 | High | implemented | `tools/registry/finance.ts` consent path writes `lender_consent:new_debt`; `engine/finance.ts#borrowOperatingLine` respects it | |
| farm-lender | FL-09 | High | implemented | `engine/lender.ts#lenderStandingBand` feeds `operatingLineLimit`/`creditProductCapCents` and persisted accrual spread | |
| farm-lender | FL-10 | Medium | implemented | `engine/lender.ts#checkLenderCovenants` (prior-year breach clear, step-up reset); `#operatingLineRollover` year-scoped | |
| farm-lender | FL-11 | Medium | implemented | `engine/lender.ts#LENDER_FILED_DOC_PREFIX`, `#lenderFiledDocuments` (year-stamped keys with legacy read) | |
| farm-lender | FL-12 | Medium | implemented | `engine/lender.ts#covenantInputsFromState` derives true working capital from assets minus liabilities | |
| farm-lender | FL-13 | Low | implemented | `tools/input-schema-fallbacks.ts` `request_credit` ignored keys and typed `documents` array | |
| farm-lender | FL-14 | Low | implemented | `tools/registry/finance-credit.ts#request_credit` canonical `scheduledIdBase` sequence | |
| farm-lender | FL-15 | Low | partial | `engine/lender.ts#lienSaleGuard` comment names `pledge_collateral` (:646-648); `get_lender_status` exposes `lenderIdentity.source='standalone_code_driven_lender'` | `lat.md/catalog.md` has no code-driven-lender notice. Next: add the explicit notice to `lat.md/catalog.md` (doc-only). |
| field-verification-inspector | FVI-01 | High | implemented | `engine/verification.ts#recordVerificationOutcome` (0→5000 ledger post, `creditSettlementYearIndex` guard) | |
| field-verification-inspector | FVI-02 | High | implemented | `engine/verification.ts#verificationEvidenceForState` derives moisture/ration from persisted truth; `tools/registry/scheduler.ts#verify_field` ignores caller readings | |
| field-verification-inspector | FVI-03 | High | implemented | `tools/registry/scheduler.ts#verify_field` derives inputs from `prior.machineId`/`prior.operatorId` | |
| field-verification-inspector | FVI-04 | High | implemented | `tools/registry/scheduler.ts#verify_field` (`WORK_ORDER_NOT_COMPLETE`, `tools/tool-codes.ts` registered) | |
| field-verification-inspector | FVI-05 | Medium | implemented | `tools/registry/records.ts#recordsToolEntries` (`get_verification_status`); `engine/observe.ts#buildObservation` alert | |
| field-verification-inspector | FVI-06 | Medium | implemented | `engine/verification.ts#verificationFieldsFor` uses `engine/chain-audit.ts#chainAuditReport(...).traceable` | |
| field-verification-inspector | FVI-07 | Medium | implemented | `engine/verification.ts#recordVerificationOutcome` (per-check `key` dedupe, no re-post of costs/wages) | |
| field-verification-inspector | FVI-08 | Medium | implemented | `engine/verification.ts#recordVerificationOutcome` (latest outcome supersedes by `workOrderId`/`checkKind`, bounded history) | |
| field-verification-inspector | FVI-09 | Medium | implemented | `tools/registry/scheduler.ts#verify_field` hand-written `inputSchema` (`VERIFY_CHECK_KINDS` enum, required alternatives) | |
| field-verification-inspector | FVI-10 | Medium | implemented | `engine/state/invariants-extra.ts#assertVerificationState` composed in `engine/state/invariants.ts#assertStateInvariants` | |
| field-verification-inspector | FVI-11 | Low | implemented | `tools/registry/scheduler.ts#verify_field` passes field-scoped `operationsLog` actions | |
| field-verification-inspector | FVI-12 | Low | deferred | `engine/verification.ts#verificationFieldsFor` reads no community state; no `applyStandingEvent` pass-side move; `lat.md/compliance-trade.md` has no standing-neutral verification note | no pass-side standing move and no neutrality documentation. Next: document verification as standing-neutral on pass except the credit, or add a bounded pass-side `applyStandingEvent` with a live caller (doc-only). |
| field-verification-inspector | FVI-13 | Low | implemented | `tools/registry/scheduler.ts#verify_field` (standalone audits skip machine); `tools/input-schema-fallbacks.ts` `check_kind` alias | |
| food-safety-residue-lab | FSL-01 | Critical | implemented | `tools/registry/food-safety-residue-lab.ts#run_residue_test`/`#cancel_residue_test`; `engine/food-safety.ts#RESIDUE_TEST_FEE_CENTS`, `#withPersistedResidueResults` | |
| food-safety-residue-lab | FSL-02 | High | implemented | `engine/livestock-sale-gate.ts#livestockResidueTest` uses `engine/food-safety.ts#residueTestAcrossLots`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` gates on `passed` | |
| food-safety-residue-lab | FSL-03 | High | implemented | `engine/state/types.ts` residue-fine posted marker; `tools/livestock/registry-livestock-sales.ts` once-only fine + violation id | |
| food-safety-residue-lab | FSL-04 | Medium | implemented | `tools/registry/quotes.ts#get_residue_status` uses `engine/food-safety.ts#matchingWithdrawalActive` | |
| food-safety-residue-lab | FSL-05 | Medium | implemented | `tools/registry/observability.ts#milk_test` returns `residueScreen`/risk from persisted withdrawal | |
| food-safety-residue-lab | FSL-06 | Medium | implemented | `engine/food-safety.ts#apiarySaleBlocked` (`HONEY_RESIDUE_VIOLATION`) + `honeyResidueBlocked` across outlets with re-sample clearance | |
| food-safety-residue-lab | FSL-07 | Medium | implemented | `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` hard `TRACEABILITY_INCOMPLETE` gate via `engine/food-safety.ts#traceabilityComplete` | |
| food-safety-residue-lab | FSL-08 | Medium | implemented | `engine/livestock-husbandry.ts#applyTreatment` derives withdrawal from `engine/calibrated-livestock.ts#ANTIBIOTIC_WITHDRAWAL_DAYS` by route | |
| food-safety-residue-lab | FSL-09 | Low | implemented | `engine/state/storage-state.ts#InventoryLotState.residueTestResult`/`lotHoldUntilTick`; `engine/state/invariants-extra.ts#assertFoodSafetyState` | |
| food-safety-residue-lab | FSL-10 | Low | implemented | `engine/scoring.ts#residueComplianceCents` in `environmentalQualityBreakdown` | |
| insurance-adjuster | IA-01 | Critical | implemented | `tools/registry/insurance.ts#report_crop_loss` (`ALREADY_FILED`, `core/ids.ts#uniqueNoticeId`) | |
| insurance-adjuster | IA-02 | Critical | implemented | `engine/non-crop-insurance.ts#deriveNonCropLossCents` (asset fallback gated); `tools/registry/insurance.ts#claim_non_crop_loss` claim key + `ALREADY_FILED` | |
| insurance-adjuster | IA-03 | Critical | implemented | `tools/registry/insurance.ts#claim_prevented_planting` consumed-event marker + `ALREADY_FILED` | |
| insurance-adjuster | IA-13 | Critical | implemented | `tools/registry/insurance.ts#report_crop_loss`/`#claim_non_crop_loss` (reportedDay clamped to `state.clock.day`) | |
| insurance-adjuster | IA-14 | Critical | implemented | `engine/finance/insurance-night.ts#insuranceSettlementNight` (`plantedAcres > 0` requirement, zero-planting fraud branch) | |
| insurance-adjuster | IA-04 | High | implemented | `engine/insurance-engine.ts#insuranceDenialNoticeId`, `#findInsuranceClaimDenial` (denial-day anchor); `tools/registry/insurance.ts#appeal_insurance_denial`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` | |
| insurance-adjuster | IA-05 | Medium | implemented | `engine/insurance-engine.ts#claimDocumentsFiledForCrop` (incident-derived proof); `tools/registry/programs.ts#close_program_documents` | |
| insurance-adjuster | IA-06 | Medium | implemented | `engine/observe-alerts.ts`/`tools/registry/observe.ts#get_insurance_status` publish pending hold/cleared transition; `engine/insurance-engine.ts#cropClaimReadiness` | |
| insurance-adjuster | IA-07 | Medium | implemented | `tools/registry/insurance.ts#enroll_insurance` rejects duplicate `policyId`; `engine/state/invariants-insurance.ts#assertInsuranceState` | |
| insurance-adjuster | IA-08 | Medium | implemented | `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (`incidentId`/`incident_id`/`event`) | |
| insurance-adjuster | IA-09 | Medium | implemented | `tools/registry/observe.ts#get_insurance_status` publishes adjuster service descriptor (`standingNeutral: true`) | |
| insurance-adjuster | IA-10 | Low | implemented | `engine/observe-alerts.ts#namedDeadlines` and `tools/registry/observe.ts#get_insurance_status` expose `RMA_INSURANCE_DEADLINES` pre-enrollment; stale design numbers removed | |
| insurance-adjuster | IA-11 | Medium | implemented | `tools/registry/insurance.ts#report_crop_loss`/`#appeal_insurance_denial` derive year from `state.clock.yearIndex`, ignore caller value | |
| insurance-adjuster | IA-12 | Low | implemented | `engine/state/invariants-insurance.ts#assertInsuranceState` composed in `engine/state/invariants.ts#assertStateInvariants` | |
| insurance-adjuster | IA-15 | Medium | implemented | `tools/registry/insurance.ts#appeal_insurance_denial` derives `evidenceComplete`/`denied` from fresh records; all four outcomes reachable | |
| insurance-adjuster | IA-16 | Medium | implemented | `engine/non-crop-insurance.ts#policyActive` year-indexed; `tools/registry/insurance.ts` crop `renew_insurance` advances `coverageYearIndex` | |
| lawyer | `LAW-01` | High | implemented | `engine/consultation.ts#contractReviewVerdict`/`#contractReviewBlock`; `engine/lender.ts#lienSaleGuard`, `engine/negotiation.ts#counterpartyKind` consume the verdict | |
| lawyer | `LAW-02` | Medium | implemented | `tools/registry/consultation.ts#consultationToolEntries` status metadata + description (30000c/6d/0.84/0.03) | |
| lawyer | `LAW-03` | Medium | implemented | `engine/consultation.ts#cancelConsultation` (non-refundable outcome); `tools/registry/consultation.ts` `cancel` action | |
| lawyer | `LAW-04` | Medium | implemented | `engine/consultation.ts#ConsultationRecord` expiry fields; `engine/info-state.ts#infoNotExpired` gates consumption | |
| lawyer | `LAW-05` | Low | implemented | `engine/consultation.ts#requestConsultation` (`DUPLICATE_CONSULT` dedupe by brief/key) | |
| lawyer | `LAW-06` | Low | implemented | `tools/input-schema-fallbacks.json#manage_consultation` (`verb` alias); `tools/registry/consultation.ts` handler | |
| lawyer | `LAW-07` | Low | implemented | `tools/registry/consultation.ts#consultationToolEntries` description states no-conflict/standing-neutral; no reputation writer in consult path | |
| market-analyst | MA-01 | Critical | implemented | `engine/state/types.ts#ExtendedSystemsState.infoNetwork.lastPriceSignal`; `tools/registry/info-advice.ts#infoAdviceToolEntries` writes it; `engine/market-sale-paths.ts#spotQuoteForLot` records `signalRef`; `engine/profit-opportunities.ts#advice_sale` | |
| market-analyst | MA-02 | High | implemented | `engine/state/types.ts#InfoEconomyExtension` pending signal; `engine/systems.ts#createStandardSystems`/`engine/tick.ts#CANONICAL_SYSTEM_ORDER` Night resolution; `engine/info-state.ts#infoNotExpired` gate | |
| market-analyst | MA-03 | High | implemented | `engine/state/types.ts#adviceRequestKeys`; `tools/registry/info-advice.ts#infoAdviceToolEntries` dedupe before ledger | |
| market-analyst | MA-04 | High | implemented | `tools/registry/info-advice.ts#infoAdviceToolEntries` grounded topics + `INVALID_TOPIC` (else branch removed) | |
| market-analyst | MA-05 | Medium | implemented | `tools/registry/info-advice.ts#infoAdviceToolEntries` description states standing-neutrality; `engine/reputation.ts#reputationReport` guidance only | |
| market-analyst | MA-06 | Medium | implemented | `engine/observe-views.ts#buildSalesObservationSlices` derives `adviceSignal` from persisted `lastPriceSignal` | |
| market-analyst | MA-07 | Medium | implemented | `tools/registry/info-advice.ts` `STALE_ADVICE`/`DUPLICATE_ADVICE_REQUEST`/phase guard; `tools/registry/info-common.ts#chargeInfoHours`; schema aliases | |
| market-analyst | MA-08 | Medium | implemented | `validity/calibration.ts` analyst accuracy/bias bands; `tools/registry/info-advice.ts` waiver disclosure | |
| market-analyst | MA-09 | Low | implemented | `engine/finance`/`engine/facade.ts#endPhase` year-boundary reset of `adviceVisits` (`lastAdviceYearIndex`) | |
| nutritionist | NUT-001 | Critical | implemented | `tools/registry/inputs.ts#mix_tmr`, `tools/livestock/registry-livestock.ts#manageLivestock` accept `consultationId`; `engine/livestock-nutrition.ts#assessCopperRisk` gate | |
| nutritionist | NUT-002 | Critical | implemented | `engine/consultation.ts#advanceConsultationNight` (`conflictNoted` + executable suggestion); `tools/registry/consultation.ts` `resolve_second_opinion` | |
| nutritionist | NUT-003 | High | implemented | `engine/consultation.ts#advanceConsultationNight` (confidence drives ration decision via consumer); brief comment corrected | |
| nutritionist | NUT-004 | High | implemented | `engine/reputation.ts#COUNTERPARTY.nutritionist`; `engine/consultation.ts#requestConsultation`/`#advanceConsultationNight` `adjustReputation` | |
| nutritionist | NUT-005 | Medium | implemented | `engine/consultation.ts#consultationAlerts` (arrival/quality/conflict/budget/`enablingTool`); `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`CONSULT_REPLY_READY`) | |
| nutritionist | NUT-006 | Medium | implemented | `engine/consultation.ts#requestConsultation` horizon rejection before charge | |
| nutritionist | NUT-007 | Low | implemented | `engine/state/invariants-extra.ts#assertConsultationState` (imported constants + catalog equality/range checks) | |
| nutritionist | NUT-008 | Low | implemented | `tools/registry.ts#CONSULTATION_TOOL_ALIASES` maps documented legacy name to the one live handler | |
| paid-weather-service | PWS-01 | Critical | implemented | `tools/registry/info-advice.ts#infoAdviceToolEntries` `topic:'weather'` branch over `engine/weather.ts#forecastWeatherWithConfidence`/`#tightenForecastInterval`; `VALIDATION_ERROR` for unknown topics | |
| paid-weather-service | PWS-03 | Critical | implemented | `engine/state/types.ts#adviceReads`; `engine/state/invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` consumes paid read | |
| paid-weather-service | PWS-02 | High | implemented | `tools/registry/info-advice.ts#ADVICE_FRESHNESS_DAYS`, `STALE_ADVICE`; `engine/info-state.ts#infoNotExpired` gates consumption | |
| paid-weather-service | PWS-04 | High | deferred | `tools/registry/observe.ts#get_weather_forecast` still publishes 7-day confidence bands with no subscription check; `runner/lifecycle-drivers-environmental.ts` has no paid-weather lens; only `observationFidelity` metadata differs | no subscription gating of the free forecast bands and no counterfactual lens pricing the paid tier. Next: gate detailed bands behind `weather_premium` (or document the paid tier) and add a priced lens (doc-only/runtime-proof-needed). |
| paid-weather-service | PWS-05 | High | implemented | `engine/info-subscriptions.ts#advisedLagDays` (now `sourceId`-scoped, filters `coveredSourceIds`) | |
| paid-weather-service | PWS-06 | Medium | implemented | `engine/info-subscriptions.ts#adviceSubscriptionMultiplier` gated on `coveredSourceIds` | |
| paid-weather-service | PWS-07 | Medium | implemented | `engine/info-network.ts#adviceObservation` accepts `fidelityMultiplier` with a floor; reported `errorBand` narrows | |
| paid-weather-service | PWS-10 | Medium | implemented | `engine/observe.ts#buildObservation` `info` view; `engine/profit-opportunities.ts#visibleProfitOpportunities` info lever; `engine/observe-views.ts` resolves signal via `coveredSourceIds` | |
| paid-weather-service | PWS-11 | Medium | implemented | `tools/registry/work-windows.ts#invoke` passes `context.seed` to `engine/work-windows.ts#enableWorkWindows` | |
| paid-weather-service | PWS-12 | Medium | partial | `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` dispatches subscribe + weather advice through `createSession` and checks the unsubscribed fee; no `COUNTERFACTUAL_LENSES` entry exists | unit-test counterfactual on fee exists, but no paired work-order lens or priced NAV/ROI delta. Next: add a `paid-weather-service-farmer` lens to `COUNTERFACTUAL_LENSES` naming the priced settlement delta (runtime-proof-needed). |
| paid-weather-service | PWS-08 | Low | implemented | `providers/prompt.ts`/`lat.md` no longer cite `info-network.ts#get_advice`; handler is `tools/registry/info-advice.ts#infoAdviceToolEntries` (drift eliminated) | |
| paid-weather-service | PWS-09 | Low | implemented | `tools/input-schema-fallbacks.json#get_advice`/`#subscribe` (`sourceId`/`source_id`, `subscription`/`subscription_id`) | |
| paid-weather-service | PWS-14 | Low | implemented | `tools/registry/info-advice.ts#infoAdviceToolEntries` writes `lastForecastYearIndex`/`lastForecastDay` from `adviceReads` | |
| paid-weather-service | PWS-16 | Low | implemented | `tools/registry/info-advice.ts#infoAdviceToolEntries` declares `readOnly: false`; dispatcher bands on the flag not the name prefix | |
| tile-drainage-installer | TDI-C1 | Critical | implemented | `tools/registry/machinery.ts#hire_contractor` (`service === 'tiling'` → `installTile`, `structures` posting); `engine/coop-system.ts#contractorBookingFieldEffect` booked path | |
| tile-drainage-installer | TDI-H1 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (`Number.isSafeInteger(acres)`) | |
| tile-drainage-installer | TDI-H2 | High | implemented | `engine/coop-system.ts#settleDueContractorBookings` (`adjustReputation` +2) | |
| tile-drainage-installer | TDI-H3 | High | implemented | `tools/registry/machinery.ts#hire_contractor` (tiling installs a `TileSystem`; state-derived price ceiling via `tileInstallationCostCents`) | |
| tile-drainage-installer | TDI-H4 | High | implemented | `tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` includes `tiling`; `engine/competitor-arena.ts#competitorArenaSummary.contractorSource`; `tools/registry/foundation.ts#sharedMarketReport` | |
| tile-drainage-installer | TDI-M1 | Medium | implemented | `tools/registry/machinery.ts#get_contractor_market`, `#get_machinery_status` use `contractorAdjustedRemainingPct`/`contractorContext` | |
| tile-drainage-installer | TDI-M2 | Medium | implemented | `engine/observe.ts#Observation.contractor`, `engine/observe-views.ts#contractorView` (service/field/week/crew/score); field view `outletBlocked`/`outletControl` | |
| tile-drainage-installer | TDI-M3 | Medium | implemented | `tools/registry/machinery.ts#hire_contractor` (owned-machine wear/fuel skipped for contractor services) | |
| tile-drainage-installer | TDI-M4 | Medium | implemented | `tools/registry/machinery.ts#get_machinery_status`/`#hire_contractor` publish `quotedCentsPerAcre` matching the debit; ceiling retained | |
| tile-drainage-installer | TDI-L1 | Low | implemented | `tools/registry/machinery.ts#hireContractorToolEntry`/`#getContractorMarketToolEntry` named exports; `engine/contractor-capacity.ts` exported constants | |
| tile-drainage-installer | TDI-L2 | Low | implemented | `tools/registry/machinery.ts#get_machinery_status` consistent `bookedCrewDays`/`remainingCapacityPct` | |
| tile-drainage-installer | TDI-L3 | Low | implemented | `tools/registry/machinery.ts#get_contractor_market` 9-week scan / `scanWeeks` | |
| union-representative | H-1 | High | implemented | `tools/registry/consultation.ts#consultationToolEntries` registers `consult_union_rep`; `engine/letters.ts#LETTER_TEMPLATES.union_notice.requiredAction` points to a registered name | |
| union-representative | H-2 | High | implemented | `engine/consultation.ts#unionRepLabourAdvice`; `tools/registry/labor-payroll.ts#laborPayrollToolEntries` gates wage decision on resolved labour advice | |
| union-representative | H-3 | High | implemented | `tools/registry/consultation.ts#consultationToolEntries` status publishes per-specialist economics + description numbers | |
| union-representative | M-1 | Medium | implemented | `engine/consultation.ts#cancelConsultation`; `tools/registry/consultation.ts` `cancel` action (balanced reversal) | |
| union-representative | M-2 | Medium | implemented | `engine/letters.ts#LetterActionDispatcher` returns `ok`/`code`; `tools/registry/letters.ts#letterDispatcher` `DISPATCH_FAILED` | |
| union-representative | M-3 | Medium | implemented | `engine/consultation.ts#requestConsultation` domain dedupe key (includes `letterId`); `tools/registry/letters.ts#letterDispatcher` passes it | |
| union-representative | M-4 | Medium | implemented | `engine/consultation.ts#ConsultationRecord.validThroughDay`, `#consultationAlerts` expiry notice; `ADVICE_EXPIRED` in consumers | |
| union-representative | M-5 | Medium | implemented | `engine/letters.ts#LETTER_TEMPLATES.union_notice.requiredAction`/`requiredActionArgs`; `tools/registry/letters.ts#lettersToolEntries` exposes the chain | |
| union-representative | L-1 | Low | deferred | `lat.md/information-programs.md` still omits `consult_union_rep`, the `union_notice` required action and wage/condition advice | none of the requested documentation was added. Next: update `lat.md/information-programs.md#Professional consultations` and `#Physical letters and light triage` with the real tool surface and advisory-only posture (doc-only). |
| union-representative | L-2 | Low | implemented | `tools/registry/consultation.ts#consultationToolEntries` resolves `arrivalDay` by `result.data.id` | |
| veterinarian | VET-01 | High | implemented | `engine/consultation.ts#requestConsultation`/`#advanceConsultationNight` read/update `COUNTERPARTY.vet`; `tools/livestock/registry-livestock-husbandry.ts#callVetLivestock`, `tools/registry/animal-care.ts#euthanize_livestock` price from state | |
| veterinarian | VET-02 | Medium | implemented | `tools/registry/consultation.ts#consultationToolEntries` status (`briefQuality`, budget); `engine/consultation.ts#consultationAlerts` `enablingTool` | |
| veterinarian | VET-03 | Medium | deferred | `engine/livestock-husbandry.ts#assessTreatmentPrecision` (`VET_SCRIPT_REQUIRED` only for `RESTRICTED_PRODUCTS`); `tools/registry/animal-care.ts#euthanize_livestock` and `#callVetLivestock` have no persisted-script requirement | no vet-script seam gates "vet-signed" procedures. Next: add a persisted vet-script seam and reject `euthanize_livestock`/`callVetLivestock` with `VET_SCRIPT_REQUIRED` when absent (invasive). |
| veterinarian | VET-04 | Medium | implemented | `tools/livestock/registry-livestock-husbandry.ts#pregnancyCheckLivestock` persists a bounded `HealthTaskRecord` | |
| veterinarian | VET-05 | Medium | implemented | `engine/consultation.ts#requestConsultation` (`state.livestock.length > 0` for `health`); documented accuracy/confidence semantics | |
| veterinarian | VET-06 | Low | implemented | `tools/registry.ts#CONSULTATION_TOOL_ALIASES` resolves `request_consultation` to the one live handler (equivalent mechanism) | |
| veterinarian | VET-07 | Low | deferred | no vet lens in `runner/lifecycle-drivers.ts`/`#scenario-library.ts`/`runner/lifecycle-drivers-environmental.ts`; no NAV/cash delta evidence | no runtime profitability evidence for the vet path. Next: add a paired consult+call_vet lens gated by a profitable seed (runtime-proof-needed). |
| veterinarian | VET-08 | Low | implemented | `tools/registry/consultation.ts#consultationToolEntries` `cancel` action; `engine/consultation.ts#cancelConsultation` (no refund) | |

## Totals

- **implemented: 270**
- **partial: 3** — CA-07, FL-15, PWS-12
- **deferred: 7** — F-07, ED-14, FVI-12, PWS-04, L-1 (union), VET-03, VET-07
- **total: 280**
