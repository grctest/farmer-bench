# Stage 1 — Orientation

Observation surfaces the published source catalog and the `get_advice` enabling tool before any request. **Works.** [source-verified]

- `buildObservation` imports `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/observe.ts:42`) and resolves source terms from it for unknown persisted ids (`:120-129`).
- `get_observation` data joins a `sources` list built from `PUBLISHED_ADVICE_SOURCES` with accuracy, bias, cost, lag, owner hours, conflict flag and `coveredBySubscription` (`src/farmbench/tools/registry/info-advice.ts:313-329`), and the no-source guidance read returns `enablingTool: 'get_advice'` (`:330-348`).
- Arg-shape fallbacks publish `get_advice` keys `adviceReadId`, `read_id`, `signalRef` (`src/farmbench/tools/input-schema-fallbacks.ts:173`) and `sourceId`, `source_id`, `recommendationId` (`:843`).
- Design intent: `lat.md/information-programs.md#Advice and rumours` and `lat.md/providers.md#Fidelity and perturbation`. [committed-artifact]

Verdict: agent can orient and discover the enabling tool.
