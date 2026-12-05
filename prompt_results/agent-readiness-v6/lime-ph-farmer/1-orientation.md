# 58 Stage 1 — Orientation

Gate verdict: **Partial** (source-verified). Reads come from persisted field state; stale projection diverges from settlement.

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_field_status` phase `*` | observability entries | buildObservation/fieldDecisionProjection | none (read) | agronomy tick writes soil/lime | `field.soil.ph`, `field.lime` | `ph`, `limeStale` | none | `tools/registry/observability.ts:get_field_status`; `engine/observe-alerts.ts#fieldDecisionProjection` | source-verified | Partial |
| `get_soil_report`/`get_soil_status` `*` | observability + alias | soil-test history read | none | Night `settleSoilTestNitrateCredits` via strip-trials | `field.soilTests[]` | history/completed | none | `tools/registry/observability.ts`; `engine/soil-test.ts#soilTestResultAvailable` | source-verified | Pass |
| `get_nutrient_status` `*` | observability | nutrient pools read | none | agronomy/nutrient tick | `field.soil.*KgHa` | pools/sufficiency | none | `tools/registry/observability.ts` | source-verified | Pass |

Trace: `TOOL_REGISTRY` (`tools/registry.ts#TOOL_REGISTRY`, uniqueness asserted) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (phase+prerequisite only; these reads ungated) → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` (`runner/dispatcher.ts#invokeToolCore`) → handlers above → `buildObservation`.

Finding L58-3 (Medium): `fieldDecisionProjection` computes `limeStaleStatus` **without** `lastSoilTestYearIndex/Day`, while harvest settlement passes the latest test `availableAt` (`engine/crop-completion-harvest.ts:687-718`). A retested field still projects stale (0.97 drag) in observation after settlement cleared it — same field, two answers. Fix in findings-and-fixes.md.
