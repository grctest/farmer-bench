# Digest C40b - scenario-perspectives
Scope: 12 audits (agent-readiness-v6 scenario-perspective prompts). Severity totals: C1 H7 M29 L26 I0.
Audits digested: preventive-herd-health, price-forecast-marketer, processing-auction-market, pure-tenant, ration-fcr, records-logbook, regenerative-no-till-cover-crop, reputation-as-collateral, resilient-power-automation, risk-first-insurance, root-crop-storage, rotation-planner

## Clusters

### K1. Persisted-collection bounds and ids derived from retained length (C1 L1; 2 findings across 2 audits)
- Root cause: The tool-side slice limit and the Night invariant bound disagree, and ids are allocated from the current array length, so normal use overflows an invariant or collides ids.
- Modules/files: `tools/registry/info-economy.ts` (forecast submission), `engine/state/invariants-sensing-marketing-water.ts#assertForecasts`, `engine/marketing-plan.ts` (FORECAST_SUBMISSION_LIMIT, createForecastSubmission), `engine/crop-plan.ts` (CROPPLAN id)
- Representative findings: `price-forecast-marketer#PFM-01` - The 401st forecast submission crashes the next tick; `rotation-planner#RP-06` - crop-plan ids rely on length + year
- Fix sketch: one shared bound constant for the tool slice and the invariant; allocate ids from a persisted monotonic sequence (or `programsState.funds`-style high-water) instead of `array.length`.
- Acceptance: 450 forecast submissions keep the array bounded with unique ids and no invariant failure; crop-plan ids stay unique after deletions.
- Priority: P0 - a phase-free tool crashes the harness tick.

### K2. Lease lifecycle does not reconcile rent, possession or settlement (H2 M1 L1; 4 findings across 1 audit)
- Root cause: `create_lease`/`terminate_lease` mutate the agreement without posting accrued rent, releasing the materialized parcel/fields, or settling the advisory, so tenancy state, cash and NAV diverge.
- Modules/files: `tools/registry/leases.ts` (create_lease, terminate_lease, sell_land), `engine/finance/obligations-night.ts#leaseRentNight`, `engine/lease-engine.ts` (LEASE_TERM_START_DAY, day-185 renewal), `scoring.ts`
- Representative findings: `pure-tenant#T-01` - Mid-season lease creation escapes rent installments; `pure-tenant#T-02` - Lease termination does not release the field or parcel; `pure-tenant#T-03` - Termination settlement advisory has no settlement tool; `pure-tenant#T-04` - Payable wall overstates crop-share / flex obligations
- Fix sketch: book or prorate passed installments at creation; reuse the `sell_land` release helper on termination; add a once-keyed termination settlement action; store the landlord payable on the scheduled item.
- Acceptance: a day-60 lease posts rent and a day-185 termination still leaves a nonzero rent expense; after termination the field is gone/blocked and `plant_field` is refused with an enabling tool; settlement posts exactly once.
- Priority: P1 - up to 184 days of rent-free farming and post-termination possession.

### K3. Rotation planning is advisory and its quality signals are dead (H2 M4 L2; 8 findings across 1 audit)
- Root cause: `rotationAcceptance` only refuses under `strict`, diversity and planting-time quality have no live consumer, and zone penalties are composed twice, so the persona's core lever changes nothing by default.
- Modules/files: `engine/field-history.ts` (rotationAcceptance, rotationDiversityIndex, plantingRotationQuality, withPlantingHistoryQuality, refinedRotationQualityFactor), `tools/registry-work-order-planting.ts` (plant_field), `engine/crop-zones.ts#rotationPenaltyForZone`, `engine/agronomy.ts#zonedRotationPenaltyFactor`
- Representative findings: `rotation-planner#RP-01` - rotation acceptance never refuses by default; `rotation-planner#RP-02` - diversity index has no live consumer; `rotation-planner#RP-08` - rotation multipliers can double-charge zoned fields; `rotation-planner#RP-03` - planting-time rotation quality is dead
- Fix sketch: default to strict or apply `penaltyFactor` to initial quality; feed diversity into `rotationAcceptance`/`refinedRotationQualityFactor`; call `withPlantingHistoryQuality` from planting completion; pick one zone authority; delete or wire `rotationPenaltyForZone`.
- Acceptance: corn-after-corn inside the interval gets lower initial quality or `ROTATION_REJECTED`, and a 4-crop rotation scores better than monoculture at equal interval compliance.
- Priority: P1 - two High findings make the persona's stated objective inert (RP-11 is the economic summary of RP-01/RP-02).

