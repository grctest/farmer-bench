# Stage 4 - Application

Persona spreads manure inside setbacks and winter rules. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `apply_manure` | `src/farmbench/tools/registry/manure.ts#applyManure` (`216-836`), entry `840-850` | phase `*`, but the dispatcher blocks non-read mutations at Night (`dispatcher.ts:1164-1184`) |
| Nutrient calc | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` (`456-...`), `#MANURE_PROFILES` (`68-...`), `#validateManureProfile` (`349-...`) | gross N/P/K |
| Winter | `#manureWinterSpreadAssessment` (`205-...`), `#isWithinProvisionalWinterManureBan` (`118-140`), `MANURE_WINTER_RULES` (`142-...`) | state-derived snow/frozen |
| Setbacks | `#manureSetbackCheck` (`646-...`), `MANURE_SETBACK_M` (`560-...`) | field distances from state |
| Incorporation | `#manureIncorporationTiming` (`717-...`), `MANURE_INCORPORATION_LOSS` (`298-...`), `#manureVolatilizationLossFraction` (`313-...`) | |
| Units | `#validateManureApplicationRecordUnits` (`388-...`) | |
| Invariants | `src/farmbench/engine/state/invariants.ts:578-602` | record units |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Reachable | field and herd exist; positive manure; herd pool sufficient; acres <= field; method valid | pass | `applyManure:222-294` | source-verified |
| Authority | caller snow/frozen/AU/water-class/variance values ignored or echoed, replaced by state | pass | `314-398,459-489` | source-verified |
| Nutrients | gross record kept; efficacy-scaled values applied to soil once | pass | `652-713` | source-verified |
| Record | unit-validated and bounded | pass | `685-705` | source-verified |
| Winter | prohibited application is **allowed** with 50% efficacy and a violation record | advisory only (MF-09) | `450-517` | source-verified |
| Setbacks | breach is allowed with efficacy cut and violation | advisory only (MF-09) | `539-602` | source-verified |
| Incorporation | late incorporation is allowed with efficacy cut and violation | advisory only (MF-09) | `603-615` | source-verified |
| Storage draw | synchronous draw is not verified before the record claims it | **fail** (MF-08) | `723,682` | source-verified |
| Pool draw | herd pool debited; short pool refused with the original state returned | pass | `715-722` | source-verified |
| Observable | warnings, efficacy factor, winter assessment, setback preview, plan requirement, nutrient effects | pass | `728-833` | source-verified |

## Trace

1. **Validation.** Field and herd ids, positive `manureKg` against the herd pool, `acres` <= field acres, a valid method, and caller-shape checks for snow/frozen/variance/hours.
2. **Nutrients.** `calculateManureNutrients` picks the species profile, prices gross N/P/K from kg and acres, and applies volatilization by method and incorporation hours.
3. **Winter.** Snow cover is inferred from today's weather (precip and tMin) and ground state from tMin or soil temperature; the calibrated rule applies for liquid CFO manure above 500 AU, otherwise the provisional Dec 21-Apr 1 ban. `prohibited` is reported, not enforced: the handler records a `manure_window` violation and halves efficacy.
4. **Setbacks.** The check reads persisted field distances/water class/buffer; unknown distances are treated as a runoff violation. A breach halves or cuts efficacy and records `manure_runoff`.
5. **Incorporation.** Late incorporation cuts efficacy and records the same violation.
6. **Mass.** The herd pool is debited (refused if short), then storage is drawn up to what it holds; the record is appended with `storageDrawn: true`.
7. **Soil.** Efficacy-scaled nutrients are added to the field's soil and organic matter rises by a capped provisional rate.
8. **Invariants.** Application record units are validated at write and by the invariant hub.

## Notes

- The winter rule's `prohibited` verdict and the DNR variance authority exist, but the only consequence of ignoring them is efficacy loss plus an inspection-lottery record; the act always proceeds.
- `apply_manure` declares phase `*`; at Night the dispatcher refuses it as a non-read mutation, so its effective phase is M/A/E.
