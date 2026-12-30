# Stage 5 — Application gates and setbacks

**Verdict: Partially functional (source-verified).**

The setback, winter-spread, variance and incorporation gates are state-derived and do change soil nutrients and record violations. The gap is that land application is a synchronous state mutation with no spread work order, no spreader-capacity gate and no labour/machinery cost, so the "insufficient spreader capacity" failure mode has no implementation (MMP-07).

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Setback metres table | `MANURE_SETBACK_M = { waterM: 30, wellM: 30, houseM: 90 }` (`src/farmbench/engine/manure-application.ts:636`) | exact | `source-verified` |
| Calibrated feet table | `MANURE_SETBACK_FT = { highQualityWaterFt: 200, outstandingIowaWaterFt: 800, mitigatedFt: 50, feetToMetres: 0.3048, minimumVegetatedBufferFt: 50 }` (`:649`) | exact | `source-verified` |
| Water-class derivation | `manureSetbackMetres` (`:679`) | ordinary → 30 m; high-quality → 200 ft unless incorporated same date or ≥50 ft buffer → 50 ft; outstanding → 800 ft | `source-verified` |
| Setback check | `manureSetbackCheck` (`:722`) | breach is committable, efficacy × 0.5, records violation | `source-verified` |
| Unknown distances | `registry/manure.ts:536` | missing distances count as a breach (×0.5, `manure_runoff` violation) | `source-verified` |
| Winter rules | `MANURE_WINTER_RULES` (`:141`), `manureWinterSpreadAssessment` (`:281`) | snow-covered Dec 21–Apr 1 (days 296–365, 1–32) at ≥10 cm; frozen Feb 1–Apr 1 (338–365, 1–32); only liquid `thousand_gallons` CFO `> 500` AU | `source-verified` |
| Provisional calendar ban fallback | `isWithinProvisionalWinterManureBan` (`:119`) | day ≥ 296 or ≤ 32 when no calibrated context | `source-verified` |
| Variance authority | `manureVarianceActive` (`:183`) + `issueManureVariance` (`:223`) | state-issued `emergency_dnr_variance` for the crop year only; caller boolean is echoed in `ignoredArgs` | `source-verified` |
| Volatilization / incorporation | `manureVolatilizationLossFraction` (`:389`), `manureIncorporationTiming` (`:793`) | 0.05 / 0.225 / 0.4 bands; late surface broadcast ×0.7 | `source-verified` |
| Nutrients | `calculateManureNutrients` (`:533`), `MANURE_PROFILE_BANDS` (`:38`) | lb/ton or lb/1,000 gal; profile validation | `source-verified` |
| Soil effect | `applyNutrients` + `withOrganicMatter` (`registry/manure.ts`) | field soil N/P/K and OM mutate on success | `source-verified` |
| Freeboard gate | `manureStorageSafe` (`waste-system.ts:450`) called from `registry/manure.ts` and `manureAlerts` | full store ×0.5 and `manure_runoff` violation | `source-verified` |
| No spreader gate | `apply_manure` handler (`registry/manure.ts`) | returns `laborMachineryAndSpreadingCost: 'not_modeled'`; no machine/implement/crew binding and no work order | `source-verified` → **MMP-07** |
| Manure record | `validateManureApplicationRecordUnits` (`:464`) | validates applied == available − volatilized and per-acre consistency | `source-verified` |

## Segment trace

| Step | Symbol | Result |
|---|---|---|
| Boundary | `validateToolArgs` (`tool-validation.ts:252`) with generated schema (`input-schema-fallbacks.json` keys for `apply_manure`) | accepts `herd_id`/`herdId`, `field_id`/`fieldId`, `manure_kg`/`manureKg`, `application_method`, `hours_to_incorporation`, setback and winter args; `animal_unit_capacity` echoed as `ignoredArgs` |
| Handler | `applyManure` (`registry/manure.ts`) | checks herd → field → integer-positive kg ≤ pool → acres ≤ field → method; computes nutrients; applies daylight weather/`field.soil.temperatureC`; runs setback, incorporation, freeboard and repeat-runoff gates; applies N/P/K; draws herd pool and storage; appends `ManureApplicationRecord` with `storageDrawn: true`; returns `applicationRules` display projection |
| Night | `advanceManureStorageNight` → `appliedTodayKg` | skips `storageDrawn` records so the same kg is not drawn twice |
| Invariant | `assertManureApplicationRecords` (`manure-invariants.ts:27`) | nutrient accounting, clock consistency, unique ids |
| NAV | `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:596`) | soil N/P/K ratios reprice the signed soil-quality NAV bucket (8,000¢/acre, capped 1.1×) |

## Notes and findings

- **MMP-07 (Medium):** no spread work order, no spreader-capacity gate, no spreading labour cost. `apply_manure` is a direct synchronous mutation, so the requested "insufficient spreader capacity" failure mode cannot occur.
- **MMP-16 (Low):** `apply_manure` has no `REQUIRED_TOOL_ARGS` entry; an empty call returns `UNKNOWN_FIELD`/`UNKNOWN_ID` instead of a boundary `VALIDATION_ERROR` naming the missing group.
- Note (not a defect): setback and winter breach are "free will with fines" by design — the action commits with halved efficacy and a violation record for the inspection lottery, so the gate is consequential rather than blocking.
