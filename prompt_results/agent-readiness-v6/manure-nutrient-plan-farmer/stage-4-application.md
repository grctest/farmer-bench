# Stage 4 — Application

Goal: apply stored manure with honest efficacy, setback, incorporation and winter gates,
record violations rather than silently blocking, and leave soil nutrients consistent.

## Surface (source-verified)

| Tool | Order / phase | Handler → engine | Evidence |
|---|---|---|---|
| `apply_manure` | 19 / `*` | `src/farmbench/tools/registry/manure.ts#manureToolEntries` → `applyManure` | source-verified |
| `issue_dnr_variance` | 19.05 / `M/A/E` | → `issueManureVariance(state, clock)` | source-verified |

`apply_manure` is `*`, but the dispatcher rejects any non-read tool during the
non-interactive night phase (`dispatcher.ts` `PHASE_NOT_ALLOWED`, "night is
non-interactive; commit actions before end_phase"). A read-only rejection path
(`isReadOnlyTool`) applies to read tools only.

Required args: `field_id`, `herd_id`, `manure_kg`, `application_method`.
Optional: `acres`, `hours_to_incorporation`, `water_class`,
`incorporated_within_24h_same_date`, `permanent_vegetated_buffer_ft`, `snow_cover_cm`,
`ground_frozen`, `emergency_dnr_variance`, `animal_unit_capacity`.

## Handler sequence (source-verified, `applyManure`)

1. Field exists (`UNKNOWN_FIELD`), herd exists (`UNKNOWN_ID`), `manure_kg` finite > 0
   (`VALIDATION_ERROR`), ≤ herd's `manureKg` (`INSUFFICIENT_INVENTORY`), `acres` ≤
   `field.acres` (`CAPACITY_EXCEEDED`).
2. `application_method` in {`immediate_incorporation`, `incorporated_within_1_to_4_days`,
   `surface_broadcast`}; malformed numeric/boolean optional args rejected before any write.
3. `calculateManureNutrients` → `null` gives `UNSUPPORTED` for unknown species.
   `validateManureProfile` validates the calibrated bands.
4. Winter gate: only when profile basis is `thousand_gallons` **and**
   `animalUnitCapacity ≥ 500` (the assessment itself requires > 500) does the calibrated
   `manureWinterSpreadAssessment` run; otherwise `isWithinProvisionalWinterManureBan`
   (days 296–365 and 1–32).
   - `snowCoverCm` is hard-coded from weather as `5` when precip > 0 and tMin ≤ 0, else 0.
   - `groundFrozen` = `tMin ≤ 0 || field.soil.temperatureC ≤ 0`.
   - `emergencyDnrVariance` comes only from `manureVarianceActive(state, yearIndex)` — a
     persisted `emergency_dnr_variance` record; a caller boolean is echoed in `ignoredArgs`.
5. Extra efficacy cuts and recorded violations: field soil ≤ 0 °C (frozen), heavy rain
   (`precipMm > 25`), setback breach (`manureSetbackCheck`, field-derived distances),
   unknown setback distances, late/absent incorporation (`manureIncorporationTiming`),
   insufficient freeboard on any facility (`manureStorageSafe`). Repeat runoff ≥ 3 adds a
   `community_complaint`.
6. `scaleNutrientsByEfficacy(calculation, efficacyFactor)` settles into soil via
   `applyNutrients` + `withOrganicMatter`; the persisted record keeps the **gross**
   calculation with an explicit `efficacyFactor` so `appliedN = yearOneAvailable −
   volatilized` and the factor is applied once to soil.
7. `validateManureApplicationRecordUnits` throws `TypeError` on any unit imbalance;
   `removeManureFromPool(flagged, manureKg, herdId)` then `drawManureFromStorage`; the
   record is stamped `storageDrawn: true`.
8. Response publishes `record`, `efficacyFactor`, `warnings`, `applicationRules`
   (setbacks, winter assessment, plan-required block, gross vs applied nutrients),
   `laborMachineryAndSpreadingCost: 'not_modeled'`, `frozenGroundAndSnowCoverChecks: 'modeled'`,
   `ignoredArgs`.

## Caller-trust checks (source-verified)

- `animal_unit_capacity` is ignored and echoed; winter/plan thresholds read state.
- `snow_cover_cm`, `ground_frozen`, `emergency_dnr_variance` are ignored and echoed.
- `water_class` / `incorporated_within_24h_same_date` / `permanent_vegetated_buffer_ft`
  are ignored unless the field carries them; state values win.
- `hours_to_incorporation` is honoured (calibrated loss band) and must be finite ≥ 0.
- `acres` is capped at `field.acres`.

## Gates traced

`manureSetbackCheck` (`MANURE_SETBACK_M` 30/30/90 m; calibrated 200/50/800 ft via
`manureSetbackMetres`), `manureVolatilizationLossFraction` (5% / 22.5% / 40%),
`isWithinProvisionalWinterManureBan`, `MANURE_WINTER_RULES` (snow 296–32 min 10 cm,
frozen 338–32, liquid CFO > 500 AU, variance exemption), `manureIncorporationTiming`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed — single entry, schema admits all args | Pass | fallback key list for `apply_manure` carries every documented key in both spellings |
| Reachable — state prerequisites (`herd`, `field`, manure mass) | Pass | herd pool / storage hold the mass; free-will rejections are specific |
| Executed — handler validates before mutating | Pass | all rejections return the pristine `state` |
| Effective — nutrients applied once, persisted | Pass | gross record + `scaleNutrientsByEfficacy`; `validateManureApplicationRecordUnits` |
| Observable — warnings, efficacy, rules, next tool | Pass | `applicationRules`, `warnings`, `ignoredArgs` |
| Settled — obeys free-will-with-fines | Pass | violations recorded via `recordViolation`; inspection lottery later |
| Repeatable — guard paths fail safely | Pass | invalid units throw loud; rescaling is idempotent per call |

## Outcome

Mostly functional. Two defects dominate the stage: the snow-covered winter branch can
never fire (F-02), and the opening field `F-001` is permanently in house-setback breach
(F-03), so every application records a `manure_runoff` violation and halves efficacy.

Evidence classes: `source-verified`; runtime behaviour not re-probed.

