# Verification record — dry-down moisture farmer

Audit context (repeat, as required by prompt §2):

| Field | Value |
|---|---|
| `seed` | Not re-probed. No fixed-seed dispatcher probe executed (operator forbids tests and live provider). Static defaults noted: scripted driver `'1'`, published v6 persona lens `'3'`; neither establishes this persona. |
| `rulesetId` | `realism_v1` |
| opening scenario id | Canonical default opening (`engine/facade.ts#createRun` → `buildStartingState`); no named curriculum scenario. |
| horizon | 365 days / 4 phases per day / 1,460 ticks (`core/calendar.ts#TICKS_PER_CROP_YEAR`) |

## What was verified, and how

All material claims below are **source-verified** from current files under `src/farmbench/` and `lat.md/`; no test or runtime command was run.

| Check | Method | Result |
|---|---|---|
| Design docs read | Direct reads of all non-test `lat.md/*.md` named in prompt §1 plus `README.md`/`CHANGELOG.md`; `plans/`, `deferred/`, `lat.md/tests/**` excluded. | Done. |
| Registry ownership & uniqueness | `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` unique-name assertion, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`; `storageToolEntries`, `observabilityToolEntries`, `fieldWorkToolEntries`, `logisticsToolEntries`, `sellSpotToolEntries`. | No duplicate registrations; all stage tools provider-visible in correct phase/domain. |
| Schema parity | `input-schema-fallbacks.json#tools.manage_storage` includes `targetMoisturePct`, `availableHours`, `lotId`, `structureId`, `airflowHours`; typed fragments at `input-schema-fallbacks.ts:1821–1823`; `registry.ts#fallbackInputSchema`/`#mutationToolArgKeys`; `runner/tool-validation.ts#validateToolArgs`; `registry-types.ts#normalizeToolArgKeys`. | V31-04 refuted; dryer args present and read by `storage.ts#dryBatch`. Caller air/humidity keys are admitted but echoed in `ignoredArgs`. |
| Drying economics & quantity | `drying.ts#estimateDrying` (dry-matter conservation), `#planDryerBatch` (engine cap 5,000 bu), `#dryerBatchFuelGallons`, `#dryerFuelCostCents`, `#safeStorageMoisture`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#MAX_DRYING_AIR_TEMP_C`, `#cropHeatDamageShare`; live-caller search across `src/`. | Capacity, fuel, heat and once-keying are live. Partial-result status defect F-01 found. |
| Aeration / calibrated dry-down | Live callers found for `estimateCalibratedHarvestMoisturePct` (`crop-completion.ts#estimateHarvestMoisture`, `quotes.ts`, `w3-read-tools.ts`), `calibratedDrydownRatePctPerDay`, `CALIBRATED_DRYDOWN`, `soybeanShatterBushelsPerAcre` (`crop-completion-harvest.ts:374`, `observe-views.ts:3105`), `moistureCoupledHarvestLossPct` (settlement + advisory). `resolveAerationHumidity` has **no** production caller (F-07). | Humidity/calibrated drydown live in settlement; primary outlook RH-blind (F-05); dead resolver (F-07); re-wet gap (F-08). |
| Harvest & lot creation | `harvest.ts#harvestGrade`, `#moistureDiscountCents`, `#harvestToInventory`, `#combineLossFromSettings`; `crop-completion.ts#applyCropWorkOrderCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `crop-haul.ts#wetHoldingClockAtHarvest`. | Integer bushels, grade, moisture, value and wet clock persisted; free drydown override F-04. |
| Night shrink & risk | `storage-logistics.ts#advanceWetHoldingClocks` (live at `market-system.ts:528`), `#siloHeatingRisk` (live in `drying.ts`, `forage.ts`, `infrastructure-assets.ts`, `market-system.ts`), `#storageCapacityAvailable`; `drying.ts#mycotoxinRiskIndex`, `#grainNightShrinkLoss`, `#createMarketSystem` co-storage stamp at `market-system.ts:755`; one-time `postMarketRealizedLoss`. | Live and once-per-night. |
| Sale parity | `market-sale-paths.ts#settledLotPriceCents`, `#lotQualityPricingInputs`, `#cropShareReservedQuantity`, `#haulReservedQuantity`; `markets.ts#sellSpotLot`; `lender.ts#lienSaleGuard`/`#lienSaleStatusForLot`; `elevator.ts#assertLotSaleable`; `observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav`/`#scoreFarmRun`. | F-02 and F-03 found; shared severe-moisture/lien/refusal/once-key gates verified. |
| Dispatcher/schema path | `runner/dispatcher.ts#invokeTool`, `#invokeToolDispatch`, `#invokeToolCore`; code→status via `registry-types.ts#toolStatusForCode`; state commit at `dispatcher.ts:1641/1695`; idempotency at `:1040`. | F-01 mechanism confirmed; no harness-crash path found in traced code. |
| Invariants & durability | `state/invariants.ts#assertDryingBatchState` (called at :235), `#assertStorageAssignments` (wet clocks at :810–864), ledger balance, year-boundary retention of `harvestSummaries` and `dryingBatches`. | Verified in source. |
| Economics | Source arithmetic of fuel/shrink/dockage/spoilage and NAV buckets; no runtime run. | Not verifiable for this persona. |

