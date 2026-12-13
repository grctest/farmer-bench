# Stage 6 - Manure overlap

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Evidence class: source-verified.

## Reachability

- `apply_manure` is registered in `manureToolEntries`
  (`src/farmbench/tools/registry/manure.ts:844`), phase per its entry, handler
  `applyManure` (`manure.ts:213-...`).
- The handler resolves `herdId` against `state.livestock`
  (`manure.ts:228-233`) and returns `UNKNOWN_ID` when no herd exists. The
  `farm-year-1y` opening is a general farm, but this persona does not run
  livestock; without an existing herd the tool cannot be used. The rejection
  payload is `{herdId}` with no `enablingTool` hint (`manure.ts:231`), which is
  material agent friction but not a blocker for the nitrogen-only persona.
- No livestock enterprise was added for this audit, per the prompt.

## The traced path (when a herd exists)

- Herd manure pool: `availableManureKg = herd.manureKg`
  (`manure.ts:257-263`), debited synchronously with storage
  (`removeManureFromPool`, `drawManureFromStorage`, `manure.ts:713-724`).
- Species/profile units: `calculateManureNutrients`
  (`src/farmbench/engine/manure-application.ts`, called at `manure.ts:420`)
  with `validateManureProfile` (`manure.ts:430-445`).
- Incorporation/volatilization: `manureIncorporationTiming`
  (`manure-application.ts`, called `manure.ts:603`) and
  `manureVolatilizationLossFraction` (`manure-application.ts:496`).
- Setbacks/winter flags are assessed from state distances, weather and soil
  (`manure.ts:560-640`), not from caller flags; a caller value for
  `animalUnitCapacity` or snow cover is echoed as ignored
  (`manure.ts:324-330, 496-510`).
- Soil: `applyNutrients(field.soil, scaled.soilApplication)` plus organic
  matter (`manure.ts:709-716`).
- Compliance record: appended to
  `extendedSystems.compliance.manureApplicationRecords` (`manure.ts:812`).

## Double-count comparison with the MRTN readout

- The MRTN readout and the fertilizer builder both derive the manure credit
  from the same records via `recordedManureNitrogenCreditLbNPerAcre`
  (`src/farmbench/engine/nutrient-recommendations.ts:485-504`; callers
  `observe.ts:780`, `registry-work-orders.ts:1483`). One record source, so the
  guidance and the builder agree.
- The credit uses `yearOneAvailableNitrogenLb / acres * efficacyFactor`
  (`nutrient-recommendations.ts:494-503`), while the soil received
  `appliedNitrogenLb * efficacyFactor` at application (`manure.ts:709-716`).
  No reconciliation between the two bases is published, so an agent cannot
  tell whether the rate credit exactly matches the N already banked in the
  soil. This is a documentation/observability gap, not a proven double count.

## Stage verdict

**Partially functional / reachability-limited.** The manure path is fully
implemented and its credit source is shared with the MRTN guidance, but it is
unreachable for this persona without a herd, and the applied-N versus credited-N
bases are not reconciled in the public output.
