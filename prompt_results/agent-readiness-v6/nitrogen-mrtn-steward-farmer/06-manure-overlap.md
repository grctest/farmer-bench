# 6. Manure overlap

## Scope

Only where the recorded opening makes it reachable, trace `apply_manure` (`*`) through species/profile units, `calculateManureNutrients`, incorporation/volatilization, setbacks/winter flags, soil pools, and compliance records. Otherwise document the reachability limit without adding a livestock enterprise; compare any manure credit with the MRTN readout to prevent double counting.

Evidence class: **source-verified** (current tree, 2026-12-29). Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year` (two-field corn/soybean, 365 days / 1,460 ticks). See [README.md](README.md).

## Reachability limit (recorded opening)

The `crops-only-year` opening carries **no livestock**. `apply_manure` is registered without a domain prerequisite, so `availableToolsForState` exposes it, but `applyManure` immediately looks up `state.livestock.find(herd.id === herdId)` and returns `UNKNOWN_ID` when no herd exists. The persona does not run livestock, so the manure application loop is **not reachable from the recorded opening**; no livestock enterprise was added to make it reachable.

The read-side manure credit is still reachable and observable: `get_corn_mrtn_n_rate_band` and the fertilizer builder both read `extendedSystems.compliance.manureApplicationRecords`. On the crops-only opening that array is empty, so `manureLbNPerAcre` is 0 and the MRTN readout reports no manure credit. If a herd were present, the same `recordedManureNitrogenCreditLbNPerAcre` value would reduce the MRTN rate without a second soil-pool subtraction.

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `apply_manure` (`field_work`, action `apply_manure`, phase `*`) | `manureToolEntries` order 19; no prerequisite, so visible; **handler requires a herd** | `applyManure` | — | writes `compliance.manureApplicationRecords` + `applyNutrients(field.soil, …)` | returns soil/credit data, ignored caller flags echoed | no cash modelled | `src/farmbench/tools/registry/manure.ts#manureToolEntries` (line 842); `applyManure` (line 217) | source-verified |
| Reachable | opening herd | `crops-only-year` has no livestock | — | — | — | `UNKNOWN_ID` on `herd_id` | — | `src/farmbench/runner/scenario-library.ts#SCENARIOS` (`crops-only-year`); `manure.ts` lines 229–233 | source-verified |
| Executed | species/profile units | `calculateManureNutrients` maps species → `MANURE_PROFILES` (short_ton vs thousand_gallons), returns N/P2O5/K2O and year-one available N; `manureIncorporationTiming`/`manureVolatilizationLossFraction` price losses | `applyManure` | — | record stores totalN/yearOneAvailable/volatilized/applied | result exposes units | — | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` (line 533), `#manureIncorporationTiming` (line 793), `#manureVolatilizationLossFraction` (line 389) | source-verified |
| Effective | soil pool | `applyNutrients(field.soil, scaled.soilApplication)` and `withOrganicMatter` write the pool once; no second nutrient ledger | `applyManure` line 708 | — | `field.soil` + record | `get_nutrient_status`/`get_field_status` read it | — | `manure.ts` lines 648–810 | source-verified |
| Effective | setbacks/winter flags | winter rules use persisted herd/catalog animal units and state variance (`issue_dnr_variance`); caller `animal_unit_capacity` ignored; setbacks use `water_class`/`snow_cover_cm`/`ground_frozen`; winter refusal rather than caller boolean | `applyManure`; `issue_dnr_variance` | — | `manureApplicationRecords`, variance state | `setbackWarnings`; refusal payload | — | `src/farmbench/engine/manure-application.ts#MANURE_WINTER_RULES`; `manure.ts` lines 842–870 | source-verified |
| Effective | credit parity | readout and builder both call `recordedManureNitrogenCreditLbNPerAcre(records, fieldId)` and subtract only once; MRTN credit is a planning offset, not a second pool addition | `observe.ts` lines 852–870; `registry-work-orders.ts` line 1703 | — | — | `creditKinds: 'soil_pool'` when > 0 | — | `nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre` (line 486) | source-verified |
| Defect | credit has no crop-year filter | `recordedManureNitrogenCreditLbNPerAcre` sums every record for the field regardless of `appliedAt.yearIndex` | — | — | year-one available N is credited again in a later crop year | — | — | `nutrient-recommendations.ts` lines 486–505 | source-verified |

## Trace

- **Reachability.** On the recorded crops-only opening there is no herd, so `apply_manure` fails at the herd lookup; the persona loop ends at the read-only credit. No livestock enterprise was added.
- **If a herd existed.** `applyManure` validates field/herd/manure kg against `herd.manureKg`, resolves the species profile via `calculateManureNutrients`, computes incorporation/volatilization timing and loss fractions, checks setbacks and the winter ban (with a state-issued variance as the only exemption), applies N/P/K through `applyNutrients`/`withOrganicMatter`, and appends one `ManureApplicationRecord`.
- **No double count.** The MRTN readout and fertilizer builder both subtract `recordedManureNitrogenCreditLbNPerAcre` from the band, and the same applied N is added to the soil pool once; there is no second nutrient ledger.
- **Repeat-cycle defect.** `recordedManureNitrogenCreditLbNPerAcre` has no `appliedAt.yearIndex` filter, so in a second crop year the year-one credit from all prior records is applied again.

## Stage verdict

**Partially functional** (source-verified).

- Exposed: `apply_manure` is registered and visible, but Reachable only with a livestock herd excluded from this persona's recorded opening.
- Effective (where reachable): species/profile units, volatilization, setbacks, winter rules, soil pool and compliance record all sit behind live callers; the recorded credit parses correctly for the one-year horizon but is not year-scoped for a repeat cycle.


## Remediation note (2026-12-31)

The defects recorded above are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md) (Implementation status) and [verification.md](verification.md) (Remediation verification). Current-state verdict: fully functional.
