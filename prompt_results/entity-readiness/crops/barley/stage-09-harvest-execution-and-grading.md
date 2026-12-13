# Stage 9 - Harvest execution and quality grading

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

A real barley harvest needs a matched grain header on a calibrated combine with concave, fan and ground-speed
settings inside their windows. `checkMachineConfigure`, `headerCoversCrop`, `COMBINE_SETTING_WINDOWS`,
`combineRotorLossPct`, `crackedGrainDockPct`, `applyCombineLoss`, `headerMismatchOutcome` and
`rockIngestionOutcome` must be wired into `applyCropWorkOrderCompletion`/`harvestToInventory`.
Bushel quantities must be integers at 48 lb/bu, the 15% severe gate must hold, and grade, protein,
germination and DON must persist on the lot. `maltingBarleyQuality` must grade `malting` only when protein
is 9-12.5%, moisture <= 13.5%, germination >= 95% and cumulative quality >= 0.75, otherwise `feed`.
Rejected work must roll back rather than mint a lot.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Header must match the crop | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` -> `headerCoversCrop`; `catalog/data/equipment.json` `grain_header_20ft` scope includes `barley` | source-verified |
| Mismatch is priced | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`, `#HEADER_MISMATCH_LOSS_PCT` (18% field loss + 5% dockage), consumed in `harvestToInventory`; split-zone notice in `src/farmbench/tools/registry-work-order-harvest.ts` | source-verified |
| Combine settings window | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `#checkMachineConfigure` | source-verified |
| Rotor/cracked loss | `machinery.ts#combineRotorLossPct`, `#crackedGrainDockPct`; `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (Night) | source-verified |
| Loss applied once | `src/farmbench/engine/harvest.ts#hasCombineLossApplied` single-writer stamp | source-verified |
| Rock ingestion | `harvest.ts#rockIngestionOutcome`, `#ROCK_INGESTION_DAMAGE_CENTS` (25,000 + 2 days downtime), `applyHarvestDowntime` | source-verified |
| Integer bushels | `harvest.ts#harvestToInventory` (`Math.round(harvestedQuantity x mismatch factor)`, safe-integer check) | source-verified |
| 48 lb/bu | `catalog/data/grain-handling.json` barley test weight 48; `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS` | source-verified |
| Severe moisture gate | `harvest.ts#harvestToInventory` wet clock; `src/farmbench/engine/elevator.ts#assertLotSaleable` (15%); sale-side refusal in `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (grade -> sample above severe) | source-verified |
| Grade/protein/germination/DON persisted | `src/farmbench/engine/harvest.ts#HarvestLotInput` (`proteinPct`, `germinationPct`, `donRiskPct`, `fusariumRejected`) -> lot fields at `:937` | source-verified |
| Malting spec | `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` (`MALTING_PROTEIN_BAND_PCT` 9-12.5, moisture >13.5 feed, germination <95 feed, quality >=0.75, DON >= `MALTING_DON_REJECT_RISK_PCT` 50 rejects) | source-verified |
| Harvest malting call | `src/farmbench/engine/crop-completion-harvest.ts` (`maltingBarleyQuality({proteinPct, moisturePct: harvestMoisturePct ?? 12, germinationPct: harvestGerminationPct, cumulativeQuality})`) | source-verified |
| Fusarium rejection overrides malting | `crop-completion-harvest.ts` (`fusariumRejected = timing.grade === 'sample'` -> `maltingGrade = 'feed'`, `maltingFactor = min(..., 0.7)`) | source-verified |
| Plan's 11.5-13.5% spec discrepancy | Prompt plan text vs `crop-quality.ts#MALTING_PROTEIN_BAND_PCT` | historical / source-verified |
| Rollback on rejected work | scheduler completion gate; `applyCropWorkOrderCompletion` only mutates on accepted orders; `src/farmbench/runner/dispatcher.ts#invokeTool` commits replacement state after guards | source-verified |

## End-to-end trace

- **Public tool/action:** `harvest_field`; `create_work_order` harvest; `activate_work_order`.
- **Schema/registration/availability:** `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`;
  per-order settings parsed by `#parseHarvestSettingFields`; `machineCapabilityVerdict` requires a combine and
  a matching header.
- **Handler:** `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> `harvestToInventory`.
- **Engine mutation:** stand removed; lot appended (grain last), straw lot first when `straw_yielding`;
  harvested bushels, grade, protein, germination, DON, fusarium flag, moisture, test weight.
- **Scheduler/Night caller:** `createSchedulerSystem` gates completion; `applyCombineLoss` at Night stamps
  the single loss; `market-system` advances the wet clock.
- **Persisted state/invariants:** lot fields (`grade`, `proteinPct`, `germinationPct`, `donRiskPct`,
  `fusariumRejected`, `storageQuality`), harvest report; invariants.
- **Observation/alert:** `get_inventory` lot quality readout (`readGrainLotQuality`), harvest explain block
  with `yieldLimiters`/`qualitySplit`.
- **Ledger/NAV settlement:** harvest cost posts; lot book value and grade feed later sale.

## Discrepancies

- **BAR-01 (High):** malting is decided on field moisture; no post-drying promotion.
- **BAR-02 (Medium):** germination comes from the planted seed lot.
- **BAR-03 (Medium):** protein is absent unless an in-season N pass was recorded.
- **BAR-04 (Medium):** the test-weight floor is 46 rather than 48.
- **BAR-08 (Low):** the plan's 11.5-13.5% protein spec contradicts the source 9-12.5% band.
