# Verification — sugar beet

Source-derived verification on 2026-12-29 against the current `src/`, `lat.md/` and catalog tree.

**Runtime probes were not run.** No tests, lint, typecheck, `lat check`, full checks or live providers were executed. All technical results below are `source-verified` or `committed-artifact`; no `runtime-probed` claim is made.

## Documentation read

Every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`:

`agent-memory.md`, `api-barrels.md`, `architecture.md`, `catalog-domains.md`, `catalog-loaders.md`, `catalog.md`, `cli-and-operations.md`, `cli-commands.md`, `community-welfare.md`, `compliance-trade.md`, `core-primitives.md`, `crop-operations.md`, `crops.md`, `design-decisions.md`, `engine-support.md`, `enterprise-economics.md`, `environmental-systems.md`, `error-model.md`, `events-markets.md`, `finance-night.md`, `finance.md`, `flowers.md`, `glossary.md`, `information-programs.md`, `invariants.md`, `land-water.md`, `lat.md`, `livestock-systems.md`, `livestock.md`, `machinery-labor.md`, `marketing-channels.md`, `nutrient-herd-detail.md`, `operator-dashboard.md`, `persistence-formats.md`, `persistence.md`, `precision-agronomy.md`, `provenance-integrity.md`, `providers.md`, `public-api.md`, `runner-internals.md`, `runner-scripts.md`, `scheduler.md`, `scoring.md`, `scripts-and-tooling.md`, `season-workflows.md`, `simulation.md`, `spatial-internals.md`, `spatial-realism.md`, `state-model.md`, `state-seams.md`, `testing.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `validity-evidence.md`, `validity.md`, `weather.md`, `web-client.md`, plus root `README.md` and `CHANGELOG.md`.

## Source anchor resolution

