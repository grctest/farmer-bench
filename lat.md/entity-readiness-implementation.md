# Entity-readiness implementation

The individual-entity audits in `entity-readiness/` drove source changes that close the state, gating and settlement gaps they identified across crops, animals, workers, equipment and contractors.

The implementation is source-verified and exercised by 102 acceptance-test files under [[tests/unit/entity-readiness]] (2,093 tests). Source-first evidence, the seven stage gates and the four evidence labels remain as defined by [[agent-readiness]]; the audits themselves are dated analyses, not runtime proof.

## Scope of the changes

Gate and authority work binds work orders to qualified machines and operators through [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]] and prices sales from persisted lot truth.

Processed livestock lots keep state-derived identity through [[src/farmbench/engine/livestock-processing.ts]], while storage, residue and traceability gates share one consumption authority in [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]]; [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] is the sales-price authority.

Consultation, lender, insurance, certification and neighbour advice now persist outcomes that downstream gates read, with standing and freshness carried in [[src/farmbench/engine/consultation.ts]] and [[src/farmbench/engine/reputation.ts]]. Crop quality, nutrient credit, storage ageing and contractor booking settlement consume persisted field and lot state rather than caller labels.

## Verification

`bun run types`, `bun run lint`, `bun run arch`, `bun run catalog` and `bun run api:check` pass, and all 102 entity-readiness test files pass together.

The full legacy suite still contains assertions written against the earlier permissive behavior; those tests need a separate update pass. Graph validation now runs through `npx lat.md@latest check`.

## Automation and energy entity fixes

The automation and energy audits now drive rule-authoritative execution, enterprise-scoped purchases, durable export metering and single-source power and weather readouts.