### K4. Caller-declared values trusted as measured state or control input (H1 M4; 5 findings across 5 audits)
- Root cause: Handlers persist or act on caller assertions instead of deriving them from engine state, letting a free label or declaration bypass a paid/verified path.
- Modules/files: `tools/registry/storage.ts#store_root_crop`, `tools/livestock/registry-livestock.ts#waterLivestock`/`feedLivestock`, `tools/registry/insurance.ts` (report_crop_loss), `tools/registry/scheduler.ts` (pause_work_order), `engine/livestock-ration.ts#rationSwitchPenalty`
- Representative findings: `root-crop-storage#F24-01` - `store_root_crop` persists a free caller clamp condition, bypassing paid protection; `ration-fcr#RF-09` - The paid water test stores caller-declared nitrate and salinity as measured quality; `risk-first-insurance#INS-02` - Crop-loss day is a caller hint, not state evidence; `resilient-power-automation#P-39-01` - Night auto-resumes an operator pause when its caller-chosen reason reads `machine breakdown`
- Fix sketch: derive clamp condition from structure/temperature/RH, derive water quality from source/sensor state, derive loss day from persisted events, type the pause cause, and persist a real ration transition plan (or always stamp the change).
- Acceptance: storing at 15 C without prior protection yields `warm`, not `protected`; a day-200 late claim stays late regardless of `lossDay`; a pause with reason `machine breakdown` on a healthy machine is not resumed.
- Priority: P1 - F24-01 hands out the best-case storage multiplier for free and makes the paid path dead.

### K5. Coverage-voiding filing is due before insurance enrollment closes (H1; 1 finding across 1 audit)
- Root cause: `insurance_sales_closing` is due day 15 with a coverage-void outcome while `enroll_insurance` accepts policies until day 74 and does not record the filing, so late-but-legal enrollment buys a policy that can never pay while premium is billed.
- Modules/files: `engine/compliance-system.ts` (COMPLIANCE_FILING_REQUIREMENTS), `engine/calibrated-finance.ts`, `tools/registry/insurance.ts#enroll_insurance`, `engine/insurance-engine.ts` (COVERAGE_VOIDING_FILING_IDS), `engine/finance/insurance-night.ts`
- Representative findings: `risk-first-insurance#INS-01` - Coverage-voiding sales-closing filing is due before enrollment closes
- Fix sketch: make one calendar authority - align the compliance due day with RMA sales-closing, or have enrollment record the filing and refuse after the deadline.
- Acceptance: enroll on day 20 and settle with a shortfall - the indemnity pays or enrollment was refused; a pre-day-15 policy with no filing still settles zero.
- Priority: P1 - money is charged for coverage that is structurally void.

### K6. Provider schema omits handler arguments while dispatch accepts them (H1 L2; 3 findings across 2 audits)
- Root cause: `mutationToolArgKeys` keeps only argument words named in the tool description, so keys the handler reads are absent from the published schema (or an engine option is unreachable because no map declares it).
- Modules/files: `tools/registry.ts#mutationToolArgKeys`, `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `tools/registry/herd-work.ts` (manage_herd_work), `tools/registry/animal-care.ts` (husbandry_task), `tools/livestock/livestock.ts` (manage_livestock), `engine/herd-health-programme.ts` (`allowEarly`)
- Representative findings: `preventive-herd-health#PHH-12` - Provider schemas omit the handler arguments of the herd-health and herd-work tools; `ration-fcr#RF-14` - `manage_livestock` provider schema drops `phase`, `rationPolicy`, `allowHazard` and `allowIncompleteRation`; `preventive-herd-health#PHH-19` - The `allowEarly` diagnostic option is unreachable
- Fix sketch: hand-write typed input schemas (or a HANDLER_ARG_KEY_MAPS entry plus description text) for these tools; declare or remove `allowEarly`.
- Acceptance: `exportToolSchemas()` declares the keys and a schedule/phase/allowEarly call validates; unknown keys are still rejected.
- Priority: P1 - a schema-conforming caller cannot use documented tool capabilities.

