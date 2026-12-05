# Stage 1 — Orientation

Horizon 365 days; seed/ruleset/scenario: not re-probed (source-only). Evidence classes: **source-verified** unless noted.

## Trace (summary)

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, built from `orderedTools`, duplicate names throw at construction in `TOOL_BY_NAME`) → `providerVisibleTools` = non-placeholder tools → `exportToolSchemas` (closed schemas; hand-written kept, generated via `fallbackInputSchema`/`fallbackArgKeysFor`) → `availableToolsForState` (phase + `tool.available` + prerequisite domain) → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts#validateToolArgs`) → `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts#invokeTool`). This dispatcher spine is shared by all stages below and is cited once here.

## Evidence matrix

| Tool / schema | Registration / availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_specialty_terms` (`*`), no hand schema (generated) | `markets-specialty.ts` order 32, phase `*`; no `available` predicate | reads `SPECIALTY_PROGRAMME_TERMS` | none (read-only) | n/a | none | returns programme ids or full terms (docs, premium, traps, approved SKUs, deliveryDay) | none | `src/farmbench/tools/registry/markets-specialty.ts` (`get_specialty_terms` entry); `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeTerms`, `#SPECIALTY_PROGRAMME_TERMS` (malting: premium 150¢/bu, approved `seed-barley`, docs incl. `malting_spec`) | source-verified | Pass |
| `get_crop_guide` (`*`) | `observability.ts:1565` | catalog crop read | none | n/a | none | crop guide fields | none | `src/farmbench/tools/registry/observability.ts` (`get_crop_guide`) | source-verified (existence) | Pass |
| `get_input_market` (`*`) | `markets.ts:1677` | market quote read (see `lat.md/marketing-channels.md` §Input market quote derivation) | none | n/a | none | quotes incl. stock/shock context | none | `src/farmbench/tools/registry/markets.ts` (`get_input_market`) | source-verified (existence) | Pass |
| `get_field_status` (`*`) | `observability.ts:458` | field read; projects protein inputs for barley (see Stage 4) | none | n/a | reads `field.proteinInputs` | field/stand/protein projection | none | `src/farmbench/tools/registry/observability.ts` (`get_field_status`) | source-verified (existence + protein link via `crop-operations.ts#applyFertilizeWorkOrder` comment/sync) | Pass |
| `get_profit_levers` (`*`) | `profit-levers.ts:21` | advisory levers | none | n/a | none | reference guidance only | none | `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` | source-verified (existence); **committed-artifact** that reference guidance is not persona profit (`README.md`: scripted year unprofitable seeds 1–3) | Pass (advisory) |

## Verdict

**Partially functional.** All five orientation tools exist, are provider-visible, and disclose programme terms/traps/SKUs before commitment. Two limits: (1) no orientation surface lists signed specialty contracts or their delivery deadlines (F25-01 — `src/farmbench/engine/observe.ts#buildObservation` has no `signedSpecialtyContracts` seam; grep hits are worker-specialty only); (2) `get_specialty_terms` publishes no `refuge_record` requirement for any programme, so an agent cannot discover a refuge duty from terms even though settlement can impose one if refuge acres are attested (F25-02).
