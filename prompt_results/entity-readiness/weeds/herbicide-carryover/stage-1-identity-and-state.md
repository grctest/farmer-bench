# Stage 1 — Identity and state

**Question.** Is `herbicide carryover` an engine-derived, bounded soil state exposed through `get_field_status` and observations with state-derived numbers, not caller labels?

**Gate verdict: Pass** (source-verified). The entity is a single engine-owned field scalar, bounded 0..1, read from persisted state by every public read.

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Identity | `FieldState.herbicideCarryover?: number` — "Herbicide carryover risk 0..1; decays with time and organic matter" | `src/farmbench/engine/state/field-state.ts:119` | source-verified |
| Default | `DEFAULT_HERBICIDE_CARRYOVER = 0` for an unsprayed field | `src/farmbench/engine/application-constraints.ts:898` (symbol `DEFAULT_HERBICIDE_CARRYOVER`) | source-verified |
| Engine-derived, not catalog profile | The entity has no catalog row of its own; it is derived by engine arithmetic (`decayHerbicideCarryover`) and the spray completion writer. The only catalog-like row, `WEED_LADDER_CATALOG_ROW`, is a constant mirror of the ladder economics, not the residue. | `src/farmbench/engine/soil.ts:1338`; `src/farmbench/engine/application-constraints.ts:1671` | source-verified |
| Bounded | `decayHerbicideCarryover` clamps to `[0,1]`; the spray writer clamps with `Math.min(1, ...)`; the invariant rejects non-finite or out-of-range values | `src/farmbench/engine/soil.ts:1352`; `src/farmbench/engine/crop-operations.ts:1212`; `src/farmbench/engine/state/invariants.ts:750–756` | source-verified |
| Exposed through `get_field_status` | Row returns `herbicideCarryover: field.herbicideCarryover ?? null` and `weedRisk.carryover` (always a number, default 0) | `src/farmbench/tools/registry/observability.ts:1022`, `:458`, `:676` | source-verified |
| Exposed through observation | `fieldDecisionProjection` publishes `herbicideCarryover`, `herbicideCarryoverBand`, `herbicidePlantBackDays`, `herbicideDaysToSafe` and last-spray fields; merged into `FieldObservation` | `src/farmbench/engine/observe-alerts.ts:4675–4720`; `src/farmbench/engine/observe.ts:6153` | source-verified |
| State-derived, no caller label | Every reader derives band/plant-back/days-to-safe from the persisted scalar plus `field.soil.organicMatterPct`; no tool accepts a caller carryover value | `src/farmbench/engine/observe-alerts.ts:4680–4720`; `src/farmbench/tools/registry/observability.ts:458` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `get_field_status` (read), `get_observation` (read) | `src/farmbench/tools/registry/observability.ts:511` | source-verified |
| Registration / availability | `observe` domain, phase `*`, no state predicate; provider-visible | `src/farmbench/tools/registry.ts:1006`, `:1092` | source-verified |
| Handler | `getFieldStatus` reads `state.fields` and calls `weedRiskView` | `src/farmbench/tools/registry/observability.ts:441–503, 511–680` | source-verified |
| Engine mutation (only writers) | `applySprayWorkOrderCore` (adds residue) and `createAgronomySystem` (decays every tick) | `src/farmbench/engine/crop-operations.ts:1212`; `src/farmbench/engine/agronomy.ts:1525–1530, 1607` | source-verified |
| Scheduler / Night caller | Agronomy tick system, every phase, `days = 1/AGRONOMY_TICKS_PER_DAY` | `src/farmbench/engine/agronomy.ts:448, 1525–1530`; `src/farmbench/engine/tick.ts:83–125` | source-verified |
| Persisted state / invariants | `assertFieldChemicalState` checks `herbicideCarryover` is finite and 0..1; registered in the invariant hub | `src/farmbench/engine/state/invariants.ts:750–756`, `:191`, `:256` | source-verified |
| Observation / alert | Band (`clear`/`low`/`caution`/`restricted`), engine plant-back days, decay-to-clear horizon; alert above 0.4 | `src/farmbench/engine/observe-alerts.ts:4683–4719, 2916–2930` | source-verified |
| Ledger / NAV settlement | No cash movement of its own; it prices yield through `soilMemoryYieldFactor` and `plantingFitness` (see stages 3 and 8) | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/agronomy.ts:1869`; `src/farmbench/engine/crop-completion.ts:857` | source-verified |

## Notes

- The entity is a bare scalar on the field rather than a per-species or per-product profile; that matches "soil residue" design and is not a gap.
- No caller can set the value; only the engine spray writer and the decay kernel write it.
- The read surface is correct, but the sole increment writer is skipped on zoned fields (HC-01), so on the canonical two-zone opening the scalar reads 0 and never changes. That is a reachability defect, not an exposure defect.