### K7. Day-of-year wrapping loses the year index (M3; 3 findings across 3 audits)
- Root cause: Ordinals are normalized with a single 365-day rollover or matched only within the current year, so future days, prior-year denials and prior-year plans are mis-resolved.
- Modules/files: `tools/registry/markets.ts` (send_to_processing dueDay), `engine/insurance-engine.ts` (insuranceAppealDecision, findInsuranceClaimDenial), `engine/crop-plan.ts#latestCropPlan`
- Representative findings: `processing-auction-market#F2` - Unbounded `pickupDay` can persist an invalid scheduled item; `risk-first-insurance#INS-03` - Appeal window and denial lookup disagree across the year boundary; `rotation-planner#RP-05` - latest crop plan ignores the year
- Fix sketch: normalize with `((ordinal - 1) % 365) + 1` plus a year quotient, key appeal deadlines to the denial day and search prior years, and filter `latestCropPlan` by `plan.yearIndex`.
- Acceptance: `pickupDay = 731` on day 10 creates day 1 of year 3 without an invariant crash; a day-365 denial is appealable on day 10 of the next year; this year's revision-0 plan beats last year's revision-2.
- Priority: P1 - F2 reaches `assertStateInvariants` and crashes the night as a harness error.

### K8. Vaccination charges and records diverge from what the engine applied (M3 L1; 4 findings across 1 audit)
- Root cause: Both vaccination routes charge and stamp care without checking whether `vaccinateHerd` applied the dose, pass different efficacy/RNG coordinates, and the cold-chain penalty never resets.
- Modules/files: `engine/livestock-disease.ts#vaccinateHerd`, `engine/herd-health-programme.ts` (vaccination charge/programme route), `tools/registry/animal-care.ts` (husbandry route), `engine/herd-work.ts#checkVaccineFridge`, `engine/vaccine-efficacy.ts#vaccineEfficacy`
- Representative findings: `preventive-herd-health#PHH-14` - A duplicate vaccination is silently skipped but still charged and reported effective; `preventive-herd-health#PHH-15` - The husbandry vaccination route stores full efficacy and draws on a different stream; `preventive-herd-health#PHH-16` - Cold-chain damage is permanent; no restock or reset exists; `preventive-herd-health#PHH-8` - A powered farm with no herd-work seam reports a perfect cold chain
- Fix sketch: return `{herd, applied}` from `vaccinateHerd` and refuse/skip the fee when not applied; pass efficacy and share one RNG stream across routes; add a paid restock or decay of excursions; materialize the fridge seam at run start.
- Acceptance: a second dose inside the interval returns `VACCINATION_NOT_DUE`, posts no fee and adds no record; with efficacy 0.5 a passing dose stores 0.5; after restock efficacy returns to 1.
- Priority: P2 - pays for nothing and misreports effectiveness, but no mint or crash.

### K9. Health-programme scheduling and coverage records are not authoritative (M1 L2; 3 findings across 1 audit)
- Root cause: Programme records are rewritten without preserving completion state, coverage prices a duplicated interval table, and the vet route never stamps care.
- Modules/files: `engine/herd-health-programme.ts#scheduleHealthProgramme` (HEALTH_TASKS), `engine/livestock-disease.ts#programmeCoveragePct`, `engine/livestock/call-vet.ts#callVetLivestock`
- Representative findings: `preventive-herd-health#PHH-17` - Rescheduling a completed task resets its interval gate; `preventive-herd-health#PHH-21` - Per-herd coverage keeps its own interval table; `preventive-herd-health#PHH-11` - The alternate vet route does not stamp care
- Fix sketch: keep `complete` status (or due = lastDone + interval) when rescheduling inside the interval; read intervals from `HEALTH_TASKS`; call `recordCareTask` in `callVetLivestock`.
- Acceptance: rescheduling a task done yesterday keeps it not-due; changing one interval moves both due alert and coverage; a vet visit clears the overdue vet-care alert.
- Priority: P2 - economy bypass by rescheduling plus duplicated authorities.

### K10. Status readouts and alerts misreport persisted state (M1 L5; 6 findings across 5 audits)
- Root cause: Readouts recompute a different quantity than the one they claim to report, or omit persisted fields the agent needs, so alerts and status lines mislead decisions.
- Modules/files: `tools/registry/herd-health.ts` (coveragePct), `engine/herd-health-programme.ts` (TASK_NOT_DUE hint, herdHealthAlerts), `engine/emergency-response.ts` (incidentAlerts), `engine/power-system.ts#generatorReserveHoursForState`, `tools/registry/inputs.ts` (mix_tmr response)
- Representative findings: `preventive-herd-health#PHH-18` - `get_herd_health_status.coveragePct` is farm-wide, not the herd's; `preventive-herd-health#PHH-22` - Every overdue task points at the diagnostic tool; `risk-first-insurance#F16-02` - Incident alert omits loss count and next deadline; `resilient-power-automation#P-39-03` - Reserve "hours at load" ignores the published burn rate
- Fix sketch: return per-herd coverage plus a separate farm figure; derive the enabling tool from the blocking gate; add `lossCount`/`lastLossDay`/`nextLossDay` and advance the deadline; compute reserve hours from `generatorNightFuelLitres`; return the wrapped day+year pair; split the next-due ordinal into year and day.
- Acceptance: a one-covered/one-uncovered farm reports different per-herd coverage; after one escalated loss the alert shows `lossCount: 1` and the next deadline; a 20 kW generator with 10 L reports nights, not 0.5 hours.
- Priority: P2 - no state mutation, but agents are steered to wrong tools and wrong numbers.

