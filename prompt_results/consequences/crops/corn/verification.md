# Verification — corn

## Evidence identity

Seed `1`, ruleset `standard`, canonical `standard` opening scenario, observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for year-boundary). Runtime behavior **not re-probed**:
no tests, lint, typecheck, `lat check`, full check chain, dispatcher probe or live
provider was run. No operator authorization for a probe was exercised;
`src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` remains untriggered and
no `runtime-probed` claim appears in this folder.

## Evidence base read

- `README.md`, `CHANGELOG.md` (root)
- `lat.md/`: `crops.md`, `crop-operations.md`, `tool-catalog.md`, `tool-plumbing.md`,
  `tools.md`, `scheduler.md`, `weather.md`, `marketing-channels.md`, `events-markets.md`,
  `finance.md`, `finance-night.md`, `scoring.md`, `state-model.md`, `invariants.md`,
  `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`, `design-decisions.md`,
  `architecture.md`, `simulation.md`, `precision-agronomy.md`, `environmental-systems.md`,
  `season-workflows.md`
- Catalog artifacts: `src/farmbench/catalog/data/crops/corn.json`,
  `corn_early.json`, `src/farmbench/catalog/data/grain-handling.json`,
  `src/farmbench/catalog/data/products/seed.json`,
  `src/farmbench/catalog/data/products/fertilizer.json`
- Source anchors listed per finding in `findings-and-fixes.md`
- Prior corn report in this folder: read as **historical** lead only.

## Source-derived checks

All checks are **source-verified** unless marked **committed-artifact**.

1. Catalog identity [committed-artifact]: `corn.json` → GDD base 10 / upper 30 /
   maturity 1,425 C-days, no vernalization; plant Apr 15–Jun 5; optimum Apr 25–May 20;
   harvest Sep 20–Nov 10; 220 bu/ac; 460¢/bu; 33,500 seeds/ac; final stand 0.955; flags
   `row_crop`, `stubble_crop`, `storage_sensitive`; N reference 148 lb/ac; every
   provenance block `confidence: low`. `corn_early.json` → 1,250 C-days, 195 bu/ac,
   harvest Sep 5–Oct 15, N reference 150.
2. Storage identity [committed-artifact]: `STORAGE_SENSITIVE_CROP_IDS` contains both
   `corn` and `corn_early` (`src/farmbench/catalog/crops.ts`, line 256), and
   `parseCropCatalog` rejects a catalog row whose flag disagrees (lines 134–141).
3. Grain handling [committed-artifact]: corn profile 56 lb/bu, safe storage 13–15%,
   elevator drying gate 15%, severe gate 22%, short-term holding 24–48 h; the file
   itself states the values are provisional and unverified.
