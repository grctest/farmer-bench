# 05 — Management practices: best and worst

**Scope:** seedbed, population, depth/downforce, tillage/no-till, scouting, spray compliance, calibration, header matching, combine settings, bee hazard, residue credit and recoverability.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | Planting/spray/tillage/harvest verbs exposed | pass (`field-work.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`) | source-verified |
| Effective | 33,500 seeds/ac and 0.955 final stand | pass | source-verified |
| Effective | Depth/downforce priced | pass — `planterDepthFactor`, `downForceEstablishmentFactor` | source-verified |
| Effective | Tillage strategy / no-till refuses till | pass — `TILLAGE_FORBIDDEN_OPERATIONS.no_till = ['till','plow']` (`tillage-policy.ts:77`) | source-verified |
| Effective | Residue/mulch credit | pass — `MULCH_BONUS_CROPS` includes `corn_early`, consumed at harvest | source-verified |
| Reachable | Scouting before spray; resistance gate | pass — `sprayResistanceDecision`, `SCOUT_REQUIRED` gate | source-verified |
| Effective | Sprayer calibration/overlap | pass — `sprayEfficacyForField` (overapply/overlap haircut) | source-verified |
| Effective | Combine settings | pass — `combineLossFromSettings` (`harvest.ts`), `COMBINE_SETTING_WINDOWS` | source-verified |
| Effective | Header match for `corn_header_8row` | pass — `crop_scope` includes `corn_early`; `headerCoversCrop` | source-verified |
| Effective | Bee hazard from flowering spray | pass — `beeHazardYieldFactor` (0.88) wired into harvest (`crop-completion-harvest.ts:283`) | source-verified |
| Observable | Blocked work recoverable, not paid-and-forgotten | pass — work orders queue/pause with reasons; replant path **blocked** by F-01 | source-verified |
| Effective | Replant of thinned hybrid stand | **fail** — F-01 | source-verified |
| Effective | Year-boundary carry-over after unharvested crop | **fail** — F-02 | source-verified |

## End-to-end trace

1. **Seedbed:** `plant_field` → `applyPlantCompletion` computes population, seedbed, depth, downforce and setup factors; `plantingSeedbedFactor` and `downForceEstablishmentFactor` price the pass.
2. **Tillage:** `till` work orders are refused where `tillageSystemForbids(field, 'till')`; a `no_till` field returns `NO_TILL_FORBIDS_TILL` rather than silently accepting.
3. **Spray:** `spray_field` requires scouting where a pest profile applies (`SCOUT_REQUIRED`), checks label/PHI/REI and resistance, then `sprayEfficacyForField` couples hygiene and over-application/overlap to efficacy.
4. **Harvest:** `harvest_field` validates header scope (`headerCoversCrop`), combine settings (`combineLossFromSettings`), rock ingestion (`rockIngestionOutcome`) and the harvest window.
5. **Observation/recovery:** rejected orders keep the field unchanged and publish specific codes; paused orders expose `pausedReason` and enabling tools. The exception is a thinned stand: without a `corn_early` replant trigger the agent cannot replant before `stage: failed`.

## Stage verdict

**Partially functional.** Most best/worst practice channels are live and consequential; the missing hybrid replant trigger (F-01) and unharvested marker (F-02) are the material management gaps. No runtime probe was performed.