### K11. Information-economy signals are unconsumed or uncalibrated (M2 L2; 4 findings across 2 audits)
- Root cause: Diagnostics and forecast calibration produce values no decision reads, while sensor purchases and same-day forecasts are accepted in ways that distort the signal.
- Modules/files: `engine/herd-health-programme.ts` (health result write), `tools/registry/herd-work.ts#derivedFec`, `engine/marketing-plan.ts#forecastCalibrationReport`/`createForecastSubmission`, `tools/registry/info-economy.ts` (buy_sensor)
- Representative findings: `preventive-herd-health#PHH-13` - Three of four diagnostic results have no consumer, and pregnancy has two priced authorities; `price-forecast-marketer#PFM-02` - Forecast accuracy is descriptive only; `price-forecast-marketer#PFM-03` - One `buy_sensor` call can install duplicate devices; `price-forecast-marketer#PFM-04` - Same-day forecasts are pooled into calibration
- Fix sketch: wire preg_check/lameness/FEC into breeding, cull and parasite state (or stop charging); give calibration a bounded consequence or declare it a scoring exercise; include the pending sensor batch in the duplicate check; require `targetAbsolute > currentAbsolute`.
- Acceptance: a high lameness score raises the cull discount and a low FEC lowers parasite load; accurate forecasts measurably beat inverted ones on the named consequence; `quantity: 2` with an active device returns `DUPLICATE_SENSOR`; a same-day target is rejected.
- Priority: P2 - the agent pays for information that changes no decision.

### K12. Ration/feed math and labels diverge from what is eaten (M2 L3; 5 findings across 1 audit)
- Root cause: The feed loop counts zero-kg components as fed, compares the wrong component list for change detection, and hazard/phase metadata is either thin or pure downside.
- Modules/files: `tools/livestock/registry-livestock.ts#feedLivestock` (share loop, mix write, phase), `engine/livestock-ration.ts` (FEED_COMPOSITION_CATALOG, feedHazardFromCatalog), `engine/livestock-husbandry.ts` (phase gain, acidosis), `tools/registry/inputs.ts` (mix_tmr)
- Representative findings: `ration-fcr#RF-10` - Multi-component feeds count components debited zero kilograms; `ration-fcr#RF-11` - Feeding a TMR lot always looks like a ration change; `ration-fcr#RF-03` - Feed-hazard recognition is thin; `ration-fcr#RF-12` - A declared feed phase can only hurt
- Fix sketch: refuse `quantityKg < components.length` or record only positive debits as fed; compare against `rationComponents`; add catalog composition profiles; make a correct phase neutral-or-positive; document or gate `mix_tmr` on livestock.
- Acceptance: 1 kg with 8 components is refused or records one component and Night completeness follows; feeding the same TMR twice does not stamp a change; high-copper feed to sheep flags `COPPER_TOXICITY`.
- Priority: P2 - a token feed sustains a "complete" ration card and TMR always triggers acidosis.

### K13. Operations log and compliance filing integrity (M2 L2; 4 findings across 1 audit)
- Root cause: Unbound log entries clear every matching work order, entries can bind to incomplete orders with an unvalidated actor, and a missing filing is charged once while a late one accrues to the cap.
- Modules/files: `engine/operations-log.ts` (allDueRecords, fileOperationsLog, actor handling), `engine/compliance.ts#sweepComplianceFilings`, `engine/compliance-system.ts#evaluateComplianceFiling`
- Representative findings: `records-logbook#R-38-01` - One unbound log entry clears several work orders; `records-logbook#R-38-02` - Never filing is cheaper than filing late; `records-logbook#R-38-03` - Log entry can be bound to an incomplete work order; `records-logbook#R-38-04` - Actor identity is unvalidated
- Fix sketch: require a bound `workOrderId` (or a single candidate) for closure; accrue the missing-filing penalty to the cap; require `order.status === 'complete'`; validate actor ids and use `order.operatorId` for machine entries.
- Acceptance: two plant orders with one unbound entry still leave one due; an unfiled season reaches the penalty cap; filing against an in-progress order is `VALIDATION_ERROR`.
- Priority: P2 - an economic inversion (never filing beats filing late) without a mint.