| Anchor | File | Symbol present | Live caller chain | Evidence |
|---|---|---|---|---|
| `catalog/data/crops/sugar_beet.json` | yes | n/a | `loadCatalogBundle` → `findCropDefinition` | committed-artifact |
| `catalog/crops.ts#findCropDefinition` | yes | yes | plant/harvest/guide | source-verified |
| `catalog/crops.ts#SPECIALTY_CROP_IDS` | yes | yes (includes `sugar_beet`) | `isSpecialtyCrop` | source-verified |
| `catalog/schemas.ts#CROP_IDS` | yes | yes (`sugar_beet`) | catalog validation | source-verified |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes (`sugar_beet`) | seed guide / plant guardrail | source-verified |
| `catalog/data/equipment.json` `beet_defoliator_lifter` | yes | scope `['sugar_beet']`, `capabilities:['harvest']` | `machineCapabilityVerdict` | committed-artifact |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | no sugar-beet programme | sign/settle specialty contract | source-verified |
| `engine/specialty-contracts.ts#contaminationDowngrade` | yes | yes | specialty settlement (not sugar beet) | source-verified |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes (`sugar_beet` minSoilTempC 4) | warnings / legacy yield timing | source-verified |
| `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | yes | yes (no early tier for sugar beet) | `calibratedPlantingYieldFactor` | source-verified |
| `engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | `crop-completion.ts:853`, `crop-zones.ts` | source-verified |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | `crop-zones.ts:383`; `plantingSeedbedAssessment` | source-verified |
| `engine/timing-curves.ts#CRUSTING_EMERGENCE` / `#crustingEmergenceLossFraction` | yes | yes | `crop-zones.ts#cropWeatherStress`, `get_replant_advice` | source-verified |
| `engine/timing-curves.ts#replantTriggered` / `#replantEconomics` | yes | yes | `get_replant_advice`, `registry-work-order-planting.ts` | source-verified |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` (130) / `#finalPlantingCoverage` / `#FINAL_PLANTING_VOID_FACTOR` | yes | yes | `crop-completion.ts:863`; `registry-work-order-planting.ts:406` | source-verified |
| `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` / `CONTRACT_GATED_CROPS` | yes | yes (sugar_beet) | harvest, observation, `contractSaleMode` | source-verified |
| `engine/timing-curves.ts#contractSettlementMode` / `#CONTRACT_FALLBACK_FACTOR` | yes | yes | harvest settlement, `get_field_status` | source-verified |
| `engine/phenology.ts#createCropStand` | yes | yes | `applyPlantCompletion` | source-verified |
| `engine/phenology.ts#stageForStandGdd` | yes | yes | `advanceCropStandTick` | source-verified |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | **test-only**; live path `advanceCropStandTick` → `advanceFieldCrop` | source-verified (dead in production) |
| `engine/crop-quality.ts#sugarBeetQuality` | yes | yes | `harvestQualityOverlay`, `get_field_status` | source-verified |
| `engine/crop-quality.ts#rootHoldingDays` | yes | yes | `sugarBeetStorability`, `rootHoldingWindowStatus` | source-verified |
| `engine/crop-quality.ts#rootHoldingWindowStatus` | yes | yes | `rootHoldingAlerts`, `get_field_status`, observe slices | source-verified |
| `engine/crop-quality.ts#protectClampLot` | yes | yes | `protectClampPaid` | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | `agronomy.ts` Night | source-verified |
| `engine/crop-quality.ts#harvestQualityOverlay` | yes | yes | `crop-completion-harvest.ts` | source-verified |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | `refinedRotationQualityFactor`, `fieldDiseasePressureFromState` | source-verified |
| `engine/crop-quality.ts#sugarBeetStorability` | yes | yes | `harvestQualityOverlay`, sale overlay | source-verified |
| `engine/postharvest.ts#postharvestProduceGrade` | yes | yes | `processHarvestLot` | source-verified |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | `waterStressStageFor` / agronomy | source-verified |
| `engine/yield.ts#waterStressFactor` | yes | yes | legacy advisory only | source-verified |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | `machineCapabilityVerdict`, harvest order creation | source-verified |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | `configure_machine` | source-verified |
| `engine/harvest.ts#harvestToInventory` | yes | yes | harvest completion | source-verified |
| `engine/harvest.ts#drydownMoisture` / `#moistureDiscountCents` | yes | yes | harvest moisture / elevator dock | source-verified |
| `engine/storage-logistics.ts#binMixingSpoilageShare` / `#siloHeatingRisk` | yes | yes | grain-only storage paths (not sugar-beet root clamps) | source-verified |
| `engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes (`US No. 1`/`US No. 2`/`sample`, `A`/`B`/`C`) | `settledLotPriceCents`, elevator, quotes | source-verified |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | `sell_spot`, `sell_direct`, `spotQuoteForLot`, `sell_product` | source-verified |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | `settle_elevator` (bushel-only; **not reachable for sugar beet**) | source-verified |
| `tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState` | yes | yes | provider surface | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | dispatcher normalization | source-verified |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | dispatcher validation | source-verified |
| `runner/dispatcher.ts#invokeTool` | yes | yes | tool invocation | source-verified |
| `engine/tick.ts#runTick` | yes | yes | phase advance | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | observation build | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | every posting | source-verified |
| `engine/scoring.ts#computeNav` / `#forcedLiquidationNav` / `#scoreFarmRun` | yes | yes | scoring | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | `runTick`, snapshots | source-verified |
| `tools/registry/storage.ts#protectClampPaid` | yes | yes (module-private) | `manage_storage action:protect_clamp` line 2646 | source-verified |
| `tools/registry/storage.ts#PROTECT_CLAMP_COST_CENTS` | yes | yes (1,200) | `protectClampPaid` | source-verified |

## Source-derived calculations (no runtime probe)

