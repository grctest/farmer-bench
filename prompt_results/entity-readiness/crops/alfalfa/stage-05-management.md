# Stage 5 — Management practices: best and worst

**Stage verdict:** Partially functional. Seedbed, depth, down-force, forage-cutter scope and
blocked-work recovery are real; the wet-baling hard gate and the zoned establishment/soil-temp
gates are missing (F-04, F-07, F-08), and there is no alfalfa pest/inoculation step.

## Public tools and schemas

| Practice | Tool / action | Schema / gate |
|---|---|---|
| Seedbed prep | `start_work_order` (till) | same-year prepared seedbed → `plantingSeedbedFactor` |
| Planting | `plant_field` (`plant`) | seed rate 17.5 lb/ac, depth, down-force, target population |
| Scouting | `scout_field` | weed seedbank ladder; no alfalfa pest profile |
| Spray | `spray_field` | label/PHI/resistance gates |
| Cutting | `manage_forage` (`mow_forage`) or `harvest_field` | calf-scoped `forage_cutter` (mower) |
| Baling | `manage_forage` (`bale_forage`) | moisture, storage capacity |
| Storage | `manage_storage` / `manage_forage` | barn/field/bag/bunker |

## Closed loop trace

| Practice | Engine path | Evidence |
|---|---|---|
| Prepared seedbed | `plantingSeedbedFactor` + `SEEDEBED_ESTABLISHMENT_BONUS_PCT` (0.08, same-year only) in `crop-completion.ts` | source-verified |
| Depth | `PLANTER_DEPTH.alfalfa = { optimalIn: 0.5, lossPerIn: 0.3 }` in `timing-curves.ts:780` | source-verified |
| Down-force | `downForceEstablishmentFactor` from `crop-interventions.ts`; 40–150 psi clean band | source-verified |
| Population | `seedPopulationForCrop` 200k seeds/lb; 17.5 lb/ac → 3.5M seeds/ac | source-verified |
| Stand fraction | `typical_final_stand_fraction = 0.5` folds into `yieldPotential` on the whole-field path | source-verified |
| Forage cutter scope | `harvestImplementCoversCrop` accepts `kind: 'mower'` with `crop_scope` containing `alfalfa`; `machineCapabilityVerdict` returns `CROP_SCOPE_MISMATCH` otherwise | source-verified |
| Combine rejected | `COMBINE_HARVEST_CROPS` excludes `alfalfa` (`harvest.ts:507`) | source-verified |
| Wet baling (forage seam) | `baleForage` refuses ≥22% with `WET_BALING_COMBUSTION_RISK` (`forage.ts:1068`) | source-verified |
| Wet baling (graded path) | `harvest_field` does **not** refuse a ≥22% hay lot (F-04) | source-verified |
| Out-of-calibration cutter | `workerSkillFactor` and machine condition feed settlement value | source-verified |
| Blocked work recoverability | refused orders keep state unchanged and return codes with `enablingTool` | source-verified |

## Bad-practice / guard behaviour

- Wet/frozen seedbed: trafficability blocked unless `trafficOverride`; the cold-soil gate is
  zoned-only (F-08).
- Forcing an untrafficable field: `trafficOverride` accepts the cost (mud wear/fuel).
- Cutting into an approaching rain: the forage seam's `projectForageWindrows` gives a
  `daysToBaleWindow` and `rainRiskDays` forecast; the graded path computes rain damage for
  whole-field harvest only (F-03).
- Wet baling at 22%+: blocked only on the forage seam; the graded `alfalfa` lot escapes (F-04).

## Evidence matrix

| Requirement | Result | Evidence class |
|---|---|---|
| Prepared seedbed bonus | pass | source-verified |
| 17.5 lb/ac, 0.5 stand fraction | pass | source-verified |
| Depth + down-force priced | pass | source-verified |
| Cutter crop-scoped, combine rejected | pass | source-verified |
| Interventions change persisted state | pass | source-verified |
| Blocked work remains recoverable | pass | source-verified |
| Wet baling hard rejection on every path | **fail (F-04)** | source-verified |
| Zoned establishment factor | **fail (F-07)** | source-verified |
| Soil-temperature gate on whole-field planting | **fail (F-08)** | source-verified |
| Inoculation step | not implemented (no alfalfa inoculant seam) | source-verified |
| Pest profile for scouting | not implemented (no `PEST_PROFILES.alfalfa`) | source-verified |

## Notes

- `scout_field` runs for alfalfa against the weed seedbank ladder; without a pest profile the
  spray scouting precondition is skipped (`sprayThresholdBlock`).
- No `src/` or catalog change is implied by this audit; the gaps are recorded for the owner.
