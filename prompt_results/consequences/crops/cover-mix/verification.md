# Verification — cover mix (`cover_mix`)

## Non-re-probed statement

No runtime behavior was re-probed. Under the audit contract's default, no fixed-seed
public-dispatcher probe was executed, no operator authorization was requested or
used, and no tests, lint, typecheck, `lat check`, full check chain or live provider
was run. There is **no** `runtime-probed` evidence in this folder. Every
behavioural claim is `source-verified` (current source and caller chain) or
`committed-artifact` (shipped catalog JSON). Prior `prompt_results/` text is
`historical` only and never used as proof of current behaviour.

## Sources read

- `lat.md/` non-test docs (all directly under `lat.md/`, notably
  `crops.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`,
  `tools.md`, `scoring.md`, `invariants.md`, `environmental-systems.md`,
  `state-model.md`), root `README.md`, `CHANGELOG.md`.
- Current source anchors listed in the prompt; every cited symbol was resolved
  against the tree (table below).
- Prior `prompt_results/consequences/crops/cover-mix/` reports as historical
  leads only.

## Symbol resolution (all `source-verified`)

| Prompt anchor | Resolved |
|---|---|
| `src/farmbench/catalog/data/crops/cover_mix.json` | committed artifact: 750 GDD 0/25, window Sep 1–Oct 5, `interseed_allowed: true`, rye 70 / clover 16 / radish 7 lb/ac, `nitrogen_credit_lb_ac: 38`, `base_price: null`, `soil_service_credit_cents_ac: 5000`, harvest kind `season`/`spring` |
| `catalog/crops.ts#findCropDefinition` | yes (line 236); null guard via `isCatalogCropId` |
| `catalog/schemas.ts#CROP_IDS`, `#isCatalogCropId` | yes; `cover_mix` in `CROP_IDS` |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes; `cover_mix` band 1,000,000–5,000,000 seeds/ac; rows 18k rye / 60k clover / 25k radish |
| `catalog/grain-handling.ts` | yes; `cover_mix` handling class `cover_crop` (zero moisture / null drying gates) |
| `engine/intercropping.ts#INTERCROP_PROFILES`, `#terminateIntercrop`, `#grazeCoverCrop`, `#intercropFactor`, `#intercropAlerts` | yes; `cover_mix` profile 4,600¢/ac, competition 0.6, N 43 kg/ha, forage `COVER_MIX_FULL_BIOMASS_KG_HA` (6,178) |
| `tools/registry/intercropping.ts` | yes (`plant_intercrop` order 151, `graze_cover_crop` 152, `terminate_intercrop` 153, `get_intercrop_status` 154) |
| `tools/registry-work-orders.ts#COVER_TERMINATION_CROP_IDS` | yes (module-private `const`, `['cover_mix','alfalfa']`) |
| `tools/registry-work-order-planting.ts` | exists; `plant_intercrop` is **not** here — it lives in `registry/intercropping.ts` (prompt anchor imprecise) |
| `engine/soil.ts#coverCropNitrogenCredit`, `#advanceWeedSeedbank` | yes (3% N concentration; escaped 0.06, controlled 0.18, cover 0.05 per day, 0..1 clamp) |
| `engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `#rotationPathogenPressure` | yes; `canola` is the only ineligible successor; `cover_mix` is a legume predecessor (line 706) |
| `engine/scoring.ts#soilServiceCreditCents` | yes; memo-prefixed `other_income` credits, de-duped by memo |
| `engine/state/field-state.ts` (`weedSeedbank`, `serviceCreditPostedYearIndex`) | yes |
| `engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor` | yes |
| `engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics` | yes; `cover_mix` optimal 258, 0.001/0.003 per day, min temp 4 °C, final day 278, void factor 0.7 |
| `engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate` | yes; `COVER_MIX_FULL_BIOMASS_KG_HA = 6178`, `coverMixGddFraction`, `coverMixBiomassKgHa`, `coverMixStageForStand` |
| `engine/harvest.ts#harvestToInventory` | yes; refuses `handlingClass === 'cover_crop'` or null base price |
| `engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes; null base price → `UNSELLABLE_CROP` refusal |
| `engine/elevator.ts#buildSettlementTicket` | yes |
| `engine/food-safety.ts#traceabilityComplete` | yes |
| `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` | yes |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes |
| `runner/tool-validation.ts#validateToolArgs` | yes |
| `runner/dispatcher.ts#invokeTool` | yes |
| `engine/tick.ts#runTick` | yes |
| `engine/observe.ts#buildObservation` | yes; `FieldObservation.coverMix` typed; populated in `observe-views.ts` |
| `engine/ledger.ts#postLedgerEntry` | yes; `SOIL_SERVICE_CREDIT_MEMO = 'cover_mix soil service credit'` |
| `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | yes |
| `engine/state/invariants.ts#assertStateInvariants` | yes |

