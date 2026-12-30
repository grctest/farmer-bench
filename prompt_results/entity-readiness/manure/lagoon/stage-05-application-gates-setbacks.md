# Stage 5 — Application gates and setbacks

**Outcome: Partially functional (source-only).** Setback, winter, incorporation and freeboard gates are real and change soil state through the spread handler, and the same gates govern finished compost. However, land application is synchronous with no spread work order and no spreader-capacity gate (LAG-05), and stored lagoon mass cannot be spread once the herd pool is empty (LAG-07).

## Trace — `apply_manure`

| Gate | Public surface | Predicate | Handler → mutation | Persisted state | Observation | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `apply_manure` (`domain: field_work`, `phase: '*'`, `order: 19`, description names `herd_id`, `field_id`, `manure_kg`, `application_method`, optional calibrated inputs) | no `prerequisite`, no `available` predicate; generated schema from `COMMON_TOOL_ARG_KEYS` (+ `V3` incl. `V4`) admits hive/herd/field/manure keys and both spellings | `applyManure(state, args, context)` | — | — | — | `manureToolEntries` (`src/farmbench/tools/registry/manure.ts:842`) | `source-verified` |
| Reachable | same | field exists (`UNKNOWN_FIELD`), herd exists (`UNKNOWN_ID`), `manureKg` finite > 0 (`VALIDATION_ERROR`), `manureKg ≤ herd.manureKg` (`INSUFFICIENT_INVENTORY`), `acres` ≤ field acres (`CAPACITY_EXCEEDED`), method in the three-value enum (`VALIDATION_ERROR`) | same | — | — | — | `applyManure` | `source-verified` |
| Executed | same | — | computes `calculateManureNutrients` and validates the profile and record units; builds the gate set (below); writes the field soil and a `ManureApplicationRecord` with `storageDrawn: true`; draws the pool and storage synchronously | `extendedSystems.compliance.manureApplicationRecords`; `field.soil`; `herd.manureKg`; storage `levelKg`; `massLedger.appliedKg` | `get_manure_applications`; `manureReadiness.applications[]` | no cash/machine cost — `laborMachineryAndSpreadingCost: 'not_modeled'` | `applyManure`, `recordViolation` | `source-verified` |
| Effective | — | — | sees gates: setback (`manureSetbackCheck`), winter (`manureWinterSpreadAssessment`), frozen ground, heavy rain, late incorporation (`manureIncorporationTiming`), unsafe storage freeboard (`manureStorageSafe`), repeat-runoff escalation; each breach multiplies `efficacyFactor` and (except heavy rain/unsafe store, which also record) records a `ViolationKind`; scaled N/P/K reach `field.soil` via `applyNutrients` and organic matter via `withOrganicMatter` | `field.soil`; `states.extendedSystems.compliance.violations[]` | observation field soil; inspection lottery reads violations | no cash at application | `applyManure` | `source-verified` |
| Observable | — | — | returns `{ record, remainingManureKg, efficacyFactor, warnings, futureOrganicNitrogenRelease: 'not_modeled', laborMachineryAndSpreadingCost: 'not_modeled', frozenGroundAndSnowCoverChecks: 'modeled', winterRuleAssessment, applicationRules, evidenceStatus: 'provisional' }` | — | `applicationRules` projects setbacks, winter windows, MMP plan-required and gross/applied nutrients from the same authorities | — | `applyManure` | `source-verified` |
| Settled | — | — | — | `assertManureApplicationRecords` checks units, date consistency, nutrient identities (`applied == yearOneAvailable − volatilized`) | — | — | `assertManureApplicationRecords` | `source-verified` |

## Gate constants

- `MANURE_SETBACK_M` (`src/farmbench/engine/manure-application.ts:636`): water 30 m, well 30 m, house 90 m. `MANURE_SETBACK_FT` (`:649`): 200 ft high-quality water, 800 ft outstanding Iowa water, 50 ft mitigated (incorporated within 24 h same date, or ≥ 50 ft permanent vegetated buffer). `manureSetbackMetres` applies the calibrated water class; a breach sets `efficacyFactor = 0.5` and records `manure_runoff` (free will with fines — the application still commits). Missing state distances are treated as unknown and halve efficacy plus record. `source-verified`.
- `MANURE_WINTER_RULES` (`:141`): snow-covered (crop-year days 296–32, ≥ 10 cm snow) and frozen ground (338–32) apply only to `thousand_gallons` (liquid) manure from a CFO above 500 AU; `manureVarianceActive` reads a state-issued `emergency_dnr_variance` for the crop year only, and a caller boolean is echoed in `ignoredArgs`. The fallback `isWithinProvisionalWinterManureBan` uses a Dec 21–Apr 1 calendar window when the calibrated context does not apply. `source-verified`.
- `manureIncorporationTiming`: surface broadcast defaults to late (0.7 efficacy) when `hours_to_incorporation` is omitted; ≤ 96 h is on time. `source-verified`.
- Freeboard: `manureStorageSafe(capacity, level, capacity × MANURE_PROVISIONAL_FREEBOARD_PCT)`; any unsafe facility halves efficacy and records `manure_runoff`. `source-verified`.
- Animal-unit capacity for the winter gate is state-derived (`manureManagementStatus(...).animalUnitCapacity`); a supplied `animal_unit_capacity` is echoed as ignored. `source-verified`.

## Finished-compost path

`applyFinishedCompost` (`src/farmbench/engine/manure-storage.ts:979`) reuses `manureSetbackCheck`, `manureWinterSpreadAssessment`, `isWithinProvisionalWinterManureBan`, `manureVarianceActive` and `manureSetbackMetres` (water class, mitigation, buffer) from the field's own state, applies the profile's nutrient basis from the windrow feedstock species, scales N/P/K by `efficacyFactor`, calls `applyNutrients`, and records `manure_runoff` / `manure_window` violations. It also calls `applySoilAmendment(state, fieldId, 'compost', clock)` which books the compost amendment record and charges `field.acres × catalog price`. `source-verified`.

## Spreader / work-order gap (LAG-05)

`apply_manure` is a synchronous tool: no work order is created, no machine or implement is bound, and there is no spreader-capacity check. The response explicitly states `laborMachineryAndSpreadingCost: 'not_modeled'`. The prompt's "insufficient spreader capacity" failure mode has no code path; it is neither a rejection code nor an efficacy cut. `source-verified`.

## Storage reachability gap (LAG-07)

Because `apply_manure` checks `manureKg ≤ herd.manureKg` first, a stored lagoon whose herd has been sold (pool 0) cannot be relieved through `apply_manure`; only `buildCompostPile → turnCompost → applyFinishedCompost` (which uses `facility.levelKg` as the authority) or `haulManure` can move that mass. `source-verified`.
