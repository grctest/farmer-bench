# Stage 1 — Orientation

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

get_specialty_terms (*), get_crop_guide (*), get_input_market (*), get_field_status (*), get_profit_levers (*): discover programme terms, approved SKUs, premium/delivery obligations, field state and enabling tools without treating guidance as economic proof.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms — markets, phase '*'` | exactly one entry; returns full programme documents | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#get_specialty_terms` | schema admits programmeId/programme through COMMON | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated schema validated against closed fallback keys | source-verified |
| Handler | `src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms` | read-only handler; no mutation | source-verified |
| Engine mutation | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | published documents, SKUs, premium, delivery day and traps | source-verified |
| Scheduler / Night caller | `N/A — read-only orientation tools` | no scheduler or Night caller needed | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/types.ts#FarmState` | reads persisted fields/inventory only | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | field/notice/alerts surface parallel to these reads | source-verified |
| Ledger / NAV / scoring | `N/A — no cash or NAV posting on reads` | orientation is non-settling | source-verified |

## Positive path

get_specialty_terms with no programmeId lists all programme ids; with an id it returns SPECIALTY_PROGRAMME_TERMS (documents, approvedSkuIds, premiumCentsPerBu, deliveryDay, obligations, traps). get_profit_levers is registered in tools/registry/profit-levers.ts and publishes revenue levers with prerequisites; guidance remains advisory.

## Negative / guard path

Unknown programmeId yields UNKNOWN_PROGRAMME; no seeding of farm economics from a read tool. The audit does not claim a live provider call succeeded.

## Exact citations

- `src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms`
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`
- `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V25-04 | Medium | specialty deadlines are not published by buildObservation — see stage 6. |
