# Stage 6 — Manure overlap

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Where the opening makes it reachable: apply_manure (*) through species/profile units, calculateManureNutrients, incorporation/volatilization, setbacks/winter flags, soil pools and compliance records; compare any manure credit with the MRTN readout to prevent double counting.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/manure.ts#apply_manure — field_work, '*'` | one entry; phase '*' with no domain guard | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#apply_manure` | manureKg/herdId/applicationMethod/setback keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation | source-verified |
| Handler | `src/farmbench/tools/registry/manure.ts#apply_manure` | requires an accumulated herd manure source | source-verified |
| Engine mutation | `src/farmbench/engine/manure-application.ts#calculateManureNutrients / #manureIncorporationTiming / #manureVolatilizationLossFraction` | nutrient and loss math | source-verified |
| Scheduler / Night caller | `N/A — direct mutation, no work order` | no scheduler dependency in this entry | source-verified |
| Persisted state / invariants | `src/farmbench/engine/manure-storage.ts` | manure inventory and compliance records persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | manure compliance notices surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | application labour/cost not modeled by this tool | source-verified |

## Positive path

When a real herd exists, apply_manure derives N/P/K from stored manure units and records setbacks/incorporation on the field for inspection.

## Negative / guard path

Reachability is limited to openings with manure inventory; the tool description states application labour, machinery and cost are not modeled, and manure credits are not applied by MRTN guidance (V29-02).

## Exact citations

- `src/farmbench/tools/registry/manure.ts#apply_manure`
- `src/farmbench/engine/manure-application.ts#calculateManureNutrients`
- `src/farmbench/engine/manure-application.ts#manureVolatilizationLossFraction`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V29-02 | Medium | manure credit not reconciled with MRTN. |