### K14. Crop-plan and field accounting omit or double-count physical quantities (M2 L1; 3 findings across 2 audits)
- Root cause: Ledger postings are not stamped with `fieldId` except two harvest repair sites, plan-vs-actual compares money only, and companion termination banks full N credit after grazing removed biomass.
- Modules/files: `engine/crop-plan.ts` (cropPlanLedgerVariance, postingFieldId), `engine/crop-completion-harvest.ts` (field-stamped repair postings), `engine/intercropping.ts#terminateIntercrop`/`grazeCoverCrop`, `engine/crop-operations.ts` (cover_mix credit)
- Representative findings: `regenerative-no-till-cover-crop#F22-A` - Plan-vs-ledger variance counts only field-stamped harvest repair postings; `regenerative-no-till-cover-crop#F22-B` - Companion termination banks the full N credit after grazing removed the biomass; `rotation-planner#RP-10` - plan never compared to actual planted crop
- Fix sketch: stamp `fieldId` on every field-scoped posting (or carry it in posting context) with a coverage assertion; scale the intercrop N credit by remaining biomass like `cover_mix`; add a planted-vs-planned crop/acres variance row.
- Acceptance: plant/fertilise/spray/harvest one field and `get_field_budget.realizedCostCents` equals those debits; grazed-then-terminated vetch earns strictly less than ungrazed.
- Priority: P2 - plan variance and margins are materially misleading.

### K15. Published standing multipliers and blacklist recovery are incomplete (M2; 2 findings across 1 audit)
- Root cause: `requestConsultation` applies the reputation fee multiplier only to the vet while the status readout publishes multipliers for nutritionist/agronomist, and the score-band buyer blacklist has only a read-only enabling tool.
- Modules/files: `engine/consultation.ts#requestConsultation`, `engine/state/invariants-extra.ts#assertConsultationState`, `engine/buyer-standing.ts#buyerStandingBlock`
- Representative findings: `reputation-as-collateral#REP-01` - Standing multipliers are published for nutritionist/agronomist but only the vet fee is discounted; `reputation-as-collateral#REP-02` - A score-band buyer blacklist has no remediation path
- Fix sketch: resolve the fee multiplier per specialist from persisted standing and relax the exact-fee invariant; give the band cause a real recovery action or accept it in `appeal_contract_default`.
- Acceptance: nutritionist score 85 yields a fee below 12,000c matching the reply and ledger; a band-blacklisted buyer receives a non-read-only enabling tool and can recover.
- Priority: P2 - advertised standing does not reach cash and a blacklist is a dead end.

### K16. Backup power is usable without the transfer-switch asset (M1; 1 finding across 1 audit)
- Root cause: `installGenerator` sets `autoTransfer: true` and `generatorUsable` returns true when no `generator_auto_transfer` asset exists, so the infrastructure generator path gets the automation for free.
- Modules/files: `tools/registry/infrastructure.ts` (installGenerator call), `engine/power-system.ts#installGenerator`/`generatorUsable`
- Representative findings: `resilient-power-automation#P-39-02` - Backup power is usable without a transfer-switch asset through the infrastructure generator path
- Fix sketch: require an existing switch asset with condition > 0 when `autoTransfer`, or have the infrastructure registration install and charge for it.
- Acceptance: register a generator with no automation assets and `powerAvailable` is false during an outage; the full bundle still works and burns fuel.
- Priority: P2 - bypasses a capital cost and condition wear; the prior M-39-1 claim does not reproduce as described.

### K17. Processing pickup capacity and deadstock remedy are wrong (M1 L1; 2 findings across 1 audit)
- Root cause: Pickup-day capacity is checked against today's usage and never reserved for the requested day, and the deadstock rejection names `depopulate`, which requires a reportable-disease standstill.
- Modules/files: `tools/registry/markets.ts#marketsToolEntries`, `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`, `engine/livestock-sale-gate.ts#livestockSaleEnablingTool`, `engine/livestock-reportable.ts#depopulationPlan`
- Representative findings: `processing-auction-market#F1` - Pickup-day capacity is checked against today's usage and never reserved; `processing-auction-market#F3` - Deadstock rejection names an unusable remedy
- Fix sketch: call `withProcessorSlotBooking` for `slot.slotDay` in both handlers and pass that day's remaining capacity; return `husbandry_task action:dispose`.
- Acceptance: two 400-head bookings for one future day with 500 capacity make the second `NO_DELIVERY_SLOT`, and a full today does not block tomorrow; the named deadstock remedy clears the gate.
- Priority: P2 - overbooking and a misleading enabling tool.

