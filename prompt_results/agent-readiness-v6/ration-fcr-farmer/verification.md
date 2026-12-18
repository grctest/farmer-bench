# Verification ledger — ration-and-FCR farmer

This file records how each prompt requirement was checked, which helpers have live callers, and what was explicitly **not** re-probed. All entries are **source-verified** unless labeled otherwise.

## 1. Gate-by-gate summary (section 3 of the prompt)

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Orientation | Pass | Pass | Pass | Pass | Pass | N/A | Pass | Fully functional |
| 2 Mix design | Pass | Pass (prereq mixer + delivered lots) | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 3 Weather adjustment | Pass | Pass | Pass | Pass | Pass | Pass | Partial (RF-N1) | Partially functional |
| 4 Delivery discipline | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 5 Growth | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 6 Hazards | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional w/ RF-03 data gap |
| 7 Profit | Pass | Pass | Pass | Pass | Pass | Pass | Not verifiable | Technically supported; economic viability unverified |

## 2. Registry / dispatcher chain (section 4 entry points)

| Check | Result | Source |
|---|---|---|
| `TOOL_REGISTRY` built once, sorted by fractional order | Pass | `tools/registry.ts#TOOL_REGISTRY` L844-905 |
| Duplicate registration fails at module load | Pass | `TOOL_BY_NAME` throws on duplicate, L908-917 |
| `providerVisibleTools` hides placeholders/no-op agents | Pass | `tools/registry.ts#providerVisibleTools` L968-970; `isAgentAdmitted` L962-964 |
| `exportToolSchemas` provider-facing view | Pass | `tools/registry.ts#exportToolSchemas` L1157 |
| `availableToolsForState` phase/domain/state filters | Pass | `tools/registry.ts#availableToolsForState` L1054-1088; `LIVESTOCK_ONLY_TOOLS` L1041 (includes `mix_tmr`, `sell_product`, `send_to_processing`) |
| `validateToolArgs` at invoke | Pass | `runner/tool-validation.ts#validateToolArgs` L252 |
| `normalizeToolArgKeys` alias mirroring | Pass | `tools/registry-types.ts#normalizeToolArgKeys` L354; applied in `runner/dispatcher.ts#invokeToolCore` |
| `invokeTool` → `invokeToolCore` guards | Pass | `runner/dispatcher.ts#invokeTool` L944, `#invokeToolCore` L1084 (call-id length, JSON, 64 KiB, hash failure key + 3-strike lock, phase gate, labor/dry-run, undefined rejection, owner injury, prereq domains, bankruptcy, schema) |
| Idempotency | Pass | callId + canonical content hash of `{tool,args,phase,round}` (`lat.md/tools.md#Dispatcher sessions`); `lat.md/tool-domains.md#Argument normalization` |
| Batch semantics | Pass | `invokeBatch` applies calls independently in order; no batch rollback (`lat.md/tools.md#Dispatcher sessions`) |
| Horizon clamp | Pass | `runner/dispatcher.ts#clampSleepToHorizon`, `advance_one_day` horizon rejection (`lat.md/tools.md`) |

## 3. Callers of every named helper (section 4)