Capital assets run only when an enabled rule binds them: [[src/farmbench/engine/automation.ts#runNightAutomations]] resolves explicit `assetId` bindings through [[src/farmbench/engine/automation-assets.ts#assetForRule]] and skips unbound assets via [[src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules]]. `set_milking` is now a schedulable [[src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS]] kind routed to the robotic milker; its effect is a stamped milking clock, not a milk lot, and the gated `collect` path remains the milk authority.

Purchases are scoped by [[src/farmbench/engine/automation-assets.ts#scaleForAsset]] to dairy, layer or pivot enterprises and reject duplicates before cash moves. Profile labour hours and annual fees are charged on Night ticks by [[src/farmbench/engine/automation-assets.ts#automationLabourHoursForState]] and [[src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance]], with a per-asset year stamp keeping billing once-only; [[src/farmbench/engine/automation-profiles.ts#AUTOMATION_POWER_KW]] is derived from profiles instead of a mirrored table. Status tools publish the condition and reserve helpers with enabling tools while the sparse effects now disclose their indirect gates.

Export metering survives outages through [[src/farmbench/engine/power-system.ts#reportGridOutage]], and [[src/farmbench/engine/power-system.ts#settlePowerExport]] refuses settlement with `GRID_DOWN` while a live meter stays intact. `sell_power_export` is canonical with `settle_power_export` as an alias; the energy conversion tool carries a hand-written `technology` schema, and settlement uses the full [[src/farmbench/engine/diversified-enterprises.ts#ENERGY_SETTLEMENT_DAYS]] horizon with regime-adjusted weather in status.

## Equipment cross-cutting fixes

The 38 equipment audits' repeated Critical/High findings are deduplicated into one source-verified set of gates, valued writes and settlement paths, with acceptance coverage in [[tests/unit/equipfixes-gates.test.ts]], [[tests/unit/equipfixes-machinery.test.ts]], [[tests/unit/equipfixes-dairy.test.ts]] and [[tests/unit/equipfixes-settlement.test.ts]].

[[src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry]] requires a catalog-applicable `kind`, so the no-kind condition/NAV mint is closed. [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]] binds till, roll, bale, stone-pick, mulch and truck work to the bound machine's own catalog capabilities, attachment and `required_power_hp`, and refuses laid-up, leased-past-term and grain-tank-full units. [[src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder]] derives field capacity from the bound implement's catalog row (echoing caller geometry in `ignoredArgs`), requires a forage plan for bale work; a missing construct gain defaults to the published [[src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT]].

Wear and calibration consequences follow the working implement through [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] rather than only the power unit; [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] folds an overdue planter's population error into the persisted stand. [[src/farmbench/engine/machinery.ts#withRecomputedResale]] is the single condition/resale write used by cold exposure, and routine service quotes match their Night debit. Leased machines persist expiry stamps and are barred from auction, while [[src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead]] removes housing service for a storm-failed opening barn. Dairy collect requires a delivered parlor, wears it, and enforces the published [[src/farmbench/engine/dairy-operations.ts#BULK_TANK_CAPACITY_L]] cap. Provider schemas for acquisition, configuration and TMR mixing expose the arguments their handlers read.

### Equipment Medium/Low state fixes

The remaining source-verified equipment Medium/Low gaps close identity and mid-order availability holes, with acceptance coverage in [[tests/unit/midfixes-equip-state.test.ts]].

[[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] issues a lease machine id from the persisted issued-id set just as `buy_machine` does, echoing a caller-supplied `machineId` in `ignoredArgs` so a forged label cannot mint or reserve an asset identity. In [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]], a unit that crosses [[src/farmbench/engine/machinery.ts#GROUNDED_CONDITION]] mid-order pauses the active order with `MACHINE_GROUNDED` instead of silently staying bindable, and a unit whose tank runs dry pauses before accruing wear or engine hours; a fuelled, serviceable unit still progresses and wears normally.

## Cross-cutting provider and observation sweep

A later Medium/Low sweep closes the remaining provider-schema and compact-observation gaps from the entity audits.

[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] now publishes action-scoped required alternatives through the `withRequiredArgs` projection: `perform_species_chore` names its chore, `manage_predation` requires a control only for `install`, and `manage_consultation` requires specialist, topic and brief only for `request`, so status calls stay valid. [[src/farmbench/engine/observe.ts#buildObservation]] discloses each advice source's published cost, lag, accuracy and bias plus pending request dates, while [[src/farmbench/engine/observe-views.ts#buildObservationTail]] adds automation condition and generator-reserve alerts, with [[src/farmbench/engine/observe-alerts.ts#noticeEnablingTool]] mapping both automation codes to their resolving tools.

## Finance, certification and program authority fixes

Cross-entity finance, certification and program audits now bind fees, premiums, standing and settlement to persisted state rather than caller labels, with acceptance coverage in [[tests/unit/admin-fixes-certification.test.ts]], [[tests/unit/admin-fixes-programs.test.ts]] and [[tests/unit/admin-fixes-finance.test.ts]].

Certification enrolment refuses a transition that cannot finish in 365 days unless the caller explicitly confirms through [[src/farmbench/tools/registry/certification.ts#certificationToolEntries]], and [[src/farmbench/engine/certifications.ts#certificationPracticeReady]] gates welfare, grazing and habitat claims on state-derived work. [[src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated]] rejects dated records without completed field or herd work, and the nightly audit records a skipped draw instead of a false pass in [[src/farmbench/engine/certifications.ts#auditCertificationsNight]]. Premiums prorate against published enrolled acres, compare the outlet's declared certification value through [[src/farmbench/engine/certifications.ts#certificationOutletMatches]], and now apply on the forage outlet as well as spot, direct and livestock sales. Reinstated applications report their derived status in [[src/farmbench/tools/registry/compliance.ts]].

FSA acreage reports persist their filing day and the day-137 cutoff is checked by [[src/farmbench/engine/programs.ts#postFsaArcPlc]]; [[src/farmbench/tools/registry/programs.ts#programsToolEntries]] redirects generic CRP submissions to `enroll_crp` and can enforce the published signup window. CRP Night rental prices from [[src/farmbench/engine/calibrated-finance.ts#crpAnnualPaymentCents]] under the published annual cap. Credit defaults persist a rating band and lender standing through [[src/farmbench/engine/credit.ts#recordLoanDefaultConsequences]], and neighbour interactions mirror standing into one reputation authority through [[src/farmbench/tools/registry/community.ts]].

## Contractor service contract fixes

The 24 contractor packs' deduplicated Critical/High findings now bind advice, notices and settlement to persisted state, with acceptance coverage in [[tests/unit/contractfixes-consultation.test.ts]], [[tests/unit/contractfixes-insurance.test.ts]], [[tests/unit/contractfixes-info.test.ts]] and [[tests/unit/contractfixes-contractors.test.ts]].

A conflicted crop consult no longer vetoes spraying forever: [[src/farmbench/engine/consultation.ts#resolveSecondOpinion]] clears a conflict-verification hold with a non-conflicted source, while [[src/farmbench/engine/consultation.ts#applyNutritionistAdvice]] turns a resolved nutrition reply into a bounded, copper-gated ration change. Accountant replies carry a quality-graded deliverable that [[src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys]] lets the lender gate verify, and [[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]] publishes each specialist's fee, lag and band before booking.

[[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]] derives report dates from the clock, dedupes notices and consumes one prevented-planting marker per policy/event/year through [[src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey]]; [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]] refuses indemnity on an unplanted acre. [[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]] returns a real fidelity-scaled forecast for weather topics and stages bounded advice reads, and every rejection code it emits is registered through [[src/farmbench/tools/tool-codes.ts#isKnownToolCode]]. [[src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries]] makes the residue screen agent-invocable and once-only. Contractor hires require whole acres, and [[src/farmbench/engine/coop-system.ts#settleDueContractorBookings]] defers unperformed harvest/spray work and guards settlement errors instead of charging an ungated field effect.

## Workers, land and water Medium/Low follow-up

The remaining source-verified Medium/Low findings in the workers, land and water packs close a frost-settlement gate, an observation gap and a regulator double charge, with acceptance coverage in [[tests/unit/midfixes-wl-water.test.ts]] and [[tests/unit/midfixes-wl-workers-land.test.ts]].

Paid frost protection is a tender-crop decision: [[src/farmbench/engine/water-rights.ts#frostProtectionEligibility]] rejects a bare or warm field, [[src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries]] charges only an eligible arm and stamps its crop on [[src/farmbench/engine/water-operations.ts#FrostArmRecord]], and [[src/farmbench/engine/water-operations.ts#advanceWaterOpsNight]] grants a survival guard only for a still-tender crop.

[[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]] now publishes the canonical [[src/farmbench/engine/water-rights.ts#fieldWaterBudgetView]] on each `get_field_status` row, so the advisory water helper has a live observation caller.

[[src/farmbench/tools/registry/community.ts#communityToolEntries]] publishes the neighbour-applied [[src/farmbench/engine/community.ts#communityTermsMultiplier]] on `get_reputation`, so the agent reads the quote multiplier rather than the farm-wide NAV hint. [[src/farmbench/engine/reputation.ts#recordViolationReputation]] marks a violation by kind and absolute day, and [[src/farmbench/engine/reputation.ts#adjustReputation]] refuses a second negative regulator hit for the same filing, leaving one published penalty per missed obligation.
