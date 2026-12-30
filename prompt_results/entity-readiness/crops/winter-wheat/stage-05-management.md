# Stage 5 — Management practices: best and worst

## What the source does

- **Seedbed / establishment**: `crop-interventions.ts#plantingSeedbedFactor`
  (population vs target + 0.08 same-year prepared-seedbed bonus) and
  `#downForceEstablishmentFactor` (0.95 outside 40–150 psi, 0.93 high on
  saturated soil, 0.95 light in hard ground, floor 0.85). Planting refuses a
  target far outside the crop population band, and dry-rate→seed-count uses
  `seed-populations.ts#seedRateSeedsPerAcre`.
- **Trafficability and no-till**: `soil.ts#isTrafficable` gates fieldwork;
  `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` sets `no_till: ['till',
  'plow']` and the work-order path refuses a forbidden pass (a no-till field
  cannot silently accept `till`). `set_tillage_system` records the plan.
- **Spraying**: `crop-interventions.ts#sprayCoverageEfficacy` = base × setup ×
  scouting × subLabel − drift; `sprayEfficacyForField` haircuts over-application
  and overlap; `sprayer-hygiene.ts` scales in-date stock; `applySprayDriftComplaints`
  and `reiEntryOutcome` score drift and REI entry. A spray on a crop with a pest
  profile without a scouting read is refused `ENABLING_TOOL_REQUIRED`
  (`SCOUT_REQUIRED`, `enablingTool: 'scout_field'`) by
  `field-work-resistance.ts#sprayThresholdBlock`.
- **Fusarium timing**: `crop-quality.ts#diseaseWindowSprayValue` grants
  fungicide value only inside the head-blight window; the wheat guide's
  `wheatNote` states Feekes 10.5.1 is the only stage earning the protection
  factor. `fusariumTimingAdjustment` prices the timing into the harvest
  `donRiskPct` (early/late sprays lose protection).
- **Fertiliser** (`fertilise_field` → `applyFertilizerWorkOrder`) and lime
  (`apply_lime` → `applyLimeWorkOrder`) mutate soil state; blocked work orders
  remain queueable/refundable and are keyed by order id so replay cannot
  double-charge.
- **Mulch/no-till residue**: `MULCH_BONUS_CROPS` includes `winter_wheat`;
  `applyFieldOperationCompletion` retains residue on till passes and
  `mulchCarryStateForField` publishes the carry state.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Seedbed + downforce priced into establishment | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor` | source-verified |
| No-till refuses till/plow | `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` | source-verified |
| Spray efficacy, drift, REI, scouting gate | `crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome`; `field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Feekes 10.5.1 fusarium window is timing-dependent | `crop-quality.ts#fusariumTimingAdjustment`, `#diseaseWindowSprayValue`, `get_crop_guide.wheatNote` | source-verified |
| Mulch credit reaches harvest/residue state | `timing-curves.ts#MULCH_BONUS_CROPS` | source-verified |
| Planner/sprayer calibration affects outcomes | `machinery.ts#checkMachineConfigure`, `sprayer-hygiene.ts` | source-verified |

## Findings

No new finding. Note: a `spread` or `spray` outside the window is not a hard
refusal (free will) but loses efficacy/protection; scouting is a hard enabling
gate only when the crop has a published pest profile.

## Regression scenarios

- Positive: a fungus spray at the Feekes 10.5.1 window lowers `donRiskPct`;
  the same spray a month earlier does not.
- Negative: a no-till field refuses `till`; a spray with no scouting read is
  refused `SCOUT_REQUIRED` with `enablingTool: scout_field`.