| Symbol | Definition | Live caller(s) / disposition | Class |
|---|---|---|---|
| `livestockToolEntries` | `tools/livestock/livestock.ts#livestockToolEntries` L88 | spread into `TOOL_REGISTRY` | source-verified |
| `inputsToolEntries` / `mix_tmr` | `tools/registry/inputs.ts` L598 | registered, gated by `LIVESTOCK_ONLY_TOOLS`; handler requires mixer + delivered lots | source-verified |
| `foundationToolEntries` | `tools/registry/foundation.ts` | registered `get_herd_status`, foundation reads | source-verified |
| `observeToolEntries` | `tools/registry/observe.ts` | registered `get_observation` + paged reads | source-verified |
| `manageLivestock` | `tools/livestock/registry-livestock.ts#manageLivestock` | invoked by `manage_livestock` and `manage_water` entries | source-verified |
| `SPECIES_RATIONS` / `TMR_COMPONENTS` | `livestock-ration.ts` L52/L92 | `evaluateRation`, `livestockGuide`, `herdDiscipline`, `feed`, `herdRationProjection` | source-verified |
| `evaluateRation` | `livestock-ration.ts#evaluateRation` L195 | `feedLivestock` L640, `herdDiscipline` L281, `livestock-processing.ts` L316, `herdRationProjection` L4083, `observe-alerts` L4083 | source-verified |
| `thermalBandsForDay` | `livestock-ration.ts` L1121 | `advanceHerdForTick` L228 | source-verified |
| `heatIntakeFactor` | `livestock-ration.ts` L936 | `heatFactorForHerd` L1029/L1042; `advanceHerdForTick` L872; exported publicly | source-verified |
| `sizeWater` | `livestock-ration.ts` L474 | `herdDiscipline` L478; `livestock-tick-helpers.ts` L224 | source-verified |
| `rationSwitchPenalty` | `livestock-ration.ts#rationSwitchPenalty` L444 | `herdDiscipline` L363; `herdRationProjection` L4100 | source-verified |
| `assessBunkSpace` | `livestock-ration.ts#assessBunkSpace` L731 | `feedLivestock` L812; `herdDiscipline` L511; foundation read L400 | source-verified |
| `assessFeedHazard` | `livestock-ration.ts#assessFeedHazard` L375 | `feedLivestock` L720 | source-verified |
| `herdDiscipline` | `livestock-husbandry.ts#herdDiscipline` L168 | `advanceHerdForTick` L855; gain/yield/mortality applied L931-945, L1656 | source-verified |
| `advanceHerdForTick` | `livestock-tick.ts#advanceHerdForTick` | Night livestock system call | source-verified |
| `advanceHerdDetail` | `livestock-detail-tick.ts#advanceHerdDetail` | selected when `detail:'individual'`/cohort (`run-config.ts#resolveLivestockDetail`) | source-verified |
| `SPECIES_LIFECYCLE_BASELINES` / `feedForGainKg` | `calibrated-livestock.ts` L50/L282 | baselines live in FCR/mortality/manure helpers; **`feedForGainKg` advisory only (no caller)** | source-verified |
| `SPECIES_GROWTH_CURVES` / `weightAtAgeKg` | `livestock-growth.ts` L179 | `finalizeHerdTick` L548; cull/auction/sale-gate pricing | source-verified |
| `allocateSequentialShares` / `allocateProportionalShares` | `livestock-reserves.ts` L575/L540 | alias deprecated; authority called via `rollupCohortsHungerThirst` L705 → `livestock-cohorts.ts` L1985 | source-verified |
| `hungerTierForShare` / `thirstTierForShare` | `livestock-reserves.ts` L462/L472 | `tierHeadsNutrition` L583-584 | source-verified |
| `waterFreezeFraction` | `livestock-reserves.ts` L100 | `water-operations.ts` L283/L590, `grazing.ts` L491/L546/L607, `herdDiscipline` L499, `livestock-tick.ts` L314 | source-verified |
| `reserveQualityReport` | `livestock-reserves.ts#reserveQualityReport` L295 | foundation read L384, depth L231, `herdDecisionProjection` L4156 | source-verified |
| `reserveCoverageDays` | `livestock-reserves.ts` L272 | `reserveQualityReport` L361/L373-374, `publishedCoverDays` L381 | source-verified |
| `conditionDrift` | `livestock-reserves.ts` L136 | `livestock.ts#updateLivestock` L305 | source-verified |
| `dailyMortality` | `livestock-reserves.ts` L194 | `livestock-tick-helpers.ts` L448 (settleMortality path) | source-verified |
| `NOMINAL_FEED_VALUE_CENTS_PER_KG` | `livestock-reserves.ts` L61 | `feedQualityFromValue` default L68, `herdRationProjection` L4120 | source-verified |
| `updateLivestock` / `createLivestockSystem` | `livestock.ts` | live daily path through `advanceHerdForTick` | source-verified |
| `assessCopperPoisoning` / `applyCopperPoisoning` | `livestock-nutrition.ts` L558/L781 | `feedLivestock` L748/L766, followups L770/L777, `w3-read-tools` L574, `livestock-movements` L577, tick L1453 | source-verified |
| `mineralBalancingDose` / `supplementMinerals` | `livestock-nutrition.ts` L316/L238 | followups L754/L747 (RF-06 resolved) | source-verified |
| `COPPER_TOXICITY_WITHDRAWAL_DAYS` | `livestock-nutrition.ts` | `applyCopperPoisoning` / disclosure L765/L772, sale gate | source-verified |
| `setForageBudget` / `forageCoverDays` / `applyForageWorkOrderCompletion` | `forage.ts` L1472/L1549/L1310 | `registry-work-order-forage.ts` L240/L252/L323; `crop-operations.ts` L1647; `observe-views.ts` L4318 | source-verified |
| `forageToolEntries` | `tools/registry-work-order-forage.ts` | registered; no private `baleForage` cited as public | source-verified |
| `consumeInventoryQuantity` | `storage-logistics.ts#consumeInventoryQuantity` L873 | `engine/markets.ts` L1053, value-added L1050, specialty L1186+, `forage.ts` L821/L853 | source-verified |
| `livestockSaleGate` | `livestock-sale-gate.ts#livestockSaleGate` L471 | six outlets (see stage-06 matrix) | source-verified |
| `procedureAdjustedSaleCents` | `livestock-sale-gate.ts` L145 | `registry-livestock.ts` L2617/L2797 | source-verified |
| `buildObservation` | `observe.ts#buildObservation` L4013 | observe tool L338, runner/play L176, delegation L123, perf probe L176 | source-verified |
| `herdDecisionProjection` | `observe-alerts.ts#herdDecisionProjection` L4146 | `observe.ts#buildObservation` L4446 | source-verified |
| `noticeEnablingTool` / `namedDeadlines` | `observe-alerts.ts` | normalizes every alert/notice hint into observation (`lat.md/tools.md#Tool contracts and perception`) | source-verified |
| `postLedgerEntry` | `ledger.ts#postLedgerEntry` | called by every settlement path | source-verified |
| `computeNav` | `scoring.ts#computeNav` L1032 | finance tools, lifecycle drivers, replay, facade, scoring | source-verified |
| `assertStateInvariants` | `state/invariants.ts#assertStateInvariants` L127 | dispatcher L1620, tick L117, facade L218/278/333/382/400, scheduler L1578, snapshot/storage/run-store | source-verified |

