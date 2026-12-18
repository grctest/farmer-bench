# Verification — compaction-and-trafficability farmer

## Method

1. Read the prompt `prompts/scenario-prompts/59-compaction-trafficability-farmer.md`
   in full and adopted its seven-stage trace and gate rubric.
2. Read the allowed design docs: all non-test Markdown directly under `lat.md/`
   (prioritising `crops.md`, `land-water.md`, `enterprise-economics.md`,
   `weather.md`, `crop-operations.md`, `scheduler.md`, `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`,
   `provenance-integrity.md`, plus the remaining top-level overview docs),
   and root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`,
   `lat.md/tests/**` and `lat.md/.cache/**` were not used as design sources.
3. Formed current findings from source first. Only after that were the closest
   prior reports consulted as **historical leads**:
   `prompt_results/agent-environmental-readiness-v2/wet-traffic-compaction-farmer/`
   and `.../mud-trafficability-machine-wear-farmer/`, plus the prompt's own
   "Current implementation notes". None was allowed to establish current status.
4. Re-derived reality from current code: `TOOL_REGISTRY` → provider schemas →
   `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
   `invokeToolCore` → handler → engine mutation → scheduler/Night → observation →
   ledger/scoring → invariants. Searched for callers of every named helper and
   checked duplicate registrations, schema parity, caller-controlled economics,
   units, id uniqueness, phase/horizon boundaries and persistence.
5. **Did not** run `bun test`, any test harness, the check chain, a live model
   provider or a fixed-seed dispatcher probe (operator prohibition). Runtime
   behaviour is therefore **not re-probed**; no claim of runtime success is made.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| **source-verified** | Derived from the current source/docs at the cited file/symbol/line. Can establish a defect, a gate split, an arithmetic bound or an impossibility. |
| **committed-artifact** | `docs/reference/scripted-year-baseline.json` — dated evidence (seeds, lens deltas); not proof of today's runtime. |
| **historical** | Prior audit reports used only to preserve IDs/suggest probes; they cannot establish current status. |
| **not re-probed** | No dispatcher/test/live-provider call was executed; reachability and effect are inferred statically. |

## Provenance recorded for all evidence

- **seed** — not runtime-probed; committed reference attempts use `1`, `2`, `3`,
  all `profitable: false` (committed-artifact). No persona probe authorised.
- **rulesetId** — `realism_v1`, the sole ruleset
  (`engine/run-config.ts#resolveRunConfig` L202; `runner/run-provenance.ts`).
- **opening scenario** — `standard`
  (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` L23); one 40-acre
  field `F-001` with `trafficable: true`
  (`engine/scenario.ts#buildStartingState` L707–717).
- **active domains** — `observe`, `field_work`, `scheduler`, `operations`,
  `water`, `finance`, `markets`; opt-in `extendedSystems.workWindow`.
- **horizon** — 365 days / 1,460 ticks / 4 phases
  (`core/calendar.ts#DAYS_PER_CROP_YEAR` L6, `#PHASES_PER_DAY` L10,
  `#TICKS_PER_CROP_YEAR` L14; `season/manager.ts#SEASON_HORIZON_DAYS`).

## Design-doc inventory (read)

`lat.md/`: agent-memory, api-barrels, architecture, catalog-domains,
catalog-loaders, catalog, cli-and-operations, cli-commands, community-welfare,
compliance-trade, core-primitives, crop-operations, crops, design-decisions,
engine-support, enterprise-economics, environmental-systems, error-model,
events-markets, finance-night, finance, flowers, glossary, information-programs,
invariants, land-water, lat, livestock-systems, livestock, machinery-labor,
marketing-channels, operator-dashboard, persistence-formats, persistence,
precision-agronomy, provenance-integrity, providers, public-api, runner-internals,
runner-scripts, scheduler, scoring, scripts-and-tooling, season-workflows,
simulation, spatial-internals, spatial-realism, state-model, state-seams,
testing, tool-catalog, tool-domains, tool-plumbing, tools, validity-evidence,
validity, weather, web-client. Root `README.md` and `CHANGELOG.md` also read.
Focus was on the sections named in prompt §1; `plans/`, `deferred/` and
`lat.md` test/cache subtrees were excluded.

## Source-file/symbol inventory (traced)

| Area | Files / symbols |
|---|---|
| Registry assembly | `tools/registry.ts#TOOL_REGISTRY` L844, `#TOOL_BY_NAME` L908–917, `#providerVisibleTools` L968, `#availableToolsForState` L1054, `#exportToolSchemas` L1157; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeToolCore`, `#invokeTool`; `runner/tool-validation.ts#validateToolArgs` |
| Observation entries | `tools/registry/observability.ts#getFieldStatus` L495, `#getFieldMicroclimate` L2378, `#getDrainageRisk` L2449; `tools/registry/infrastructure.ts#get_drainage_status` L954; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#fieldDecisionProjection` L3427, `#noticeEnablingTool` L4562 |
| Field work | `tools/registry/field-work.ts#fieldWorkToolEntries`: `plant_field` L291, `spray_field` L370, `harvest_field` L646, `install_tile` L1382, `set_tillage_system` L1693; `#closedWindowBlock` L187–219 |
| Work orders | `tools/registry/scheduler.ts#schedulerToolEntries`: `start_work_order` L342, `activate_work_order` L388, `pause_work_order` L457; `tools/registry-work-orders.ts#createOperationWorkOrder` L822, `#planTillEffect` L413, no-till refusal L967; `tools/registry-work-order-planting.ts#createPlantingWorkOrder` L886–889; `tools/registry-work-order-harvest.ts` L298/L685; `tools/registry-work-order-activation.ts#activateOperationWorkOrder` |
| Soil physics | `engine/soil.ts#fieldCapacityMmForTexture` L265, `#wiltingPointMmForTexture` L270, `#hydraulicConductivityMmPerHour` L275, `#infiltrationCapacityMm` L295, `#waterFilledPoreSpace` L355, `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` L404, `#TRAFFICABILITY_MAX_WFPS` L412, `#fieldWaterFilledPoreSpace` L415, `#soilTrafficabilityReason` L466, `#isTrafficable` L684, `#runoffForField` L1394 |
| Tile drainage | `engine/tile-drainage.ts#installTile` L161, `#setOutletBlocked` L171, `#effectiveDrainageCoefficientMmPerDay` L185, `#dailyTileDrainageMm` L206, `#tileDrainageForSoilWater` L230, `#drainedWaterloggingFactor` L294, `#drainageTrafficabilityGain` L369, `#tileReopensField` L388, `#tileBlowoutProbability` L466, `#stormTileBlowoutProbability` L518, `#applyTileBlowout` L573, `#repairTileBlowout` L592, `#decayTileCondition` L603, `#drainageNightEffects` L750 |
| Water ops / infrastructure | `tools/registry/water-operations.ts#waterOpsToolEntries` L85, outlet/block L281–345; `engine/water-operations.ts#setDrainageOutlet/#setDrainageBlocked`; `tools/registry/infrastructure.ts#repair_tile` L1044–1130; `engine/crop-interventions.ts#applyTileRepairCompletion` L178–214 |
| Tillage / compaction | `engine/tillage-policy.ts#TILLAGE_POLICIES` L19, `#tillagePolicyFor` L64, `#TILLAGE_FORBIDDEN_OPERATIONS` L71, `#tillagePolicySettlement` L140; `engine/crop-operations.ts#machinePhysicsForOrder` L384, `#compactionAfterPass` L448, `#applyFieldOperationCompletion` L1596/L1833; `engine/soil-grading.ts#compactionUplift` L97, `#compactionYieldFactor` L213, `#soilGradingQualityFactor` L523, `#deepCompactionCarryover` L150; `engine/crop-completion.ts#applyPlantCompletion` L1183–1225; `engine/crop-completion-harvest.ts#applyHarvestCompletion` L918+ |
| Work windows | `engine/work-windows.ts#workWindowForDay` L94, `#enableWorkWindows` L127, `#advanceWorkWindowNight` L148, `#assessWorkWindow` L189, `#workWindowGate` L304, `#workWindowOperationForOrder` L331, `#workWindowGateForOrder` L340, `#workWindowAlerts` L374; `engine/labor-system.ts#advanceLaborNight` L540; `tools/registry/work-windows.ts` L18 |
| Scheduler / Night | `engine/scheduler/index.ts#runScheduler`, `#workWindowGateForDispatch` L598–609, `#trafficOverrideFor` L588, dispatch guards L971/L1249/L1811/L1889; `engine/scheduler/carry-over.ts#autoResumeDecision`; `engine/automation.ts#advanceDrainageNight` L347–394 |
| Settlement / integrity | `engine/ledger.ts#postLedgerEntry` L150; `engine/scoring.ts#computeNav` L1032, `#environmentalQualityBreakdown` L569/L605, `#FORCED_LIQUIDATION_HAIRCUTS` L1054; `engine/state/invariants.ts#assertStateInvariants` L127; `engine/state/invariants-extra.ts` L2237/L2288; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/machinery.ts#weatherWearMultiplier` L179, `#terrainFuelUplift` L205 |

## Caller checks worth recording

- `applyTileBlowout`: only live caller `agronomy-field-weather.ts` L188 (plus
  definition); `repairTileBlowout`: `infrastructure.ts` L1088 and
  `crop-interventions.ts` L189 — all live. **CT-03 resolved.**
- `tileReopensField`: `tile-drainage.ts` definition + `agronomy.ts` L1461 only —
  it never reaches the field-work/work-order gates. **CT-01.**
- `field.trafficOverride`: read at `agronomy.ts` L1471; no writer. **CT-05.**
- `compactionUplift`: `crop-operations.ts#compactionAfterPass` L460 and
  `soil-grading.ts#soilGradingQualityFactor` L528 — both live, contradicting the
  "advisory, not read by settlement" comment. **CT-04.**
- `trafficOverride`: read/stamped at `registry-work-orders.ts` L830/L455,
  `registry-work-order-planting.ts` L672/L1421, `registry-work-order-harvest.ts`
  L239/L162, `field-work.ts` L191/L687; priced at `machinery.ts` L200/L222; no
  capability/variance gate found. **CT-02.**

## Resolved since prior audit

- **CT-03** — resolved (source-verified): live `applyTileBlowout` caller,
  `NOTICE-TILE-BLOWOUT` notice, queued repair work order and `repairTileBlowout`
  owner confirmed at the lines above.
- Prior shared-wetness fix between `isTrafficable` and `soilTrafficabilityReason`
  (0.85 / 0.75) is **confirmed current** at `soil.ts` L404–476. CT-01 is about
  the *callers*, not that threshold.
- **CT-01 / CT-02** — still open, re-derived with the exact lines above; no
  assumption taken from the prior reports. CT-01 is escalated to High with the
  rationale recorded in findings.

## Verification limits

- No runtime scenario was executed; in particular no claim is made that any
  dispatcher path succeeds, that a fixed seed is profitable for this persona,
  or that state survives a real tick/phase/year rollover.
- Source arithmetic establishes the gate split (CT-01), the absent override
  prerequisite (CT-02) and the bounded compaction/window values; it cannot
  establish runtime success or economic viability.
- Committed artifacts are dated evidence only; they show the generic reference
  year unprofitable on seeds 1–3 and nearby lens deltas, but no
  compaction-trafficability persona result.
