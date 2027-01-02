# Tool catalog

Every agent tool belongs to a domain group; this catalog lists the groups and what they cover.

Groups keep handlers and schemas near their domain while the registry assembles one ordered view. See [[tool-domains#Registry groups]] for the assembly pattern.

Each group exports an ordered array of tool definitions that `[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]` sorts into one catalog; fractional order values let a new tool be inserted without renumbering the rest. This catalog is therefore a superset of what an agent can actually call: `[[src/farmbench/tools/registry.ts#availableToolsForState]]` subsequently filters by phase, domain prerequisites and farm state, so several entries below only appear once the relevant enterprise exists. [[tools#Agent tools#Tool registry]] documents the immutable catalog and lookup helpers.

## Observation and memory

Observation, observability, and memory tools ground the agent before acting.

[[src/farmbench/tools/registry/observe.ts#observeToolEntries]] exposes farm and document reads, including live insurance-policy, owner-wellbeing, co-op-equity and safety status, [[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]] exposes telemetry views, and [[src/farmbench/tools/registry/memory.ts#memoryToolEntries]] manages long-term notes.

`[[src/farmbench/tools/registry/observe.ts#observeToolEntries]]` starts with `get_observation` at order 0 and `get_validity_status` at order 0.5 (read-only orientation over the V1-V13 gate ids, the mandatory V1-V9/V13 subset, the conditional V10-V12 ids and strict profile, schema-rollout counts, authority liveness and catalog-provenance counts), and adds paged, read-only `get_fields`, `get_inventory`, `get_work_orders` and `get_notices` (cursor/limit capped at 200), plus `get_soil_report` (20), `get_insurance_status` (29, decoded non-crop policies and the seven-day claim hold), `get_programs` (30) and `get_safety_status` (56). The read-only `get_commit_integrity` (order 6.55, phase `*`) re-verifies every persisted ledger posting and event row against its stored digest, reconciles the latest snapshot with the normalized rows, and returns the store's `schemaVersion` against `latestSchemaVersion` (a `schemaCurrent` flag) with paginated per-row `verified` summaries with the raw and canonical state hashes, append watermarks and the append-only correction policy; `get_commit_cursor` (order 6.57, phase `*`) returns the persisted append watermarks or `null` when no store/metadata row is attached, and `get_replay_frame` (order 6.58, phase `*`) pages hash-verified replay frames or diffs two ticks; `get_financial_report` (order 6.5) accepts `includePostings` with `cursor`/`limit` to page the committed posting rows behind its totals. `[[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]]` adds `get_field_status` (1.5), `get_nav_breakdown` (6.6), `get_crop_guide` (7.5), `get_burn_thresholds` (7.7, the locked per-cell burn/spray threshold table plus per-crop N/P/K demand and trigger kg/ha), `get_drainage_risk` (1.91) and `get_erosion_status` (1.92). `respond_to_complaint` lives in the community domain and answers the water-quality complaint chain surfaced by `get_observation`. The read-only `get_drift_risk` tool (`community` domain) returns the continuous wind/direction/distance drift-complaint risk, the shared `PROCEED`/`HOLD` decision, per-crop neighbours, the water-setback gate and the neighbour distance/bearing table; it accepts `cropId`, `fieldId` and a planned `bufferM` setback while caller wind arguments are echoed as advisory-only. All are phase `'*'`, so an agent can ground itself in any window. `[[src/farmbench/tools/registry/memory.ts#memoryToolEntries]]` exposes `get_memory` (7) and `update_memory` (77), bounded by `[[src/farmbench/engine/memory.ts#MEMORY_SECTION_ENTRY_LIMIT]]` (50 entries per section), 2,000 characters per entry, 4,000 per section and scratchpad, and a 1,000-entry overwrite archive; an update deleting more than three entries or any entry referenced by an open id requires `confirmDelete`.

`[[src/farmbench/tools/registry/quotes.ts#quotesToolEntries]]` registers the read-only `get_disease_risk` (order 75.4, phase `*`): per field it publishes the persisted `infectionPressure` and `leafWetnessHours`, the crop disease profile's `actionThreshold`, the catalog-priced `economicThreshold` and payback from [[src/farmbench/engine/pests.ts#pestTreatmentDecision]], the greenhouse `diseaseFactor`, and a `treatmentBand` (`clear`/`watch`/`treat`) derived from those economics rather than fixed pressure bands. It also registers the read-only pre-sale quotes: `get_cull_quote` (order 74.7) derives cull class, lateness and price for the named `herdId` through [[src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd]] (or the species default when no herd is named), and `get_calf_quote` (order 74.71) derives the calf grade and per-head value from persisted weight, body condition, welfare and marbling EPD records through [[src/farmbench/engine/livestock-processing.ts#calfPreSaleQuote]]. Both ignore caller weight, grade and price marks, echoing them in `ignoredArgs`.

## Field and animals

Field work, work orders, housing, manure, livestock, apiary, and animal care cover production.

[[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] handles planting through harvest, [[src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries]] manages orders, and [[src/farmbench/tools/registry/housing.ts#housingToolEntries]] manages facilities. [[src/farmbench/tools/livestock/livestock.ts#livestockToolEntries]], [[src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries]], [[src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries]], [[src/farmbench/tools/registry/poultry.ts#poultryToolEntries]] and [[src/farmbench/tools/registry/predation.ts#predationToolEntries]] cover animals. Most livestock mutation tools are advertised only once a herd exists; `sell_product` is also exposed for processed goods or value-added lines/batches on a farm without livestock. [[src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries]] exposes `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` for vertebrate crop protection; [[src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries]] exposes amendment application and status. [[src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries]] adds preventive-health scheduling, diagnostics and status.

`[[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]]` spans orders 11 through 24.9: planting at 11, spray/fertilizer at 15–16.5, harvest at 18–19 and late-season work at 24.x. `[[src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries]]` owns the lifecycle verbs (activate 12, pause 13, cancel 14, resume 45), because a proposal must be bound to resources before it becomes chargeable work. The livestock-only gate in `[[src/farmbench/tools/registry.ts#availableToolsForState]]` hides eight mutation names until `hasDomain(state, 'livestock')`; the ninth, `sell_product`, also appears for processed goods or value-added lines/batches. `[[src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries]]` occupies orders 94.1–94.3 (`schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`).

### Field work and scheduling

Field-work and scheduling tools cover planting through harvest and the work-order lifecycle that binds proposals to resources.

- [[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] handles field operations and crop work orders from planting through harvest.
- [[src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries]] creates, inspects, pauses, resumes and cancels scheduled work.

### Facilities and animal care

Housing and animal-care tools publish facility capacity guides and cover husbandry duties, health decisions and life-and-death outcomes.

- [[src/farmbench/tools/registry/housing.ts#housingToolEntries]] manages herd housing, pasture moves and fence checks.
- [[src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries]] exposes `manage_manure` (order 19.1): register, status, haul/sell, pile, turn, apply, repair and dispose for physical manure storage, export and compost windrows.
- [[src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries]] covers husbandry duties, product lots, wool grading and cull decisions.

### Herds and apiary

Livestock and apiary tools inspect and manage herds, colonies and their products.

- [[src/farmbench/tools/livestock/livestock.ts#livestockToolEntries]] inspects and manages livestock herds.
- [[src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries]] covers apiary inspection, colony management and bee contracts.
- [[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] exposes the read-only `get_winter_ration` (order 24.9): per-head hay, silage, bedding, cold uplift and frozen-water readout at the current day and weather, with the enabling tools for each lever (`manage_livestock`, `manage_water_ops`, `move_herd`).

## Power and automation

Power status, outage reporting, generator fuel and standing Night automation share one operations group.

`[[src/farmbench/tools/registry/operations.ts#operationsToolEntries]]` exposes `get_automation_status` (order 78, phase `*`), `report_grid_outage` (order 79, phase `*`), `get_power_status` (order 80, phase `*`) and the automation purchase/service lifecycle (`buy_automation`, `sell_automation`, `service_automation`, orders 76–77, phase `M/A/E`). `[[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]]` exposes `refuel_generator` (order 59.99, phase `M/A/E`). `report_grid_outage` is capped per crop year by `[[src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS_PER_YEAR]]` and requires `[[src/farmbench/engine/power-system.ts#outageExtendBacked]]` for `extend: true`; `get_power_status` publishes `[[src/farmbench/engine/power-system.ts#powerContinuitySummary]]` and the generator burn policy. The enabling-tool chain is `report_grid_outage` → `get_power_status` → `buy_automation` (`generator_auto_transfer`) → `refuel_generator`, with `get_automation_status` explaining why a standing rule was skipped. `[[src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries]]` adds `open_incident`/`respond_to_incident` for the `power_outage` playbook (`start_generator`, `check_cold_chain`).

## Infrastructure

Drainage, access, storage and flood-protection assets are registered, inspected, repaired and disposed per field.

`[[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]]` spans orders 59.91–61: `register_infrastructure_asset` (59.91), `inspect_infrastructure_asset` (59.92), `repair_infrastructure_asset` (59.93), `get_infrastructure_status` (59.94, phase `*`), `dispose_infrastructure_asset` (61) and `protect_flood_assets` (60). A registered asset carries a published condition, an annual inspection due day and a recorded repair cost; a failed drainage asset blocks crop work on its field except for its own `construct` repair order, and a healthy drainage asset lifts the field service factor.

- [[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]] manages ditch, culvert, lane, field-entrance, fence, gate, well, pump, silo, bin and generator assets.

## Money and risk

Finance, credit, filings, insurance, programs, leases, and land auctions cover capital decisions.

[[src/farmbench/tools/registry/finance.ts#financeToolEntries]] and [[src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries]] handle money, including the upcoming-obligations payable wall, while [[src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries]] handles tax filings. [[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]], [[src/farmbench/tools/registry/programs.ts#programsToolEntries]], and [[src/farmbench/tools/registry/leases.ts#leasesToolEntries]] cover risk.

[[src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries]] supplies the tax-prepayment, filing and period-close slice of the finance domain; it is spread into `financeToolEntries` in [[src/farmbench/tools/registry/finance.ts]]. At order 23 `pay_estimated_tax` requires a positive safe-integer amount and enough cash, debits `prepaid_taxes`, credits `cash` and accumulates `finance.taxPrepaidCents`. At order 24 `file_tax_return` is allowed only from [[src/farmbench/engine/tax.ts#TAX_FILING_WINDOW_START_DAY]] (day 300) and once per crop year, validates the election with [[src/farmbench/engine/tax.ts#validateTaxElection]], derives income, depreciation, expensing, deductions and `taxDueCents` from [[src/farmbench/engine/tax.ts#stateDerivedTaxPosition]] at a provisional 20% rate, and assesses unsupported deductions at 25% through [[src/farmbench/engine/tax.ts#unsupportedDeductionAssessmentCents]]; it then applies prepayments, pays the net `payable` or refunds the overpayment, stamps `taxLastFiled` and writes a [[src/farmbench/engine/tax.ts#TAX_FILED_PREFIX]] application marker. Before that, [[src/farmbench/engine/tax.ts#applyPendingLandSaleGains]] recomputes and posts each unsettled land-sale capital gain via [[src/farmbench/engine/tax.ts#landSaleGainCents]] and [[src/farmbench/engine/tax.ts#postLandSaleGain]], guarded by a [[src/farmbench/engine/tax.ts#LAND_SALE_TAX_PREFIX]] marker so re-filing is a no-op. At order 25 `close_period` reports the crop-year close status: a closed year returns `ALREADY_CLOSED`, while an in-progress year is refused with `PRECONDITION_FAILED` because the ledger closes automatically at year rollover after the final Night pass through [[src/farmbench/engine/ledger.ts#closePeriod]]; orders 26 and 27 expose `get_balance_sheet` and `get_cash_flow_statement` from [[src/farmbench/engine/financial-report.ts#buildBalanceSheetReport]], [[src/farmbench/engine/financial-report.ts#buildCashFlowReport]] and [[src/farmbench/engine/financial-report.ts#buildFinancialReport]].

### Finance and credit

Ledger, lending and credit tools drive cash decisions, cooperative equity, collateral pledges and supplier holds.

- [[src/farmbench/tools/registry/finance.ts#financeToolEntries]] handles financial decisions, cooperative equity, lending and the payable wall.
- [[src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries]] adds credit products, collateral pledges and supplier holds, including `record_warehouse_receipt`, `pledge_collateral`, `pay_off_lien` and `release_lien`.

### Tax and filings

Tax prepayment, return filing and period close sit beside tax-form, benchmark and construction-review filings.

- [[src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries]] supplies tax prepayment, filing and period close.
- [[src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries]] adds tax forms, ARC benchmarks and construction reviews.

### Insurance, leases, and programs

Risk-transfer and land-access tools cover crop and asset insurance, land agreements and farm support programs.

- [[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]] creates and manages crop and asset insurance.
- [[src/farmbench/tools/registry/leases.ts#leasesToolEntries]] handles leasing and managing farm land agreements.
- [[src/farmbench/tools/registry/programs.ts#programsToolEntries]] applies to and manages farm support programs.

`[[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]]` registers the non-crop asset surface: `enroll_non_crop_policy` (order 32.1, `M/A/E`) binds a machine, equipment item or structure, caps the sum insured at replacement value and derives the rate by asset class; `inspect_non_crop_policy` (32.05, `M/A/E`) runs the annual [[src/farmbench/engine/non-crop-insurance.ts#underwriterInspection]] gate and persists `noncrop_inspection:<policy>:<year>`, applying `premiumUpliftPct`, exclusions and `renewalOffered` to renewal billing, claims and status; `renew_non_crop_policy` (32.2, `M/A/E`) is idempotent once a policy is re-enrolled in a crop year and prices the new term; `claim_non_crop_loss` (32.3, `M/A/E`) requires a state-bound incident or event with a recorded write-down, enforces the 30-day [[src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS]] notice window and the 80% [[src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT]] coinsurance requirement, and applies the per-occurrence deductible and annual aggregate cap; `get_non_crop_insurance` (32, `*`) is the read-only quote and notice-deadline surface for one required `policy_id`. Night billing in [[src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums]] applies the persisted inspection uplift and refuses an offered-false renewal.

## Markets and logistics

Markets, specialty channels, market channels, storage, logistics, and inputs move product and supply.

[[src/farmbench/tools/registry/markets.ts#marketsToolEntries]], [[src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries]], and [[src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries]] sell crops. Raw crop lots must use crop-sale channels: if a crop product reaches `sell_product`, the tool returns a validation rejection with a unit-aware `redirect` instead of an opaque `NOT_FOUND` — `['sell_spot', 'settle_elevator']` for bushel-only lots, `sell_spot`/`sell_direct` for weight-unit or root lots via [[src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor]]. `sell_product` settles livestock products and `processed_*` finished-good lots at catalog-derived prices; accepted product aliases are normalized and caller price keys are ignored. [[src/farmbench/tools/registry/storage.ts#storageToolEntries]] and [[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]] move and store, including `store_root_crop` with catalog curing/storability data, and [[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]] buys inputs.

`[[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]]` makes the elevator path engine-authoritative: `haul_load` accepts bushel lots only and requires a same-day `schedule_delivery` booking, and `settle_elevator` ignores caller `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` (echoed in `ignoredArgs`) in favour of the realized market price. The read-only `get_elevator_matrix` ranks buyers against `[[src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP]]` (5,000 bu/day) and a standing basis of `[[src/farmbench/tools/registry/logistics.ts#BUYER_BASIS_CENTS_PER_STANDING_POINT]]` (2 cents/bu per point above 70); when a lot is named it grades the destination quote through [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] and prints the same settlement lines `settle_elevator` will produce. `[[src/farmbench/tools/registry/storage.ts#storageToolEntries]]` places root lots only when a curing/storability record exists, persists only observed warm/wet/frozen `clampCondition` values (a caller-protected clamp or `frostProtection:true` is ignored; paid `manage_storage action=protect_clamp` is the only protection), derives a default `clampHoldDays` from the catalog holding window (whole days 10-30), and leaves root crops out of grain-drying fields; decay is applied at Night, not at the tool call. `[[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]]` prices from the catalog and reports `dueDay`/`etaTick` for next-morning delivery, which is why planting before delivery is a `NEEDS_INPUT_DELIVERY` rejection rather than a silent no-op.

### Competitors and the shared market

The NPC arena is a read-only market authority: scripted competitor farms contest one shared elevator and contractor pool, and the farm's own bookings are mirrored into the same slots.

- [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]] registers `get_competitors` (competitor rows with relative NAV and arena shares, plus each competitor's resolved `startingParcelIds`/`startingParcelAcres` from the parcel catalog).
- [[src/farmbench/tools/registry/foundation.ts#foundationToolEntries]] registers `get_shared_market` (shared clearing price, NPC supply and farm share) and `get_elevator_slots` (daily slots with NPC occupancy and the farm's mirrored reservation).

## Machinery and labor

Machinery, repair, auction, labor, payroll, and training tools keep capacity running.

[[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]], [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]], and [[src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries]] manage equipment. [[src/farmbench/tools/registry/labor.ts#laborToolEntries]], [[src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries]], and [[src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries]] manage people. [[src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries]] adds coaching, warnings, autonomy policy and performance readouts. [[src/farmbench/tools/registry/delegation.ts#delegationToolEntries]] adds supervisor hierarchy and task-review tools (`assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`).

`[[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]]` spans orders 43–72.5 (status 43, buy 44, sell 45, maintenance 47, lease 68, hire contractor 72), `[[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]]` adds repair at 46/46.5, and `[[src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries]]` adds list/settle/relist at 45.5–45.7; a failed reserve posts the flat failed-sale fee once at the failed settlement, and `relist_machine_auction` reopens the listing without charging it again. `[[src/farmbench/tools/registry/labor.ts#laborToolEntries]]` spans orders 47–49.87: hiring (`hire_worker`), market reads (`get_hire_market`), scheduling (`set_worker_schedule`), the tick-level reserve (`set_labour_reserve`, 49.6) and night-emergency settlement (`resolve_night_emergency`, 49.7, the three kinds at 3/4/2 h and 1.5× overtime via [[src/farmbench/engine/labour-emergency.ts#settleNightEmergency]]); `[[src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries]]` adds payroll (49.9), `[[src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries]]` training (95), and `[[src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries]]` coaching/autonomy (49.51–49.54). `[[src/farmbench/tools/registry/delegation.ts#delegationToolEntries]]` occupies 112–120.5 and keys review authority to `ORG_OWNER_ID`. `hire_contractor` is additionally gated by the run's external-labor policy in `[[src/farmbench/tools/registry.ts#availableToolsForState]]`, so it disappears when external labor is disabled even though the tool is registered. Handler detail is in [[tool-plumbing#Tool plumbing#Machinery and operations tools]].

### Machinery, repair, and auctions

Equipment tools acquire, operate, repair and fuel machinery and run auction listings through settlement and relisting.

- [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] acquires, operates, repairs and fuels machinery.
- [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]] adds dealer and yard repair-as-time plus structures.
- [[src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries]] handles auction listings, seeded settlement, reserves and relists.

### Labor, payroll, and training

People tools cover hiring and scheduling, payroll settlement with workers-comp flags, and training with certification attempts.

- [[src/farmbench/tools/registry/labor.ts#laborToolEntries]] hires, schedules and manages farm workers.
- [[src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries]] settles payroll and tracks workers-comp coverage flags.
- [[src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries]] trains workers and attempts certifications.

### Delegation and supervision

Delegation tools model the supervisor hierarchy and the delegated-task lifecycle from assignment through review and refusal.

- [[src/farmbench/tools/registry/delegation.ts#delegationToolEntries]] exposes the supervisor hierarchy, org chart, task queue and task-review verbs.

## Info, compliance, and systems

Advice, information economy, certification, compliance, documents, events, community, water, and advanced systems complete the set.

[[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]] and [[src/farmbench/tools/registry/info-value.ts#infoValueToolEntries]] sell information. [[src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries]] registers the forecast loop: `submit_forecast` persists a dated weather or price forecast with an optional p10/p90 interval and returns the calibration echo, while `get_forecast_calibration` scores submissions against recorded closes (price) or deterministic weather truth (weather) and accepts `includeErrors` for the full bounded error list. [[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]] adds the paid specialist-consult surface (vet, agronomist, nutritionist, accountant, lawyer and union rep) whose replies are advisory confidence-scored suggestions, never hidden farm truth. [[src/farmbench/tools/registry/certification.ts#certificationToolEntries]], [[src/farmbench/tools/registry/compliance.ts#complianceToolEntries]], and [[src/farmbench/tools/registry/documents.ts#documentsToolEntries]] enforce rules; [[src/farmbench/tools/registry/records.ts#recordsToolEntries]] exposes the operations logbook, and [[src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries]] adds `get_profit_levers`, a read-only list of revenue and cost-saving levers with prerequisite tools. [[src/farmbench/tools/registry/events.ts#eventsToolEntries]], [[src/farmbench/tools/registry/community.ts#communityToolEntries]], [[src/farmbench/tools/registry/water.ts#waterToolEntries]], and [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]] cover the rest. The advanced group also exposes climate history and non-scoring human-baseline records to the agent.

[[src/farmbench/tools/registry/diversification.ts#diversificationToolEntries]] adds diversified-enterprise tools (agritourism, field-to-energy conversion, digester and digestate).

[[src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries]] registers the contractor food-safety residue lab: `run_residue_test` (one paid `antibiotic-screen` or `foreign-matter` screen, replayable free and re-screenable once with `retest:true`), `cancel_residue_test` (non-destructive; a completed screen is never erased), `clear_honey_residue` (clears a colony residue flag only after a recorded disposal or a colony-scoped passing re-sample, never on a caller `verified` flag), and `dispose_residue_failed_lot` (balanced book-value write-off of a residue-failed lot).

[[src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries]] adds a read-only fragment spread into [[src/farmbench/tools/registry/observability.ts#observabilityToolEntries]]; every entry derives its answer from catalog or state truth through existing engine helpers and mutates no state. The seven published tools are `get_crop_protection_label` (label table, [[src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER]] and [[src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES]]), `recommend_lime` (per-zone t/ac that reaches the requested target inside a 4.5–8.5 `targetPh` band and 0–8 `bufferPh` band, from completed soil-test composites or the field scalar with `precisionAdvised: false` and `enablingTool: 'soil_test'`), `get_seed_population_guide` (catalog planted/final-stand guardrails), `get_food_safety_status` (herd withdrawal countdowns, lot holds, honey withdrawal and [[src/farmbench/engine/food-safety.ts#RESIDUE_TEST_FINE_CENTS]]), `assess_mineral_status` and `assess_copper_risk` (dry-run nutrition reads), and `get_lifecycle_duties` (chains, due windows, operator minutes). Five exported row builders support field-level reads: [[src/farmbench/tools/registry/w3-read-tools.ts#waterBudgetFor]] repeats the farm water budget on an irrigation row, [[src/farmbench/tools/registry/w3-read-tools.ts#establishmentBlockFor]] reports a settled crop stand with population, seed-quality and yield-potential factors, [[src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField]] returns pond status or a pre-build siting preview with water demand, [[src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor]] gives a seven-day moisture estimate from catalog grain-handling profiles plus generated weather, and [[src/farmbench/tools/registry/w3-read-tools.ts#irrigationWindowForField]] publishes the crop-stage irrigation window. Each response carries a `basis` string and an `enablingTool` hint so an agent sees a catalog/state-derived estimate rather than a preview of a seeded outcome.

### Information, advice, and read-only diagnostics

Priced advice, value-of-information views and read-only diagnostics help an agent decide what is worth knowing or buying.

- [[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]] sells priced advice with lag, subscriptions and fidelity.
- [[src/farmbench/tools/registry/info-value.ts#infoValueToolEntries]] describes the value-of-information and subscription portfolio.
- [[src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries]] adds the read-only fragment spread into observability.
- [[src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries]] lists the profit levers available on the current farm.

### Compliance, certification, and documents

Rules-facing tools apply for certifications, file and check compliance, and create, file or review farm documents.

- [[src/farmbench/tools/registry/certification.ts#certificationToolEntries]] handles certification applications, records and status.
- [[src/farmbench/tools/registry/compliance.ts#complianceToolEntries]] handles compliance filings, records and regulatory checks.
- [[src/farmbench/tools/registry/documents.ts#documentsToolEntries]] creates, files and reviews farm documents.

### Community, events, and diversification

Social, event and enterprise-diversification tools cover neighbours, active events, agritourism, energy conversion and biogas.

- [[src/farmbench/tools/registry/community.ts#communityToolEntries]] manages neighbours, community relationships and counterparty reputation.
- [[src/farmbench/tools/registry/events.ts#eventsToolEntries]] inspects active events and their effects.
- [[src/farmbench/tools/registry/diversification.ts#diversificationToolEntries]] adds agritourism, field-to-energy conversion and biogas tools.

### Water and advanced systems

Water and advanced-system tools cover water rights and wells alongside negotiation, options, ecosystem markets and supply shocks.

- [[src/farmbench/tools/registry/water.ts#waterToolEntries]] handles water-right acquisition, well testing and status.
- [[src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]] registers `winterise_irrigation` (order 15.15) for the priced 6,000 c close-out ahead of the day-280 hard-freeze deadline, and [[src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries]] registers `get_winterisation_status` and `repair_burst_pipe` for per-field winterised/overdue and burst-repair state.
- [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]] adds negotiation, options, ecosystem markets and supply shocks.

## Crop and animal expansion

Post-harvest lines, protected structures, variable-rate irrigation, fertigation, wool and aquaculture tools extend the field and animal surface.

[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]] registers wash/pack, cooling, grading, greenhouse, VRI, fertigation, transplant raising/planting, shear, pond, harvest and sale tools in field_work, livestock and markets domains. [[src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries]] adds processing lines and finished-goods batches. [[src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries]] adds incident opening, response and status in the operations domain. [[src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries]] exposes orchard establishment, pruning, thinning and status; [[src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries]] exposes controls, patrols and alarms. [[src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries]] adds companion planting, cover grazing and termination; [[src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries]] adds species-gated chores. [[src/farmbench/tools/registry/imagery.ts#imageryToolEntries]] adds imagery orders and prescriptions; [[src/farmbench/tools/registry/farm-plan.ts#farmPlanToolEntries]] adds whole-farm plan filing and variance. [[src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries]] adds sync protocols and embryo transfer; [[src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries]] adds easements and hunting leases.

This group occupies high fractional orders (141–160) so it can be appended without renumbering core tools. `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` runs from wash/pack (141) through protected structures (144), VRI (146), fertigation (147), shear (148), fish ponds (149–152.7) and transplants (153–154). Several entries deliberately share an order with `[[src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries]]` (147–150.85) and `[[src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries]]` (151–154); the registry's stable sort then breaks ties by array position, so insertion order matters when two groups claim the same number. Because of that shared ordering, `[[src/farmbench/tools/registry.ts#listTools]]` returns these entries interleaved with the perennial and intercropping groups rather than clustered by file. See [[tool-domains#Tool domains#Registry groups]] for the sort and availability rules.

## Provider schema surface

Generated tool schemas expose one key per alias pair and keep read tools to identity, filter, and paging arguments.

[[src/farmbench/tools/registry.ts]] builds a schema-less tool's provider surface from [[src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor]]. Alias pairs from [[src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES]] collapse to the snake_case spelling, so the model sees one field per concept. Read-only tools, and names starting `get_`/`list_`/`inspect_`/`view_`/`read_`, keep only entity ids named in the description plus `detail`, `cursor`, `offset`, `limit`, date/zone filters, and `action` when the description lists actions. Mutation tools keep the described arguments plus `action`/`verb`, so the global fallback union no longer reaches the provider. Read-only dispatch validation uses the same narrowed key set expanded with accepted aliases; mutation validation keeps the domain-wide migration schema. Dispatch validation still accepts the legacy camelCase alias because [[src/farmbench/tools/registry-types.ts#normalizeToolArgKeys]] mirrors snake_case into camelCase without deleting the original. `get_herd_status` declares its four handler arguments: `herd_id`, `detail`, `cursor`, and `limit`. Provider prompts also carry a bounded summary of the previous dispatched batch (tool, code, reason or message, enabling tool), and positive informational result codes are classified as successes rather than rejections.
