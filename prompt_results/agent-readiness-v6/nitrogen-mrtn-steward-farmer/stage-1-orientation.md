# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_field_status (*), get_soil_status/get_soil_report (*), get_nutrient_status (*), get_nitrogen_balance (*): distinguish soil N/P/K, nitrate vs total N, pH/lime, mineralization/denitrification and credit-relevant history before choosing a rate.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/observe.ts#get_soil_report; src/farmbench/tools/registry/observability.ts#get_soil_status / #get_nutrient_status / #get_nitrogen_balance` | registered reads with phase '*' | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` | fieldId/field_id admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation for reads | source-verified |
| Handler | `src/farmbench/tools/registry/observability.ts#get_soil_report / #get_nitrogen_balance` | delegates to real soil report; shows balances and mineralization | source-verified |
| Engine mutation | `src/farmbench/engine/soil.ts#nutrientMassBalance / #dailyNitrogenMineralizationKgHa / #dailyDenitrificationLossKgHa` | mass-balance and flux math | source-verified |
| Scheduler / Night caller | `N/A — read-only orientation` | no scheduler dependency | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#FieldState.soil` | soil pools persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | pending tests and nutrient status surfaced | source-verified |
| Ledger / NAV / scoring | `N/A — no posting on reads` | orientation is non-settling | source-verified |

## Positive path

get_nitrogen_balance and get_nutrient_status expose nitrate, total N, mineralization and denitrification from persisted soil; get_soil_status delegates to the single get_soil_report handler rather than duplicating it.

## Negative / guard path

The reported credits are not necessarily the ones the work-order builder subtracts (V29-02).

## Exact citations

- `src/farmbench/tools/registry/observability.ts#get_soil_status`
- `src/farmbench/tools/registry/observability.ts#get_nitrogen_balance`
- `src/farmbench/engine/soil.ts#nutrientMassBalance`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V29-02 | Medium | credits reported but not bound. |
