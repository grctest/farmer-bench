# Stage 1 — Orientation

Gate verdict: **Partially functional** (source-verified). Reads agree on AU authority once catalog is present; `get_mmp_status` hard-fails without `context.catalog.animals`.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_mmp_status` phase `*`, generated fallback schema, no required args in handler | `complianceToolEntries` order 41, spread in `registry.ts` TOOL_REGISTRY | `manureManagementStatus(state, animalCatalog)` | none (read-only) | n/a | `compliance.manureManagementPlan`, `manureApplicationRecords` | returns full status object incl. `annualUpdateCadence` | none | `tools/registry/compliance.ts:697 get_mmp_status`; `engine/manure-management.ts:214 manureManagementStatus` | source-verified | Exposed/Reachable* |
| `get_manure_applications` phase `*` | `observeToolEntries` order 21 | filter `manureApplicationRecords` by optional `yearIndex` | none | n/a | application records | returns raw array as `data` | none | `tools/registry/observe.ts:1148 get_manure_applications` | source-verified | Exposed |
| `manage_manure action=status` phase `M/A/E` | `manureStorageToolEntries` order 19.1 | `dailyManureKg`, `manureReconciliation`, `manureAlerts`, `mmpCadenceView` | none | n/a | `extendedSystems.manureStorage` | facilities/windrows/hauls + `mmpCadence` + alert ids | none | `tools/registry/manure-storage.ts:124-172 case 'status'` | source-verified | Exposed/Observable |
| `get_field_status` phase `*` | observability entries | field/soil reader | none | n/a | field soil incl. distances/`waterClass` stamps used by setbacks | soil N/P/K after applications | none | `tools/registry/observability.ts:458` | source-verified | Reachable |

## Trace

- Dispatcher: `runner/dispatcher.ts:1362 invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` → handler `invoke`. Provider visibility via `tools/registry.ts:771 providerVisibleTools` (non-placeholder) and `:837 exportToolSchemas` (generated closed schemas from `tools/input-schema-fallbacks.ts` when no hand-written `inputSchema`).
- AU authority (prompt requirement): `manureManagementStatus` computes `animalUnitCapacity` = CFO-design facilities (catalog `manure_facilities`, CFO only) **+** `manureStorageAnimalUnits(state)`; `herdAnimalUnits` from live head × `auPerHeadForSpecies`; `effectiveAnimalUnits = max(capacity, herd)` (`engine/manure-management.ts:246-258`). Threshold `MMP_ANIMAL_UNIT_THRESHOLD=500` (`:17`), `mmpApplicable` is strict `>` (`:152-154`). **Source-verified: prompt's "greater of" holds for status.**
- Caveat: `apply_manure` winter branch and Night sweeps do **not** use `effectiveAnimalUnits` (stages 4/6, MF-C/MF-G).
- `get_mmp_status` returns `VALIDATION_ERROR` if animal catalog missing — correct agent in a bare dispatcher without catalog context cannot orient. Status also advertises `feeCollection:'implemented_provisional_simulation_only'`, `externalSubmission:'not_performed'` (`:312-314`) — honest.
- Storage status publishes both estimators labelled: `dailyGenerationKg` (`calibrated_per_head`) vs `nightFillKg` = `manureReconciliation(state).fillKg` (`herd_pool_delta`). Note `fillKg` is the **last-night delta**, not cumulative fill (`engine/manure-storage.ts:446-465`) — exposed via facilities' `levelKg`, so recoverable, but the name invites misreading (Low, stage 3).

## Gate assessment

Exposed ✓ (one entry each; `manage_manure` shares order 19.1 with `activate_pollution_rider` in `manureToolEntries` — stable-sort tie, not a shadow). Reachable ~ (catalog prerequisite hidden). Observable ✓ for AU/fees/fill; next-action naming is via alert `enablingTool` (`manage_manure`/`file_report`), construction-review mapping is wrong (stage 6).