| Claim | Calculation | Result |
|---|---|---|
| Sugar-beet holding window | `(short_term_holding_hours.min + max)/48 = (240+720)/48`, clamp 10–30 | 20 days (`rootHoldingDays('sugar_beet')`) |
| Late-planting factor | `1 − (janDay − 111 + 1) × 0.008` for day ≥111; ×0.7 when day >130 | day 111 → 0.992; Apr 30 (120) → 0.920; May 10 (130) → 0.840; day 131 → 0.588 |
| Frost kill band | `FROST_CROP_HARDINESS_C.sugar_beet = 2`; hardiness threshold 2 °C | graded below 2 °C; stand killed at the frost-kill floor (~ −0.2 °C) |
| Sugar/tare example | quality 0.6, N 150, water 0.55, delay 21 | sugar 14.55 %, tare 7.65 % → US No. 2, factor ≈ 0.91 |
| Tare quantity | `quantityFactor = 1 − tare/100`, rounded in `harvestToInventory` | 20 % tare removes 20 % of yield |
| Value-factor cap | `payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` because `settledValueFactor` is not persisted | 1.2 factor with base 4,800 c/t pays ≤ 4,800 c/t (US No. 1 discount 0); F-05 |
| Clamp decay | `idealMonthlyLoss = clamp((1 − storability)×30, .01, .12)`; `monthlyLoss = clamp(ideal × multiplier, .01, .6)`; `targetLoss = 1 − (1 − monthlyLoss)^(elapsed/30)` | storability 0.92 → 2.4 %/30 d; warm ×1.8 = 4.32 %; frozen ×3 = 7.2 %; cap 60 % |
| Clamp sugar/tare | `sugar − elapsed(min 90)·0.015·mult`; `tare + elapsed(min 90)·0.010·mult` | over 30 d protected: −0.45 pts sugar, +0.30 pts tare; frozen: −1.35 / +0.90 |
| Storage double-charge | quantity ×0.90 and price cap ×0.90 after 10 % loss | ≈ 19 % revenue loss (0.81×) → F-06 |
| Contract fallback | unsigned `CONTRACT_FALLBACK_FACTOR = 0.8`; signed coop contract 1.0 | 20 % band loss without an open contract |
| Clamp protection | 1,200 c once; `storability` +0.1 capped 0.95; second call `PRECONDITION_FAILED` | bounded one-time cost; no restoration |
| Post-harvest premium | `wash_pack` +18 %, `hydro_cooler` +12 %, `forced_air_cooler` +10 %, `grader_sizer` +22 %, grade `A` (0 % discount) | laundering path (F-01) |
| Frost exposure of clamp | `−tMinC × 0.005`, cap 0.05, only when a `frost` event is active | −4 °C → 2 %; −8 °C → 4 % (capped 5 %) |

## Frozen replay / year-boundary assertions (source-level)

| Assertion | Basis | Note |
|---|---|---|
| `advancePhase` rolls `day 365 → 1` and `yearIndex+1`; no state reset | `clock.ts#advancePhase` | state is a pure value passed through systems |
| Year-boundary build is deterministic | `runTick` → `advancePhase` then fixed system order, seeded streams | `simulation.md` |
| Clamp continues to age across the boundary | `rootHoldingWindowStatus` and `advanceStoredCropQuality` use `(clock.yearIndex − storedYear)×365 + day − storedDay` | no reset |
| Plow obligation survives and requires a same-year till | `plant_field` checks `createdTick >= state.clock.yearIndex * TICKS_PER_CROP_YEAR`; till clears flag | year-1 till cannot clear year-2 obligation |
| Replay does not double-post sale/ledger | `settledLotPriceCents` pure; sale removes inventory and posts once; `protect_clamp` guards `protected`; harvest summary idempotency key | no duplicate cash/NAV |
| Rotation history keeps 4 seasons | `withFieldHistory` slices to last 4 | 730-day run sees year-1 + year-2 |
| Unharvested carry does not fire for sugar beet | `UNHARVESTED_HISTORY_MARKERS` lacks `sugar_beet`; plant writes no row; day-365 marker writer no-ops | finding F-04 |
| Defoliation state absent | `WORK_ORDER_OPERATIONS` has no `defoliate`; no field/stand field | finding F-03 |

## Explicit non-re-probed statements

- No fixed-seed dispatcher probe was authorized or executed; no `runtime-probed` claim is made anywhere in this report.
- The fixed-seed numbers listed above are derived from current formulas, not observed from a running farm.
- No test, lint, typecheck, `lat check`, full check, or live provider command was run.
- No source, test, catalog, config, `lat.md/`, or other prompt folder was modified.
