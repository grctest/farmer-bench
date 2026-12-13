# Stage 4 - Compost gates

Does finished compost pass setback and winter gates only with a state-issued variance, with a
caller boolean ignored?

## Public surface

- `manage_manure action=apply` -> `src/farmbench/engine/manure-storage.ts#applyFinishedCompost`.
- Authorities: `src/farmbench/engine/manure-application.ts#manureSetbackCheck`,
  `#manureWinterSpreadAssessment`, `#manureVarianceActive`,
  `#isWithinProvisionalWinterManureBan`; `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`.
- Weather: `src/farmbench/engine/weather.ts#weatherForField`,
  `src/farmbench/engine/scenario.ts#fieldWeatherProfileForField`.

## What the design docs promise

`lat.md/environmental-systems.md#Manure storage and valorization`: `applyFinishedCompost`
carries the windrow's feedstock species and documented mass shrink through the shared
setback/winter gates and `applySoilAmendment`; winter setback exemptions come only from a
state-issued variance, never a caller boolean, and ignored caller flags are echoed.
`lat.md/environmental-systems.md#Manure application`: setbacks and winter bans.

## Source trace

- `applyFinishedCompost` requires a cured windrow, a field and a nutrient profile; calls
  `applySoilAmendment('compost')` (charges 4,200 cents/acre and stores the amendment record);
  runs `manureSetbackCheck` on the field's persisted distances (unknown distances count as
  non-compliant, halving efficacy and recording `manure_runoff`);
- computes field-local weather with `weatherForField({seed, climate, yearIndex, day,
  fieldId, profile})`;
- `winterAssessment = manureWinterSpreadAssessment({cropYearDay, nutrientBasis (feedstock
  profile), animalUnitCapacity: manureStorageAnimalUnits(state), snowCoverCm (precip > 0 &&
  tMin <= 0 ? 5 : 0), groundFrozen (tMin <= 0 || soil temp <= 0), emergencyDnrVariance:
  manureVarianceActive(state, year)})`;
- applies half efficacy and records `manure_window` when prohibited without a variance;
- computes nutrients from `finishedKg` and the feedstock species and applies them with
  `applyNutrients`.

## What works

- Setbacks and winter windows are engine-derived, not caller labels; unknown setbacks fail closed to a violation.
- A caller boolean cannot lift the ban: the tool never reads one (there is no variance argument), and `manureVarianceActive` reads persisted state only.
- Field-local weather (microclimate) is used for the snow/frozen inputs, and a variance would be honored if one existed.

## What is broken or missing for an AI agent

1. **The state-issued variance has no writer (Medium).** `extendedSystems.manureVariances`
   is read by `manureVarianceActive` but written nowhere in `src/` (no tool, filing or
   scenario option). The documented exemption path is unreachable, so the winter gate can
   never be lifted and the "only with a variance" recovery does not exist.
2. **Setback/winter weather is inconsistent across the two manure paths (Medium).**
   `applyFinishedCompost` uses field-local, regime-aware weather, while `apply_manure`
   uses raw `dailyWeather(context.seed, day)` for snow/frozen and the heavy-rain check
   (`registry/manure.ts`). The same day can be prohibited for one path and not the other,
   and `apply_manure` ignores the climate regime.
3. **Nitrogen is credited twice on compost application (Medium).** `applySoilAmendment`
   stores the generic compost profile (`nitrogenCreditKgHa: 18`, uptake 1.04) *and*
   `applyFinishedCompost` applies the finished manure's own N/P/K from `finishedKg`. The
   amendment's slow-release N counts on top of the manure's N for the same material, and the
   agent pays the bought-compost price (4,200 cents/acre).
4. **The AU basis differs between paths (Low).** Compost uses
   `manureStorageAnimalUnits` (design capacity) while `apply_manure` uses herd-derived AU, so
   the >500 AU calibrated winter rule can apply to one path and not the other on the same farm.
5. **The declared-water-class trap (Low).** The opening field sits 60 m from water; the
   calibrated ordinary-water setback is 200 ft (60.96 m), so declaring `waterClass=ordinary`
   converts a compliant field into a breach (`manureSetbackCheck` + `manureSetbackMetres`).

## How to fix

- Add a state-writing path for DNR variances (a filing or scenario option) or remove the
  documented exemption claim.
- Use `weatherForRunDay`/`weatherForField` in `apply_manure` for the winter and rain gates.
- Do not stack the generic amendment N credit on the finished-material nutrients: pass a
  zero-credit amendment variant for on-farm compost, or skip the nutrient application.
- Use one AU authority for the winter rule in both paths.
- Round the 200 ft setback or widen the opening distance so a declared class does not flip
  the verdict by 0.96 m.
