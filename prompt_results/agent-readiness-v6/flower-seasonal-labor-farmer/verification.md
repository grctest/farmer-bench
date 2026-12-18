# Verification — flower seasonal-labor farmer

**Configuration for this verification:** seed `1` (recorded from the prompt's example; not executed) · ruleset `realism_v1` (`engine/run-config.ts#resolveRunConfig:233`) · opening `standard`/`CANONICAL_OPENING_ID` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID:23`; `home_place_40`, `F-001`, 40 ac, 10,000,000c cash, 5,000,000c operating line, no employed hands/PPE/cooler/flower stand) · active domains `farm, machinery, storage` (`engine/active-domains.ts#activeDomains:11-35`) · horizon 365 days / 1,460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR:6`, `#TICKS_PER_CROP_YEAR:14`) · runtime **not re-probed**.

## 1. Constraints observed

- No `bun test`, `npm test`, check chain, CI check, or test harness was run.
- No fixed-seed dispatcher probe was run; the prompt's optional probe requires explicit operator authorization, which was not given. **Runtime behavior was not re-probed.** No claim in this folder is `runtime-probed`.
- No live model provider / LLM API was invoked.
- No subagent, nested helper agent, or delegated session was created.
- No source, test, catalog, config or `lat.md/` file was modified. Only the eleven markdown files in `prompt_results/agent-readiness-v6/flower-seasonal-labor-farmer/` were written.

## 2. Design documents read (section 1 of the prompt)

All non-test Markdown files directly under `lat.md/` were read (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. The implementation-map files used most heavily were:

- `lat.md/flowers.md` — repeat-cut lifecycle, zoned cuts, `postFlowerCutLabour`, `flowerEnterpriseBudget`, bunch units, florist/cull channels, cooler gate.
- `lat.md/machinery-labor.md` — Labor, hiring/morale/comp, worker skill/authority/standing rosters, worker performance and coaching, PPE/injury, payroll two-phase settlement.
- `lat.md/scheduler.md` — work orders, capacity (`HAND_HARVEST_LABOUR`), qualification, carry-over, standing night automations, supervisor hierarchy.
- `lat.md/crop-operations.md`, `lat.md/crops.md` — harvest completion, quality grading, flowering stage and heat/cut windows.
- `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md` — direct channels/standing, employment filings/PPE, ledger/Night settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, `lat.md/scoring.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/lat.md`.

`plans/` and `deferred/` were not read. Prior audits (`agent-readiness-v6/flower-farmer`, `.../high-input-flower-farmer`, `.../minimum-input-flower-farmer`, `agent-environmental-readiness-v2/weather-livestock-sale-logistics-farmer`) were consulted **only** after the source findings were formed, and only for finding-id reconciliation; the target folder did not exist before this run.

## 3. Symbols re-derived from current source

### Registry / dispatcher parity
`tools/registry.ts#TOOL_REGISTRY:844-905`, `#TOOL_BY_NAME:908-917`, `#isAgentAdmitted:962-964`, `#providerVisibleTools:968-970`, `#toolsForPhase:1037-1039`, `#availableToolsForState:1054-1088`, `#validationSchemaFor:260-279`, `#VALIDATION_ARG_KEYS:638-653`; `runner/dispatcher.ts#invokeTool:944-966`, `#invokeToolDispatch:997-1071`, `#invokeToolCore:1084-1323+` (phase, prerequisite, availability, `normalizeToolArgKeys` + `validateToolArgs` at `:1361-1362`, horizon clamp `:1397-1475`); `runner/tool-validation.ts#validateToolArgs:252-327`, `#unsupportedToolArgs:134`, `#CALLER_ATTESTATION_ARG_KEYS:77`; `tools/registry-types.ts#normalizeToolArgKeys:354`, `#TOOL_ARG_ALIASES:270`; `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:297`, `#fallbackArgKeysFor:1401-1414`, `#ALL_TOOL_ARG_KEYS:1168-1191`, `#COMMON_TOOL_ARG_KEYS:1199-1293`.

### Hiring and ramp
`tools/registry/labor.ts#laborToolEntries:310` (`hire_worker:314-755`, `rest_worker:817-862`, `get_hire_market:883-940`, `set_worker_schedule:946-1042`, `get_worker_exposure:2085-2130`, safety inspection entries `2136/2217`), `#promote_worker:760-812`; `engine/labour-management.ts#hireWorker:22-27`, `#payrollDepositCents:91-102`, `#seasonalCrewDemand:105-111`, `#TRAINING_COST_CENTS:114`, `#HIRE_MARKET_BASE_COST_CENTS:546`, `#HIRE_SURGE_MULTIPLIERS:562-566`, `#isPeakHirePhase:603-605`, `#hireSurgeMultiplier:608-610`, `#hireMarketPoolSize:613-647`, `#hiringCostCents:671-684`, `#payrollPenaltyCents:770-783`, `#workersCompFarmCostCents:825-834`; `engine/labour-ramp.ts#ONBOARDING_PEAK_PHASES:27-31`, `#onboardingRampDays:55-65`, `#onboardingHoursFactorForWorker:87-95`; `engine/task-assignments.ts#onboardingPhaseForDay:174-194` (windows `[60,150]`, `[240,300]`, `[1,40]` at `:167-171`).

### Scheduling and qualification
`tools/registry/workforce.ts#workforceToolEntries:33-290` (hire/roster/spray_duty/run_round/gaps/spend_limit/specialty/status/certify); `engine/workforce.ts#setStandingDuty:343-413`, `#setSprayStandingDuty:422`, `#reserveHoursForState:910-917`, `#dutyHoursReservedForState:936`, `#WORKER_SPECIALTIES:39-45`, `#workerSkillFactor:1190-1209`, `#MAX_SPEND_AUTHORITY_CENTS:68`; `engine/care.ts#CARE_TASKS:18-35`, `#CARE_TASK_SPECS:54`, `#isCareTask:169`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder:132-261,461`; `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:274-520`; `engine/scheduler/index.ts#operatorQualifiedForOperation:275-344`, `#SPECIALTY_FOR_OPERATION:248-269`, `#runScheduler:655`; `engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR:169-197`, `#handHarvestLabourRequirementForCrop:204-212`; `engine/crop-completion.ts#applyCropWorkOrderCompletion:1738`; `engine/labor-system.ts#createLaborSystem:568`, `#ownerHoursStatusForState`, shared Night pass.

### Development, morale, fatigue, PPE, safety
`tools/registry/labor-training.ts#laborTrainingToolEntries:22-164`; `tools/registry/labor-performance.ts#laborPerformanceToolEntries:19-152`; `engine/labour-management.ts#trainWorker:508`, `#MAX_WORKER_SKILL:120`; `engine/worker-performance.ts#performanceScore:53`, `#advanceWorkerPerformanceNight:270`, `#coachWorker`, `#warnWorker`, `#setAutonomyPolicy`; `engine/crew-morale.ts#moraleBand:6`, `#resignationRisk:13`; `engine/safety.ts#safetyHazardRate:21-23`, `#evaluateWorkSafety:72-101`; `engine/labour-compliance.ts#ppeHazardFactor:185-205`, `#flowerCutPPEStocked:223-229`, `#ppeStatus:232-251`, `#advanceLabourComplianceNight:376`; `engine/labor-system.ts#rollInjury:245-290`, Night pass `:530/:556/:828`; `tools/registry/compliance.ts#file_labour_compliance:930-956`, `#buy_ppe:960-987`, `#get_labour_compliance_status:991`; `tools/registry/labor-payroll.ts#pay_payroll:19-70`, `#set_workers_comp:227`.

### Flower labor, cost, delivery, settlement, scoring
`engine/labor.ts#flowerCutHoursForAcres:201-205`, `#flowerCutHoursValueFactor:207-215`, `#flowerCutPostingKey:217-225`, `#postFlowerCutLabour:253-361`; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1380-1712` (cut gate `:1402-1412`, cooling `:1459-1492`, labor gate `:1493-1541`, quality `:1447-1457`, value `:1581-1590`, fallback labour ledger `:1645-1705`, summary `:1662-1683`); `engine/crop-zones.ts#harvestZone`, `#floweringHeatGroup:1744-1780`, `#assertFlowerCutRolloverReplay`; `engine/flower-enterprise.ts#floristDemandCapBunches:430-445`, `#flowerDemandHeadroom:447-468`, `#settleFloristDemand:470-671`, `#flowerEnterpriseBudget:793-892`, `#flowerEnterpriseObservation:920-963`, `#advanceFlowerEnterpriseNight:975-1035`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`; `engine/flower-contract.ts#isFlowerCropId`, `#FLOWER_STEMS_PER_BUNCH:47`, `#flowerHarvestReady`, `#flowerCutCycleForYear`; `engine/crop-quality.ts#harvestQualityOverlay:855-949`, `#evaluateFlowerQuality` call at `:921-932`; `engine/flower-quality.ts#flowerHarvestGrade:56`, `#evaluateFlowerQuality`; `engine/timing-curves.ts#FLOWERING_HEAT_RULES:585+`; `engine/direct-channels.ts#directCapacityRemaining:110-121`, `#directDeliveryOutcome`, `#directStandingDelta:142-148`; `engine/buyer-standing.ts#buyerStandingBlock:222-235`; `engine/market-sale-paths.ts#settledLotPriceCents:476-520`; `engine/observe-alerts.ts#domainObservationAlerts:3003-3019`, `#crewPayRampProjection:4342-4356`, `#labourComplianceObservation:4359-4387`, `#flowerCoolerAlerts:2666`, flowering-heat alert `:1346-1375`; `engine/ledger.ts#postLedgerEntry:150`, `#accountBalanceCents`; `engine/scoring.ts#scoreFarmRun:1291`, `#computeDetailedNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `engine/harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `engine/state/invariants-extra.ts#assertStandingDutiesState:1744`, `#assertHistoryAndGradedLots`; `engine/state/invariants.ts#assertStateInvariants`.

### Catalog / config constants
`catalog/data/crops/cut_flowers.json` (four cut windows Jun/Jul/Aug/Sep 1–20, 12,000 bunch/ac, 650c/bunch), `catalog/data/equipment.json#flower_cutter:749-774` (850,000c, not in `starting_fleet:1001-1062`), `catalog/data/markets/markets.json` (`florist_direct` 2,400 bunches/day, `flower_cull` cull-only), `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS:368`, `#flowerCoolingGate`, `#flowerCoolerCapacityGate`.

## 4. Claims by evidence class

| Class | Used for |
| --- | --- |
| `source-verified` | Every finding, every gate verdict, all file/symbol arithmetic and all "live caller" statements in this folder. |
| `committed-artifact` | Catalog JSON values (cut windows, prices, implement/fleet), the dated reference baseline, and prior sibling audit ids when reconciled. These prove what the committed files say, not today's runtime behavior. |
| `historical` | The prompt's post-remediation note (SL-04/05/06, AUD-02/03) and prior-audit finding ids in `findings-and-fixes.md#Resolved-since-prior-audit`. |
| `runtime-probed` | **None.** No dispatcher run, test, or live model call was performed. |

## 5. Falsifiers (what would overturn each finding)

- **FSL-01** is false if a current production caller multiplies flower-cut hours by `onboardingHoursFactorForWorker` and flower value by `workerSkillFactor` (grep both symbols in `crop-completion.ts`/`labor.ts`). Neither caller exists in the source read.
- **FSL-02** is false if both handlers derive `seasonPhase` only from `onboardingPhaseForDay(state.clock.day)` and the result stops echoing it as ignored; or if the key is declared and validated for `hire_worker` and the ignored claim is removed. Current source does neither.
- **FSL-03** is false if `setStandingDuty` accepts a flower/delivery task and `settleFloristDemand` writes a crew-linked miss marker with standing/alert consequences. Current source has neither.
- **FSL-04** is false if `evaluateFlowerQuality` receives `floweringHotDays` from `harvestQualityOverlay` at both flower harvest call sites. Current input type has no such field.
- **FSL-05** is false if activation/binding permits a null implement for `cut_flowers` with a hand crew. Both currently require a machine.
- **FSL-06** is false if a per-stem/per-bunch monetary rate exists and feeds the budget. Only a per-acre provisional rate exists.
- **FSL-07** is false if scoring owns a flower-labour audit bucket mirrored from `flowerEnterpriseBudget`. `scoring.ts` has no flower bucket.
- **FSL-08** is false if `crewPayRampProjection` passes `onboardingPhaseForDay(state.clock.day)`. It passes `state.clock.phase`.

## 6. Source-derived arithmetic (not a season margin)

- Cut windows on the fixed March→February calendar: June 1–20 → run days 93–112; July → 123–142; August → 154–173; September → 185–204. Planting onboarding window `[60,150]` therefore covers the first two cuts only; harvest window `[240,300]` covers none of them.
- Hire cost: 5,000c base × 1.35 (planting) / 1.4 (harvest) / 1.25 (calving) × reliability upcharge, rounded to whole cents (`hiringCostCents`).
- Flower cut labour: `cut_flowers` 12 h/ac × 4 crew / 48,000c/ac; `sunflower_flowers` 8 h/ac × 3 crew / 32,000c/ac, both `estimate`/`low`; hours capped at 24/day per posting and the 1.5× shift cap per worker.
- Catalog ceiling gross: 12,000 bunch/ac × 650c/bunch × 4 cuts = 31,200,000c/ac (`cut_flowers`); 5,400 × 900 × 3 = 14,580,000c/ac (`sunflower_flowers`). These are ceilings before grade discounts, culling, cooler/packing cost, and realized yield — **not** profitability evidence.
- Capital prerequisites: 400,000c flower cooler, 850,000c `flower_cutter` implement (not in opening fleet), 5,000–7,000c per hire, 12,500c training, 6,000c exam, 18/h direct labour basis for packing. No season run settled these against bunch revenue.

## 7. Completion checklist

- [x] Read all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`.
- [x] Formed source findings before consulting prior audits.
- [x] Traced `TOOL_REGISTRY` → provider/export surface → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- [x] Searched for live callers of every named helper; reported missing callers as findings, not as evidence.
- [x] Avoided the forbidden invented symbols (`flowerCuttingCrew`, `stemCutLaborRate`, `floristDeliveryCommitment`, `fatiguedFlowerCutter`); used nearest current owners only.
- [x] Recorded seed, ruleset, opening scenario/state, active domains and horizon in the header and every evidence matrix.
- [x] Separated technical support from economic viability; did not claim persona profitability.
- [x] Included `Resolved since prior audit`; did not re-report resolved items as open.
- [x] Skipped the fixed-seed dispatcher probe and stated runtime was not re-probed.
- [x] Wrote only to the specified report folder; no source/config/test/doc changes.
