# Stage 5 — Application gates and setbacks

## Scope

Verify `manureSetbackCheck` (`MANURE_SETBACK_M` water 30 m, well 30 m, house 90 m; the feet table 200/50/800 ft), `manureWinterSpreadAssessment` and the prohibition rules gate a real spread work order and change the field's nutrient state, not just a report.

## Trace

| Item | Evidence (current source) | Class |
|---|---|---|
| Metric table | `MANURE_SETBACK_M = { waterM: 30, wellM: 30, houseM: 90 }` (`src/farmbench/engine/manure-application.ts:636-640`) | source-verified |
| Calibrated feet | `MANURE_SETBACK_FT = { highQualityWaterFt: 200, outstandingIowaWaterFt: 800, mitigatedFt: 50, feetToMetres: 0.3048, minimumVegetatedBufferFt: 50 }` (`:649-656`); `manureSetbackMetres` (`:679-720`) applies 200 ft for high-quality water (50 ft when incorporated within 24 h on the same date or with a ≥ 50 ft buffer) and 800 ft for Outstanding Iowa Waters | source-verified |
| Check | `manureSetbackCheck` (`:722-788`) returns `breach`, `efficacyFactor: 0.5` on breach/1 otherwise, and warnings; it never throws on breach and never blocks | source-verified |
| Winter rule | `manureWinterSpreadAssessment` (`:281-347`) applies only when nutrient basis is `thousand_gallons` and `animalUnitCapacity > 500`; snow-covered (day ≥ 296 or ≤ 32, ≥ 10 cm) and frozen-ground (day ≥ 338 or ≤ 32) prohibitions; a state-issued `emergency_dnr_variance` is the only exemption (`manureVarianceActive`, `:183-190`) | source-verified |
| Legacy ban | `isWithinProvisionalWinterManureBan` (`:119-138`) Dec 21–Apr 1; used when the calibrated rule is not applicable | source-verified |
| Caller trust | `apply_manure` reads `field.waterClass`, `field.incorporatedWithin24hSameDate`, `field.permanentVegetatedBufferFt`; caller-supplied copies are pushed to `ignoredArgs`; caller `emergencyDnrVariance`, `snowCoverCm`, `groundFrozen`, `animalUnitCapacity` are ignored and echoed (`registry/manure.ts:286-380, 402-430, 540-580`) | source-verified |
| Soil mutation | `apply_manure` applies scaled N/P/K through `applyNutrients` and builds organic matter via `withOrganicMatter`; writes a `ManureApplicationRecord` with gross nutrient fields and the efficacy factor; `applyFinishedCompost` applies scaled N/P/K and removes the windrow | source-verified |
| Compost path | `applyFinishedCompost` repeats the same setback + winter gates and records violations on breach (`manure-storage.ts:1010-1090`) | source-verified |
| Violation recording | breach paths call `recordViolation` with `kind: 'manure_runoff' | 'manure_window' | 'manure_frozen'`; three prior runoff breaches escalate to `community_complaint` (`registry/manure.ts:625-644`) | source-verified |
| Enabling prerequisite | `set_field_setbacks` (`src/farmbench/tools/registry/water.ts:603-700`) stamps catalog-derived distances and optional `waterClass`/`permanentVegetatedBufferFt` on a field | source-verified |
| Work order | **none** — application is a synchronous tool mutation, not a scheduler work order | source-verified |

## Gaps found in this stage

- **STK-06 (Medium):** there is no spread work order and no spreader-capacity gate; the result states `laborMachineryAndSpreadingCost: 'not_modeled'`, so the "insufficient spreader capacity" failure mode has no code path.
- **STK-09 (Medium):** opening fields do not carry `distanceToWaterM`/`distanceToWellM`/`distanceToHouseM`; `manureSetbackCheck` treats undefined as OK but the tool separately marks `setbackDistancesUnknown`, halves efficacy and records a `manure_runoff` violation, returning no `set_field_setbacks` enabling tool. The first spread of the season is therefore penalised until the agent discovers `set_field_setbacks`.
- **STK-14 (Low):** `apply_manure` has no `REQUIRED_TOOL_ARGS` groups; an empty call returns `UNKNOWN_FIELD`/`UNKNOWN_ID` rather than a boundary `VALIDATION_ERROR`.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `apply_manure` (order 19, phase `*`), `manage_manure` (19.1), `set_field_setbacks` (105.2), `issue_dnr_variance` (19.05) |
| Reachable | Partial | state distances must be seeded through `set_field_setbacks`; window/arrival gates |
| Executed | Pass | handlers call the shared setback/winter functions and mutate soil |
| Effective | Pass | N/P/K change on the field; violations recorded; efficacy applied once |
| Observable / recoverable | Partial | warnings returned; no enabling tool for missing setbacks; no work-order capacity |
| Settled / durable | Pass | record + violation persisted; no cash change on the gate itself |
| Repeatable | Pass | pure helpers; repeat breaches escalate |

## Verdict

**Partially functional** (source-only) — the setback/winter gates and soil effects are live and caller-forgery is blocked; the missing spreader work order and the unstamped default field setbacks are open.
