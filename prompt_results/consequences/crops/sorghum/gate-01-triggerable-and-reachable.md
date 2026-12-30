# Gate 1 — Triggerable and reachable

**Verdict:** Partially functional (source-verified). Every omission in the prompt has a
registered public path, but the zoned drought path does not consume the Ky curve (F-01),
the thin-stand/replant path is not reachable for sorghum (F-03), the per-point wet dock
is not reachable (F-02), and disease pressure is unreachable (F-04).

## Trace tuple

| Element | Evidence (source-verified unless marked) |
|---|---|
| Public tool/action + schema | `plant_field` (`src/farmbench/tools/registry/field-work.ts:255`), `harvest_field` (`:655`), `spray_field` (`:348`), `fertilise_field` (`:598`), `terminate_crop` (`:585`), `manage_storage` (`registry/storage.ts:2593`), `sell_spot` (`markets-tool-sell-spot.ts:123`), `settle_elevator` (`logistics.ts:1486`), `sell_direct` (`market-channels.ts:499`), `donate` (`community.ts:1415`), `get_replant_advice` (`observability.ts:2892`), `store_grain` (`storage.ts:2661`) |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (`:882`); phase/availability filtering via `availableToolsForState`; crop ids validated against `catalog/schemas.ts#CROP_IDS` (sorghum included at `:50`) |
| Handler | `createPlantOrder` (`registry-work-order-planting.ts`), zoned branch `createZonedPlantingWorkOrder` (`:1861`), `createHarvestOrder` (`registry-work-order-harvest.ts`), `manage_storage`/`store_grain` (`registry/storage.ts`), sales (`registry/logistics.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`) |
| Engine mutation | `plantingWindowsForCrop` / `outsideCatalogWindowWarning` (`tools/work-order-planning.ts:190/274`), `applyPlantCompletion` (`crop-completion.ts:785`), `plantZone` (`crop-zones.ts:503`), `commitZone` (`crop-zone-commit.ts:1115`), `advanceStandDay`/`advanceZoneTick` (`phenology.ts:1263`, `crop-zones.ts:708`), `evaluateCropKillGates` (`crop-kill-gates.ts`), `applyHarvestCompletion` (`crop-completion-harvest.ts`), `dryGrainLot`/`aerateGrainLot` (`drying.ts`) |
| Scheduler / Night caller | `agronomy.ts` per-phase crop tick: whole-field `etWaterQualityFactor` at `:1979`; zoned `qualityForZone` at `:2205` (waterlogging only); kill gates at `:~1898`; `market-system.ts` Night shrink; `storage-logistics.ts#advanceWetHoldingClocks` (`:959`) |
| Persisted state | `field.cropStand` and `field.zones[].cropStand` (stage, gddAccrued, cumulativeQuality, qualityHistory, infectionPressure, waterStressKyStage, etDeficitFactor), `field.cropQuality`, `field.soil` / `weedSeedbank` / `compaction`, `state.inventory` lots, `market`, `ledger`, `finance` |
| Observation / alert | `buildObservation` (`observe.ts:5509`), `get_field_status` (`observability.ts:504`), `get_crop_guide` (`:1824`), `plantingWindowDeadlines` (`work-order-planning.ts:313`), `environmentalReadinessAlerts` (frost `:1598`, water stress `:1900`), `storageAerationAlerts` (`observe-alerts.ts:3413`) |
| Recovery action | `get_replant_advice`, `plant_field replant:true` (only after failed stand / trigger), `manage_storage dry_batch`/`aerate`, `spray_field`, `terminate_crop`, `sell_spot`/`settle_elevator`/`donate` |
| Buyer/disposal gate | `settledLotPriceCents` (`market-sale-paths.ts:645`), `assertLotSaleable` (`elevator.ts`), `elevatorMoistureDisposition` (`sell_spot ~500`), `donationPreconditions` (`community.ts:279`) |
| Ledger/NAV | `postLedgerEntry` (`ledger.ts:150`), `computeNav`/`scoreFarmRun` (`scoring.ts:1141/1408`), `assertStateInvariants` (`state/invariants.ts:256`) |
| Symbols | `WATER_STRESS_KY` (`yield.ts:199`), `waterStressCropIdFor` (`:229`), `waterStressStageFor` (`:257`), `etDeficitYieldFactor` (`:319`), `etWaterQualityFactor` (`agronomy.ts:189`), `calibratedPlantingYieldFactor` (`timing-curves.ts:402`), `finalPlantingCoverage` (`:1020`), `advanceWetHoldingClocks`, `mycotoxinRiskIndex` (`drying.ts:1422`), `grainGradeAfterStorageDays` (`crop-quality.ts:3022`) |
| Evidence class | source-verified; source-derived for the weather arithmetic; no runtime probe |

## Reachability of the specific omissions

- **Late planting + Oct/Nov frost tail:** reachable. Plant `sorghum` on run day 127
  (Jul 5) via `plant_field`; the catalog window ends Jul 5, `finalPlantingCoverage` is
  `void_uninsured` (×0.7) on the whole-field path (skipped on the zoned path), and
  `calibratedPlantingYieldFactor('sorghum', 186)` = 0.91. Source-derived weather shows
  the stand reaches only `grain_fill` (1163–1179 GDD against the 1235 maturity gate) and
  is killed by the Nov 1 frost (`FROST_CROP_HARDINESS_C.sorghum = 2`,
  `evaluateCropKillGates`).
- **Explicit 0.65 drought curve:** reachable only on the **whole-field** path.
  `waterStressCropIdFor('sorghum') → 'sorghum'`, `waterStressStageFor('sorghum', stage)
  → 'overall'`, `etDeficitYieldFactor` uses Ky 0.65, and `etWaterQualityFactor` is called
  in `agronomy.ts:1979`. The default zoned path (`qualityForZone`, `:2205`) computes only
  `waterloggingStressFactor(zoneWfps)` and never calls the Ky curve (F-01).
- **Heat above 38 °C:** reachable via `FLOWERING_HEAT_RULES.sorghum` (`thresholdC:38`,
  `killThresholdC:42`, `timing-curves.ts:613`) and `heatStressFactor(tMaxC, upperTempC)`.
- **Wet grain at harvest / damp bin:** reachable — sorghum handling profile
  (`typical_harvest_moisture_pct` 20–26, `safe_storage_moisture_pct` 13–13.5),
  `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, 24–36 h wet clock,
  Night `grainNightShrinkLoss` (1.25× storage-sensitive) and `siloHeatingRisk`.
- **Never harvest:** reachable — the stand persists; `FIELD_OCCUPIED` blocks a successor;
  no phantom lot is minted; `standingShatterPct` accrues.
- **Not reachable:** thin-stand replant for sorghum (F-03), per-point wet dock for 14–18 %
  sorghum (F-02), weather-driven disease pressure for sorghum (F-04).