## 4. Specific correctness checks

| Check | Result | Evidence |
|---|---|---|
| Duplicate tool names | Refused at load | `TOOL_BY_NAME` L908-917 |
| Duplicate lot/session/notice ids | Guarded by high-water marks / once keys | `lat.md/livestock.md#Apiary` (colony high-water), `lat.md/livestock-systems.md#Movement` (movement high-water), `invariants-notice-dedup.ts`, `care.ts#careTaskClaimedThisTick` |
| Integer-kg and litre quantities | Enforced at feed (safe integer), water fill capped at headroom | `registry-livestock.ts` L576-586; `livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`; lat.md/nutrient-herd-detail.md#Reserves and mortality |
| Repeated-call idempotency | callId + canonical hash; copper/residue/fine once keys | `lat.md/tools.md#Dispatcher sessions`; `registry-livestock.ts` L755-761; `livestock-sale-gate.ts#livestockResidueTest` |
| Inventory value removal on debit | Proportional value taken once | `registry-livestock.ts` L899-915; `storage-logistics.ts#consumeInventoryQuantity` |
| Caller-trusted economics | Caller price/grade/transport ignored and echoed | `PRODUCT_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `IGNORED_STRUCTURE_PRICE_ARGS`, auction engine-owned constants |
| Caller-trusted biology (water test/heat) | **FAILED — RF-N1** | `registry-livestock.ts#waterLivestock` L2178-2204 |
| Rollback after rejection | Rejections return original `state`; no partial debit | `feedLivestock` returns `{state,...}` on every guard; sale gate checked before mutation |
| Activation/recovery for queued operations | `activate_work_order` hints, paused-operator recovery, `repair_infrastructure_asset` / `manage_water action=repair` | `lat.md/tool-domains.md#Work-order tools`, `lat.md/tools.md#Observations`, `registry-livestock.ts` L2145 |
| Phase/horizon boundaries | `isToolAvailableInPhase`, `clampSleepToHorizon`, `advance_one_day` horizon rejection | `registry-types.ts#isToolAvailableInPhase`, `runner/dispatcher.ts` |
| Persistence across tick/year boundary | `assertStateInvariants` on commit/tick/snapshot; `finalizeRun` freeze opt-in | `dispatcher.ts` L1620, `tick.ts` L117, `persistence/*`, `run-config.ts`/`facade.ts` |

## 5. What was NOT re-probed

- **No fixed-seed dispatcher probe.** Per the operator's hard constraints and the prompt's optional-probe clause, no `bun test`, no full check chain, no live model provider, and no `--seed 1` dispatcher run was executed. Runtime behavior is **not re-probed**; every claim above is static file/symbol evidence (`source-verified`) or dated documentation (`committed-artifact`).
- **No economic result.** No 365-day NAV/profit figure was produced for the persona. Generic reference profitability (`CHANGELOG.md` L157/L162) is not persona evidence.
- **No source modification.** Only markdown files under `prompt_results/agent-readiness-v6/ration-fcr-farmer/` were written; no source, test, catalog, config or `lat.md/` file was changed.

## 6. Confidence and limits

- The maturity of the codebase (single registry authority, duplicate-name throw, balanced ledger, invariant sweep on commit/tick, state-derived sale gates, explicit advisory labels) makes a **source-only** "not functional" or "critical" verdict unsupportable; no core-loop blocker was found.
- Static analysis cannot prove a dispatcher path *succeeds*; it can prove an impossibility or a defect. The High finding RF-N1 is a trust-boundary defect provable from the feed/water handler source; the Low RF-03 is a data-coverage gap provable from `FEED_COMPOSITION_CATALOG`.
- A future authorized runtime pass should run the ration-FCR persona on `--seed 1` for 365 days, capture NAV/feed spend/treatments/mortality/product receipts, then repeat a second feeding cycle, and separately verify the RF-N1 fix with the regression scenarios in `findings-and-fixes.md`.
