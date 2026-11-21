# Stage 4 - Application

## Intended behavior

Application converts manure into N/P/K via species profiles, subject to setback distances, incorporation timing/volatilization, and winter-spread bans ([environmental-systems#Manure application](../../lat.md/environmental-systems.md), [crops#Nutrients and fertilizer](../../lat.md/crops.md)). Named symbols: `calculateManureNutrients`, `MANURE_PROFILE_BANDS`, `validateManureProfile`, `manureSetbackCheck`, `manureSetbackMetres`, `manureVolatilizationLossFraction`, `manureWinterSpreadAssessment`, `isWithinProvisionalWinterManureBan`, `manureIncorporationTiming`.

## What works now (seed-1 verified)

All helpers are real, deterministic and unit-correct in `src/farmbench/engine/manure-application.ts`:

- `calculateManureNutrients` (`:423-514`) derives N/P/K from `MANURE_PROFILES`/`MANURE_PROFILE_BANDS` (`:37-97`) with canonical units and converts lb/acre to kg/ha. Direct probe (dairy, 5,000 kg, 20 ac) returned `profileId: 'dairy_liquid_slurry'`, `totalNitrogenLb: 31.7`, `appliedNitrogenLb: 16.56`.
- `validateManureProfile` (`:316-352`) enforces band and unit identities; `validateManureApplicationRecordUnits` (`:355-398`) enforces mass balance and per-acre units. The `apply_manure` tool calls both and throws if the record fails (`manure.ts:371-382,549-569`).
- Volatilization bands: `manureVolatilizationLossFraction` returns 0.02 immediate vs 0.4 surface (probe); `manureIncorporationTiming` returns `onTime:false, efficacyFactor:0.7` for surface broadcast past 96 h (probe).
- Winter rule: `manureWinterSpreadAssessment` (`:172-248`) probes as `prohibited:true` for liquid CFO manure at 800 AU on day 10 with snow/frozen, and `applicable:false` at 400 AU (correctly scoped to liquid CFO >500 AU).
- Setbacks: `manureSetbackMetres` (`:554-580`) gives 200/50/800 ft classes; `manureSetbackCheck` probes `breach:true, efficacyFactor:0.5` for high-quality water at 40 m.
- `apply_manure` settles real state: it writes a `ManureApplicationRecord` to `extendedSystems.compliance.manureApplicationRecords`, mutates field soil via `applyNutrients` + organic matter, debits `herd.manureKg`, and applies efficacy-scaled nutrients. Probe on day 4 with a winter-ban day returned `OK` with a record and `violations: 1`, and field N rose `+0.0186 kg/ha` - free-will-with-fines is implemented (`manure.ts:383-504,517-613`).

## What is broken / missing now

**Setback distances are not agent-controlled (F5).** `apply_manure` feeds `manureSetbackCheck` from `field.distanceToWaterM / distanceToWellM / distanceToHouseM` in static field state (`manure.ts:465-481`), not from tool arguments. The default seed-1 field `F-001` carries none of these attributes (probe: field JSON has only id/acres/soil), so every setback check passes by default. The agent may only choose `water_class`, `incorporated_within_24h_same_date`, and `permanent_vegetated_buffer_ft` to mitigate a *water* setback; it cannot choose where on/near the field it spreads. "Spread inside setbacks" is therefore an inert decision on the opening. Fix: accept optional `distance_to_water_m/well_m/house_m` args (field values as defaults), ensure fields carry realistic distances, and surface them in observation.

**Provider-facing schema omits required arguments (F4).** `exportToolSchemas()` for `apply_manure` lists properties such as `action`, `field_id`, `herd_id`, `species`, `quantity`, `unit`, `distanceKm` but **not** `manure_kg`, `manureKg`, `application_method`, `applicationMethod`, `water_class`, `snow_cover_cm`, `animal_unit_capacity`, `hours_to_incorporation`, or the buffer/incorporation flags. The advertised schema is `additionalProperties:false`, so a provider/native tool caller following it cannot build a valid call. Direct `invokeTool` succeeds only because `validateToolArgs` uses the broad `validationInputSchema` (`tool-validation.ts:30-33`, `registry.ts:360-399`). Fix: add an explicit `inputSchema` to `apply_manure` or extend `TOOL_ARG_KEYS_BY_NAME['apply_manure']` plus `REQUIRED_TOOL_ARGS` with its real arguments.

**Split winter rule is opt-in (F8).** `manureWinterSpreadAssessment` is only invoked when the agent supplies one of `snow_cover_cm/ground_frozen/animal_unit_capacity/emergency_dnr_variance` (`manure.ts:389-416`); otherwise the coarse calendar-only `isWithinProvisionalWinterManureBan` (`:426-434`) is used for all manures. The calibrated snow-covered/frozen-ground split is therefore advisory unless the agent volunteers inputs. Fix: derive `animalUnitCapacity` from `manureManagementStatus` and snow/frozen from weather automatically when not supplied.

**Note (working as designed):** application labor, machinery and spreading cost are explicitly `'not_modeled'` and nutrients `'provisional'` in the tool result (`manure.ts:605-612`). Productivity value of manure is therefore small (see Stage 7).