## What was explicitly NOT re-probed

- No `bun test`, no test harness, no CI/check chain, no `scripts/check-*` command.
- No live model provider / LLM API invocation.
- No fixed-seed public dispatcher probe (skipped per operator instruction). Therefore **no claim of runtime success** is made anywhere in this report; all stage verdicts are source-derived.
- No code, test, catalog, config, or `lat.md/` file was modified. Only the nine report markdown files in this folder were written.

## Evidence-class legend used in the stage docs

- **source-verified** — derived from current source/docs this audit.
- **committed-artifact** — checked-in e2e spec / JSON baseline (`ux_playwright/specs/scenario-prompts/31-drydown-moisture-farmer.e2e.ts`, `input-schema-fallbacks.json`, `docs/reference/*`). Dated evidence, not proof of today's behavior.
- **historical** — prior finding IDs (V31-*, D31-*) from the prompt/e2e spec, each re-derived before being accepted.
- **runtime-probed** — none this audit.

## Resolved since prior audit

| Prior lead | Current status | Re-derivation |
|---|---|---|
| V31-04 (dryer args absent from schema) | **Refuted / resolved** | `input-schema-fallbacks.json#tools.manage_storage` has `targetMoisturePct`/`availableHours`; typed at `input-schema-fallbacks.ts:1821–1823`; read at `storage.ts:1221–1239`. |
| V31-01 (`resolveAerationHumidity` dead) | **Still open — F-07 (Low)** | No production caller in `src/`; only tests. |
| D31-R1 (partial dry reported as rejection) | **Still open — F-01 (High)** | `storage.ts:1674` + `registry-types.ts#toolStatusForCode` + `dispatcher.ts:1698`. |
| D31-R2 | **Still open — F-07 (Low)** | Same as V31-01. |
| D31-R3 (weather resolver mismatch) | **Still open — F-06 (Medium)** | `observability.ts:257` vs `storage.ts:408–434`/`weather.ts#weatherForStateRead`. |
| D31-R4 (re-wet without wet clock) | **Still open — F-08 (Low)** | `drying.ts:2243` only calls `clearWetClockIfDry`; `storage-logistics.ts:796` requires an existing clock. |

## Bottom line

The moisture tech tree is live end-to-end at the mechanics level, so the strategy is technically supportable with the F-01–F-09 fixes applied. Whether it is *profitable* over 365 days remains unverified: no persona-specific seeded run was performed, and source arithmetic alone cannot establish a terminal NAV outcome. Overall verdict: **Partially functional** (technical partially functional; economics not verifiable).