## Source-derived arithmetic checks

- `FULL_BIOMASS`: `6178 kg/ha` (`COVER_MIX_FULL_BIOMASS_KG_HA`).
- `N credit` full: `38 lb/ac × 1.12085 = 42.59 kg/ha` (rounded `42.6`).
- `N` at 50% `biomassFraction`: `round(38 × 1.12085 × 0.5) = 21 kg/ha`.
- `service credit` (whole field): `5,000 × field.acres` cents; 40 ac =
  `200,000¢`. On a failed stand with `biomassFraction = 0` the credit is still
  `200,000¢` (F11).
- `residue` at full biomass: `round(6178 × 0.6) = 3,707 kg/ha`.
- `weedSeedbank` on termination: `old × 0.85` (fixed).
- `grazing`: floor `800 kg/ha`; consumption `min(avail − 800, 25 × head × days)` kg/ha;
  feed value `NOMINAL_FEED_VALUE_CENTS_PER_KG` (`30¢/kg`) per consumed kg × acres;
  labour cost `max(1, round(consumedKgHa × 0.4))` cents.
- `interseed cover_mix`: `forageKgHa` + `6,178` immediately; `terminateIntercrop`
  N `= 43` kg/ha flat; residue `= 0.6 × 6,178 = 3,707 kg/ha`.
- `interseed seed cost`: `4,600 × field.acres` cents (plus labour on graze).
- Zoned termination: `N = 0`, `service credit = 0` (F1).

## Replay and duplicate-completion assertions (`source-verified`)

- **Whole-field completion once**: `applyFieldOperationCompletion`
  (`case 'terminate_cover'`) removes `field.cropStand` in the returned state;
  a replayed `applyCoverTermination` with no `cropStand` computes
  `wholeFieldCover = false`, `zonedCredit = 0` and returns state unchanged.
- **History idempotence**: `withFieldHistoryOncePerCropYear` returns the field
  unchanged when a `(crop_mix, yearIndex)` row exists.
- **Ledger idempotence**: `soilServiceCreditCents` uses `uniqueBy(posting.memo)`
  and the memo is `${SOIL_SERVICE_CREDIT_MEMO}: ${fieldId} year ${yearIndex}`, so
  duplicate postings add no extra NAV.
- **Work-order replay**: `scheduler/index.ts` only runs completion on a
  transition to `complete`; `committedZones` guards zoned commits
  (`applyZoneCompletion`); `applyZoneDECommit` `case 'terminate_cover'` returns
  state if `zone.cropStand === undefined`.
- **No harness faults**: tool refusals are returned as codes
  (`UNPRICED_CROP`, `UNSELLABLE_CROP`, `PREDONDITION_FAILED`, `FIELD_OCCUPIED`,
  etc.); `harvestZone`/`harvestToInventory` throw `ToolInputError`, which
  `classifyToolError` maps to `VALIDATION_ERROR`.

## Year-boundary assertions (`source-verified`, 730-day reasoning)

- `clock.ts#advancePhase` only rolls `yearIndex += 1, day = 1`; it does not reset
  `field.cropStand`, `forageKgHa`, `weedSeedbank`, `residueKgHa`, `fieldHistory`,
  `serviceCreditPostedYearIndex` or the ledger.
- A standing cover persists as `FIELD_OCCUPIED` for the next `plant_field`; no
  silent clearing exists except a frost kill (`frostHardinessForCrop
  ('cover_mix') = -8 °C`, `evaluateCropKillGates`).
- `fieldHistory` keeps the last four seasons; the credit guard
  (`hasHistoryRecordForCropYear`) and the ledger memo key include `yearIndex`, so
  a new year is a new field-year (one credit per field-year, no cross-year
  double-post).
- Missing: `UNHARVESTED_HISTORY_MARKERS` has no `cover_mix` entry, so no rollover
  marker or alert exists (F5).

## Authorized probe evidence

None. No operator authorization was given or used; the probe section is
intentionally empty.

## Known source/documentation discrepancies found

- Prompt lists `plant_intercrop` under `tools/registry-work-order-planting.ts`;
  the live handler is in `tools/registry/intercropping.ts` (tool config) and
  `engine/intercropping.ts#plantIntercrop` (engine).
- `lat.md/crops.md` claims `terminateIntercrop` banks the catalog N credit
  "including on zoned fields" and that `applyFieldOperationCompletion` accepts
  `ResidueFate` when supplied; the latter is true in code but no live caller
  passes it, and the zoned `terminate_cover` path never reaches
  `applyCoverTermination`.
- `crop-zones.ts#LEGUME_N_CREDIT_LB_AC.cover_mix = 30` is inconsistent with the
  catalog's 38 lb/ac (F16).