4. Planting timing: `CALIBRATED_PLANTING_WINDOWS.corn` optimum Jan days 110–125, tiers
   from 131 (0.005/day) and 141 (0.015/day) (`src/farmbench/engine/timing-curves.ts`);
   `calibratedPlantingYieldFactor` is applied in
   `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 852). Arithmetic:
   a May 20 planting (Jan day 140) pays `10 × 0.005 = 0.05`, while
   `plantingWindowsForCrop(crop.id, crop)` displays the catalog optimum ending May 20
   (`src/farmbench/tools/work-order-planning.ts`, lines 223–226).
5. Final planting/insurance: `FINAL_PLANTING_DAYS.corn = 151` (May 31) via
   `RMA_CROP_PROFILES` (`src/farmbench/engine/calibrated-finance.ts`); the catalog planting
   window ends Jun 5 (Jan day 156). Post-May-31 planting is committable but
   `void_uninsured` with `FINAL_PLANTING_VOID_FACTOR = 0.7`
   (`src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`). The two dates are
   different concepts (catalog agronomy window vs RMA final date) and the gap is disclosed
   here rather than silently merged.
6. Frost hardiness: `FROST_CROP_HARDINESS_C` has `corn_early: 2` and no `corn`
   (`src/farmbench/engine/weather.ts`, line 55); default 0 (line 86). Arithmetic:
   at −1 °C, `frostKillFactor(-1, 0)` = 1 − 1/2.2 ≈ 0.545 (survives graded),
   `frostKillFactor(-1, 2)` = max(0, 1 − 3/2.2) = 0 (killed). `isFrostTenderCrop('corn')`
   is false, so `frostHarvestGate` returns ungated.
7. Water stress: `WATER_STRESS_KY.corn = { overall 1.3, V6_V12 0.4, VT_R1 1.5, R2_R5 0.8 }`
   (`src/farmbench/engine/yield.ts`, line 200), consumed via
   `waterStressCropIdFor`/`waterStressStageFor`/`kyForCropStage`/`etDeficitYieldFactor`.
   `waterStressFactor` is documented as advisory with no production caller.
8. Heat: `FLOWERING_HEAT_RULES.corn` threshold 32 °C, kill threshold 38 °C, stage
   `VT_R1` (`src/farmbench/engine/timing-curves.ts`); read by
   `floweringHeatGroup('corn')` → `evaluateCropKillGates`.
9. Continuous corn: `consecutiveCornSeasons` counts prior `corn`/`corn_early` history
   (`src/farmbench/engine/yield.ts`, lines 47–60) and `continuousCornYieldFactor` applies
   −5% / −10% / −15% at 2 / 3 / 4+ seasons (lines 344–360), consumed by
   `harvestedYield` when rotation context is supplied (lines 76–87).
10. Rotation/pathogen: `rotationPathogenPressure` (`src/farmbench/engine/crop-quality.ts`,
    line 1722) enters `refinedRotationQualityFactor` (line 675) as an 8% quality debit;
    `ROTATION_INTERVAL_YEARS.corn = 1` (`lat.md/crops.md`, line 110).
11. Pests: `PEST_PROFILES` has `corn_rootworm` (corn, corn_early), `gray_leaf_spot`
    (corn, corn_early), `waterhemp` (corn, corn_early, soybean) in
    `src/farmbench/engine/pests.ts`; `advancePestPressure` is called from
    `src/farmbench/engine/agronomy.ts` (line 940) and `fieldPestQuality` consumes the
    settled profile.
12. Kill gates: `evaluateCropKillGates` orders frost → drown → hail → drought → heat
    (`src/farmbench/engine/crop-kill-gates.ts`, line 140); a kill persists
    `stage: 'failed'`, `deathCause` and `cumulativeQuality ≤ 0.02`
    (`src/farmbench/engine/agronomy.ts`, failed-stand branch).
13. Standing shatter: `advanceCropStandTick` writes `shatterPct` on mature stands each
    Night (`src/farmbench/engine/phenology.ts`, lines 804–817). Arithmetic:
    `standingShatterPct(365)` = 100 × (1 − max(0, 1 − 365 × 0.004)) = 100%.
14. Standing NAV: `growingCropValueCents` reads `biologicalYieldPerAcre` and net price,
    with no `shatterPct` term (`src/farmbench/engine/crop-valuation.ts`, lines 42–67);
    `scoreFarmRun`/NAV calls it at `src/farmbench/engine/scoring.ts`, lines 1489–1490.
    `harvestShatterFactor` at harvest uses `daysDelayed` from `harvestDelayDays`
    (`src/farmbench/engine/crop-completion-harvest.ts`, line 360;
    `src/farmbench/engine/crop-completion.ts`, line 556).
15. Year-boundary persistence: no rollover code clears an annual `cropStand`; the only
    stand expiry is `expiredPerennial` for perennial valuation kinds at day 365 Night
    (`src/farmbench/engine/agronomy.ts`, lines 1417–1421). `weedSeedbank`,
    compaction, `infectionPressure`, lot moisture/grade and ledger entries live on
    field/soil/lot/ledger records with decay writers, not year-keyed resets
    (`advanceWeedSeedbank` decays toward 0 but does not reset).
16. Unharvested markers: `UNHARVESTED_HISTORY_MARKERS` = `{pumpkin, dry_bean}` only
    (`src/farmbench/engine/field-history.ts`, line 689); penalty 0.06/marker, floor 0.82
    (lines 732–736); the alert builder hardcodes marker→crop at
    `src/farmbench/engine/observe-alerts.ts`, lines 1176–1177.
17. Storage Night chain: `advanceWetHoldingClocks` (market-system line 528),
    per-lot `grainNightShrinkLoss` (line 665), silo-heating loss (lines 654–699),
    `applyCoStoredRiskIndexesNight` (line 755), and `postMarketRealizedLoss` for
    `storage`/`heating` (lines 756–769) are all on the Night tick. `advancedStoredCropQuality`
    is called from the agronomy Night pass (`src/farmbench/engine/agronomy.ts`, line 2196).
18. Sale grade authority: `effectiveGradeForLot` (`src/farmbench/engine/drying.ts`,
    line 1382) is read by `spotQuoteForLot` (`src/farmbench/engine/markets.ts`, line 865),
    the elevator/direct handlers and the Night limit-order path; at
    `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` a lot grades `sample` at every grain outlet
    (`src/farmbench/engine/drying.ts`, line 1472).
19. Wet-bin clock: bin entry stamps `wetHoldingClockAtHarvest` when a corn lot is above
    the 15% safe-storage ceiling and the profile publishes a 24 h minimum
    (`src/farmbench/tools/registry/storage.ts`, line 2744;
    `src/farmbench/engine/drying.ts`, line 1680). The clock is cleared only by
    `clearWetClockIfDry` after drying/aeration.
20. Storage pests: `advanceStoragePestsNight` (`src/farmbench/engine/storage-logistics.ts`,
    line 439) is reached from `advanceInfrastructureNight`
    (`src/farmbench/engine/infrastructure-assets.ts`, line 3167) via
    `src/farmbench/engine/automation.ts`, line 556. `storagePestBuyerGate` (line 615)
    has exactly one caller, `src/farmbench/engine/crop-haul.ts`, line 538; no sale,
    donation or quarantine gate reads `pestContaminated` (F1).

## Authorized probe evidence

None. No probe was requested or granted, so there are no recorded dispatcher calls,
argument hashes or per-tick state hashes to report. `src/farmbench/engine/authorized-probe.ts`
gates recording on explicit authorization and was not exercised.

## Replay and year-boundary assertions (to run when authorized)

- Day 365 snapshot diff: no reset of stand stage/GDD/`shatterPct`, compaction,
  `weedSeedbank`, `infectionPressure`, lot moisture/grade, wet-holding clocks, ledger or
  NAV.
- 730-day corn season: second season plants and harvests; each harvest posts once and the
  harvest-summary key `fieldId:cropId:yearIndex` does not duplicate.
- Unharvested carry: never-harvested corn at day 366 must show an unharvested marker, a
  fitness below 1 for a corn successor, and a growing NAV no greater than realizable value
  (currently expected to fail on the marker and NAV assertions — F2).
- Duplicate completion: replaying the same harvest/drying/haul order id must not mint a
  second lot, a second ledger entry or a second wet-bin hour.
- Contaminated-lot bypass: `sell_spot` on a `pestContaminated` lot must refuse before any
  cash or inventory mutation (currently expected to succeed — F1).

## Explicit non-re-probed statements

- No claim in these documents asserts that a dispatcher path succeeded at runtime.
- Economic figures are catalog-derived ceilings/prices and an arithmetic budget, not
  realized run results.
- Seeds 2 and 3, the 730-day run and `realism_v1` microclimate variants were not executed;
  their claims are derived from shared source paths only.
- The exact opening NAV, opening inventory and seed-specific weather sequence are not
  stated because they were not computed in this pass.
