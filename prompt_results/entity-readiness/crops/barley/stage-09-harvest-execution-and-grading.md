# Stage 9 — Harvest execution and quality grading

Result: **partially functional**. Evidence class: `source-verified`.

A real harvest needs a matched grain header, calibrated combine, in-window
concave/fan/ground-speed, integer bushels at 48 lb/bu, the 15% severe-moisture
gate, and persisted grade/protein/germination/DON. The malting gate itself is
correct; **the grade is fixed from field moisture at harvest with no
post-drying recheck** (BAR-H3).

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `harvest_field` / harvest work order with `headerId`, concave/fan/speed settings; `checkMachineConfigure`, `configure_machine`. |
| Reachable | pass | Header mismatch refused at booking unless explicitly acknowledged; work binds or queues. |
| Executed | pass | `applyCropWorkOrderCompletion` → `applyHarvestCompletion` → `harvestToInventory` mints one lot per order, idempotent. |
| Effective | pass | Combine loss, cracked grain, dockage, sprout, DON and grade change the lot and cash. |
| Observable | pass | `harvestExplainView`, `harvestSummaries`, lot quality readouts, reject codes. |
| Settled / durable | pass | Lot is persisted with grade, protein, germination, DON, test weight; invariants check quantity/moisture. |
| Repeatable / economical | partial | Rejected work rolls back; drying cannot recover malting grade at spot (BAR-H3). |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Header / settings | `machinery.ts#checkMachineConfigure` (849), `#headerCoversCrop` (984), `#COMBINE_SETTING_WINDOWS` (1703), `#combineRotorLossPct` (1724), `#crackedGrainDockPct` (1753); `harvest.ts#headerMismatchOutcome` (453), `#rockIngestionOutcome` (516) | Mismatched header / out-of-window settings cause field loss, cracked-grain dock, rock damage and downtime. | source-verified |
| Loss application | `machinery-system.ts#applyCombineLoss` (1498) with once-stamp `#hasCombineLossApplied`; `harvest.ts#applyCombineLoss`, `#combineLossFromSettings` | Single-writer stamp stops the Night pass charging the same lot twice. | source-verified |
| Lot mint | `harvest.ts#harvestToInventory`, `crop-completion-harvest.ts:1407–1469` (`L-<order.id>` id) | Integer bushels, 48 lb/bu, header mismatch loss, dockage, engine-derived bruise/sprout/variety/programme identity. | source-verified |
| Malting grade | `crop-quality.ts#maltingBarleyQuality` (1930): protein 9–12.5%, moisture ≤13.5%, germination ≥95%, cumulativeQuality ≥0.75, DON ≥50 or `fusariumRejected` → feed; `crop-completion-harvest.ts:978–1007` calls it with `moisturePct: harvestMoisturePct ?? 12` and `resolvedSeedGerminationPct(...)`. | The spec gate is correct and state-derived. | source-verified |
| Grade composition | `crop-completion-harvest.ts:1446–1464` `worstGrade([...maltingGrade, harvestGradeForCrop(...), ...])` | A failed malting spec downgrades the lot to `feed`; PHI violation samples it. | source-verified |
| DON | `crop-completion-harvest.ts:1151–1164` `donRiskPct = round(diseasePressure*100)`; `fusariumRejected = timing.grade === 'sample'`; `crop-quality.ts#donAdjustedMycotoxinRisk` | Unsprayed high-pressure head blight forces DON rejection on the lot. | source-verified |
| Refusal gate | `crop-quality.ts#cropQualityRefusal` (2309), `market-sale-paths.ts#saleRefusalFor`, `#CROP_QUALITY_REFUSED_CODE` | A caller grade label cannot clear a persisted refusal. | source-verified |
| Post-dry regrade | `crop-quality.ts#grainGradeAfterDrying` (2812) only regrades `'high moisture'` → US No. 1/2/3; `drying.ts#dryGrainLot` (788) calls it | **BAR-H3:** a `feed` lot never regrades to `malting` after drying. | source-verified |
| Rejected work rollback | `dispatcher.ts#invokeToolCore` validation/idempotency, `registry-work-orders.ts#maybeActivateCropWorkOrder` | Rejected orders do not mint a lot or post cash. | source-verified |
| Severe gate / identity | `grain-handling.json` barley severe 15%; `settledLotPriceCents` samples above severe gate; lot carries variety/programme | Pass. | committed-artifact / source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Combine/header/settings wired into harvest for barley | `machinery.ts`, `harvest.ts`, `crop-completion-harvest.ts` | source-verified | pass |
| Integer bushels @48 lb/bu, 15% severe gate, grade/protein/germ/DON persisted | `harvestToInventory`, `grain-handling.json`, `settledLotPriceCents` | source-verified | pass |
| `maltingBarleyQuality` uses 9–12.5 / ≤13.5 / ≥95 / ≥0.75 and DON reject | `crop-quality.ts#maltingBarleyQuality` | source-verified | pass |
| Plan 11.5–13.5 spec discrepancy surfaced | `plans/new_info.md:48` (11.0–13.0 protein), inherited 11.5–13.5 in audit digests | historical + source-verified | **fail — BAR-L1** |
| Rejected work rolls back | `dispatcher.ts#invokeToolCore` | source-verified | pass |
| Dried lot can recover malting grade | `grainGradeAfterDrying` | source-verified | **fail — BAR-H3** |

## Findings

- **BAR-H3 (High)** — malting grade judged on field moisture at harvest with
  no post-drying recheck; drying is not a recovery path at spot.
- **BAR-L1 (Low)** — plan/source malting-spec drift not reconciled.
- **BAR-M1 (Medium)** — germination gate uses the planted seed lot (see stage 11
  trace and `findings-and-fixes.md`).
