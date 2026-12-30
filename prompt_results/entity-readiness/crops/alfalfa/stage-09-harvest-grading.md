# Stage 9 — Harvest execution and quality grading

**Stage verdict:** Partially functional. The crop-scoped mower, integer-tonne lot, grade ladder
and stand persistence work; wet-baling rejection and hay moisture grading are wrong on the
graded path (F-04, F-05), and zoned rain grading is missing (F-03).

## Public tools and schema

| Tool / action | Handler | Notes |
|---|---|---|
| `harvest_field` (`harvest`) | `createHarvestWorkOrder` → `applyFieldOperationCompletion` → `applyHarvestCompletion` | whole-field or zoned fan-out |
| `manage_forage` (`mow_forage`, `rake_forage`, `bale_forage`) | `createOperationWorkOrder` → `applyForageWorkOrderCompletion` | alternative baling seam |
| `start_work_order` | scheduler `activate_work_order` | binds a capable machine + operator |

## Closed loop trace

| Step | Symbol | Evidence |
|---|---|---|
| Machine capability | `machineCapabilityVerdict` / `harvestImplementCoversCrop` require a `harvest` implement with `crop_scope` including `alfalfa`; a combine header fails with `CROP_SCOPE_MISMATCH` | source-verified |
| Combine rejected | `COMBINE_HARVEST_CROPS` excludes `alfalfa`; `isCombineHarvestCrop` false | source-verified |
| Yield | `harvestedYield = biologicalYield × losses × protectedYieldFactor`; whole-field `Math.round(...)` integer quantity; unit `t` | source-verified |
| Per-cut ceiling | 1.5 t/ac (6 t/ac ÷ 4) | source-verified |
| Quality overlay | `harvestQualityOverlay` → `alfalfaForageQuality` at `crop-quality.ts:1076` | source-verified |
| Grade thresholds | `US No. 1` ≥ 0.85, `US No. 2` ≥ 0.7, else `sample` (`crop-quality.ts:638`) | source-verified |
| Grade persisted | `harvestToInventory` stores `grade` on the lot (`harvest.ts:828`) | source-verified |
| Grade mixing | `worstGrade([... quality.grade, harvestGradeForCrop(...)])` — the grain moisture ladder can override (F-05) | source-verified |
| Rain on windrow | forage seam: `rainHits` feed `harvestQualityOverlay(rainDamagePct = min(1, rainHits*0.5))` | source-verified |
| Wet bale | forage seam refuses ≥22%; graded path accepts (F-04) | source-verified |
| Stand persistence | perennial `applyHarvestFieldChanges` resets GDD/quality, increments `cutIndex`, keeps the stand | source-verified |
| Rejected work | work order stays non-terminal; state unchanged; specific code returned (`CROP_NOT_MATURE`, `PRECONDITION_FAILED`, `FIELD_NOT_TRAFFICABLE`, `FIELD_CROP_WORK_PENDING`) | source-verified |
| Zoned harvest | `settleZonedHarvest` grades each zone independently; keeps `standStatus: 'active'`; increments `cutIndex` | source-verified |

## Observation / settlement

- Path 1 (`harvest_field`): lot `productId: 'alfalfa'`, unit `t`, grade from the overlay; sold by
  `sell_spot` (channel `spot_elevator`, `direct_csa` both list `alfalfa`).
- Path 2 (`manage_forage`): provenance record + ordinary `hay` lot in `kg`; grade from the same
  overlay capped by `baleMustinessGradeCap`; sold by `sell_forage`.
- `get_field_status` publishes `forageStage`, `cutIndex`, `harvestExplain`.

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Crop-scoped mower enforced | pass | source-verified |
| Generic combine rejected | pass | source-verified |
| Integer-tonne lot persisted | pass | source-verified |
| `alfalfaForageQuality` grade ladder persists | pass | source-verified |
| Rain on windrow graded | pass (forage seam), **fail zoned (F-03)** | source-verified |
| Wet baling 22%+ rejected | **fail on graded path (F-04)** | source-verified |
| Rejected work rolls back, no lot minted | pass | source-verified |
| Stand survives a cut (regrowth) | pass | committed-artifact (ALF-12) |
| Correctly-cured hay not over-downgraded | **fail (F-05)** | source-verified |
| Lot grade capped by quality, not relabelable | pass | source-verified |

## Notes

- The `harvest_report` stores `forageFeedFactor` and `rainDamagePct` (whole-field) so the
  settlement math is auditable after the fact.
- `use: 'forage'` on `harvest_field` applies `foragePriceFactor` and is not the same as the
  `manage_forage` baling seam.