### K18. Prompt-named implementation maps are absent from lat.md (L3; 3 findings across 3 audits)
- Root cause: The prompts reference `lat.md/agent-readiness.md`, `lat.md/remediation-state.md` and `lat.md/code-quality-improvements.md`, which do not exist.
- Modules/files: `lat.md/` (directory listing)
- Representative findings: `price-forecast-marketer#PFM-05` - Implementation-map documents named by the prompt are absent; `records-logbook#R-38-05` - Implementation-map documents named by the prompt are absent; `resilient-power-automation#P-39-04` - Implementation-map documents named by the prompt are absent
- Fix sketch: restore the maps or point the prompts at the current documents (`compliance-trade.md`, `tool-catalog.md`, `tools.md`).
- Acceptance: every `lat.md/...` path in the prompt resolves; removing a referenced map fails the prompt-lint check.
- Priority: P2 - stale navigation misleads agents about remediation state.

## Cross-cutting root causes
- Caller input trusted over persisted state - K4, and the free-label bypasses in K2 (settlement advisory) and K11 (same-day forecasts).
- Two authorities for one quantity - K8 (RNG stream, efficacy), K9 (interval table), K3 (zone multipliers), K11 (pregnancy check), K7 (year context).
- Collection length as identity or bound - K1 (PFM-01 latent duplicate id, RP-06).
- Day-of-year wrapping without a year index - K7, and the readout errors in K10 (PHH-20, RF-15).
- Computed signal with no consumer - K3 (rotation), K11 (calibration, diagnostics).
- Schema surface generated from description words - K6.
- Readouts recomputed instead of read from state - K10.

## Backlog overlap hints
- leases/finance/scoring - K2 - likely overlaps CORE_BACKLOG modules: leases, finance, scoring.
- field-history/agronomy/crop-completion - K3, K7, K14 - likely overlaps: field-history, agronomy, crop-completion.
- livestock-health/livestock-husbandry - K6, K8, K9, K11, K12 - likely overlaps: livestock-health, livestock-husbandry.
- insurance/compliance-system - K5, K7 - likely overlaps: insurance, compliance-system.
- storage-logistics - K4 - likely overlaps: storage-logistics, livestock-husbandry.
- power-system/automation/infrastructure-assets - K4, K10, K16 - likely overlaps: power-system, automation, infrastructure-assets.
- markets/market-system/value-added-processing - K17 - likely overlaps: markets, market-system, value-added-processing.
- observe/info-sensors - K1, K10, K11 - likely overlaps: observe, info-sensors.
- docs only - K18 - no CORE_BACKLOG module.

## Context notes
- All 12 audits declare source-verified findings with runtime not re-probed; treat runtime claims as unproven. The only runtime-flavoured evidence classes are the `lat.md/` directory listings (K18) and code-path arithmetic (T-01).
- Ration-fcr header says "Low 4" but five Low findings are listed (RF-03, RF-12, RF-13, RF-14, RF-15); this digest counts the five listed, so the global Low total is 26 rather than 25.
- Richest audits: pure-tenant (139 lines, verified strengths and a resolved prior F20-01), risk-first-insurance (127 lines, verified strengths), preventive-herd-health (126 lines, 13 findings), rotation-planner (97 lines, re-audit guard status).
- Marked resolved or not reproducible: processing PA-01 (herdId is read and checked), power M-39-1 (no-asset case returns true, not false), reputation regulatorStandingView absence, price PFM-07, rotation R-02 (harvest rotation context now passed), tenant F20-01.
- Still open from prior runs: rotation R-01 (= RP-01), records M-38-1 (= R-38-01), price PFM-08 evidence gap, rotation R-05 partially closed.
- Owner decisions needed: `mix_tmr` livestock contract (RF-13), missing-filing penalty policy (R-38-02), whether forecast calibration is an economic edge or a scoring exercise (PFM-02), default rotation policy (RP-01), and how free clamp labels are echoed or refused (F24-01).
