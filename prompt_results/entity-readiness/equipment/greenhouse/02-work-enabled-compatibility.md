# 2. Capability and compatibility

The seam supports climate mode + temperature + humidity target, scouting and
IPM; the protected structure supplies physical shelter (frost buffer, yield
lift, season extension). The two are coupled by
`protectedStructureConditionFactor`.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Setpoint validation | `greenhouse-climate.ts:180-225` `setGreenhouseClimate` | mode ∈ {vent,heat,closed}; `Number.isFinite(setpointC)` and 2 ≤ C ≤ 40; 30 ≤ `targetHumidityPct` ≤ 95 → `VALIDATION_ERROR` | pass |
| Caller cannot forge climate | `registry/greenhouse.ts` schema (fallback) has only action/fieldId/mode/setpointC/targetHumidityPct/beneficialId/lotId; no `humidityPct`, `degreeHours`, `diseaseFactor` key | pass |
| Beneficials species gate | `greenhouse.ts:128-180`: `isBeneficialId`, `beneficialTargetsCrop(beneficialId, field.cropStand.cropId)`, `beneficialReleasedToday`, active count `< MAX_BENEFICIAL_RELEASES_PER_FIELD` (6) | pass (whole-field stand only) |
| Needs an active crop | `NO_ACTIVE_CROP` if `field.cropStand === undefined` | pass for whole-field crops; **gap**: zones-only crops are refused while `fieldHasBeneficialTarget` (which reads zones) advises the action |
| Seam required | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'manage_greenhouse'`, `requiredAction: 'enable'` | pass |
| Physical shelter coupling | `protectedYieldFactor` (`:167`) × `protectedCoverShare` × `protectedStructureConditionFactor`; `frostBufferC` (`:117`) same scaling; `protectedSeasonExtensionDays` (`:186`) | pass |
| Observation distinction | `observe.ts:6117-6143` publishes `greenhouse` only for a climate seam; the structure is a separate `state.structures` row | pass |
| Condition coupling | `syncProtectedStructureConditions` (`:364`) copies the structure row condition onto `field.protectedStructure.conditionPct` nightly | pass |

## Trace

`setGreenhouseClimate` → `withClimate` writes `mode/setpointC/targetHumidityPct`
only. `releaseGreenhouseBeneficials` is *additive*: the general
`releaseBeneficials` (`beneficials.ts:130`) writes `field.beneficials` (crop
suppression) and pays cash, while the greenhouse record drives the humidity
disease discount.

## Gaps

- Zoned-only stands cannot take the beneficials action (F-01/F-06 family).
- The humidity target is silently reset by the tool default (F-05).
- 12 — the tool schema is broad but the handler reads 7 keys (F-11).

## Result

**Functional with gaps** (source-verified).
