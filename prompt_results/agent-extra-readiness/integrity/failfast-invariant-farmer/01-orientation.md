# Stage 1 — Orientation: can the agent see the farm and the enabling tools before it mutates anything?

Prompt stage: §3.1 "Orientation — do observation tools surface the state and enabling tools before any mutation is attempted?"

## Contract as documented

- `lat.md/simulation.md#Phase clock` (:13): four phases per day, phase-gated tools; the dispatcher rejects mutations at night while reads, dry runs and phase-advance tools stay callable.
- `lat.md/tools.md#Observations` (:27-29): `buildObservation` projects fields, herds, alerts, deadlines, notices, postings and the previous-day result into one `Observation`; a bounded `opportunities` list carries `tool`, `label` and `requires` so a text-only agent can act on it.
- `lat.md/tool-domains.md#Registry groups` (:15): `availableToolsForState` is the second filter after phase, applying `available(state)`, prerequisite domains and livestock gating; an unavailable tool vanishes from the advertised list.
- `lat.md/tool-domains.md#Schema fallbacks` (:49-53) and `#Ignored argument policy` (:57-61): provider schemas are generated per tool, `validateToolArgs` enforces them, and the shared migration vocabulary is the remaining permissive surface unless `FARMBENCH_STRICT_SCHEMAS=1`.
- `lat.md/error-model.md#Validation boundaries` (:39-45): catalog loads, tool args, provider payloads and persisted reads are the boundary set.

## What the agent actually gets

Live chain for the main orientation read:

`get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, :316-361)
-> `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, :4013)
-> `Observation` (`src/farmbench/engine/observe.ts#Observation`, :2674) with clock, cash, `domains`, `capabilities`, `systems`, `capacity`, notices, work orders, fields, herds, storage, cash-flow runway, pending inputs, opportunities, settlement-basis labels and advisory labels.

Tool discovery is a separate, also-live seam:

- `availableToolsForState` (`src/farmbench/tools/registry.ts`, :1062-1088) filters `TOOL_REGISTRY` by phase, `available(state)`, `prerequisite`, external-labour policy and livestock-only gating.
- `providerToolsForSession` (`src/farmbench/providers/prompt.ts`, :1070) is the provider-facing projection; `runProviderDay` calls it at `src/farmbench/providers/session.ts:761-763`.
- `exportToolSchemas` (`src/farmbench/tools/registry.ts`, :1157) emits the closed schema for every provider-visible tool.
- `isAgentAdmitted` (`src/farmbench/tools/registry.ts`, :962-964) keeps placeholders and non-agent-safe tools out of both the prompt and dispatch.

Enabling-tool hints are normalized before the agent sees them:

- `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts`, :4562) and `resolveEnablingTool` apply `ENABLING_TOOL_NAME_ALIASES` (`src/farmbench/engine/enabling-tool-aliases.ts`, :16-23).
- `enablingToolCoverageReport` (`src/farmbench/engine/enabling-tool-aliases.ts`, :18) is called from `noticeEnablingTool` (`observe-alerts.ts`, :4555) and published as `src/farmbench/tools/registry.ts#enablingToolCoverageReport`.
- `validateRegisteredToolReference` (`src/farmbench/engine/enabling-tool-integrity.ts`) fails closed once the live registry names are installed (`installRegisteredToolNames`, called at `src/farmbench/tools/registry.ts:973`).

Schema coverage is universal for registered tools: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`, :844-905) always assigns an `inputSchema` and a `validationInputSchema` (declared, generated, or the domain migration schema). `toolSchemaStatus`/`schemaRolloutReport` (`src/farmbench/tools/input-schema-fallbacks.ts`, :1883-1926) therefore report `permissive` only for a tool that genuinely has no schema, and `schemaRolloutComplete` (:1928-1931) is consumed by `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`, :21 and :274-289).

## What works

- The agent can always read before acting: `get_observation` is phase `'*'`, has no `available` predicate and is provider-visible; dozens of `get_*` reads are likewise admitted in every phase.
- Enabling tools on alerts, notices and opportunities are resolved against the live registry, so a hint cannot name a phantom tool (`validateRegisteredToolReference`).
- Every registered tool has a closed provider schema, so an orientation read and the eventual mutation are described by the same registry entry.
- The observation distinguishes persisted settlement inputs from advisory projections (`settlementBasis`, `advisoryProjection`, `ObservationBasis`), which is the right shape for an agent deciding whether a number can be acted on.
- Unavailable mutations disappear rather than appearing and failing (`availableToolsForState`), and the dispatcher repeats the same admission check before dispatch (`src/farmbench/runner/dispatcher.ts`, :1297-1326).

## What is broken or missing for an AI agent

1. **Orientation is lossy by design, with no "what did I not see" channel beyond notice counts.** The notice slice is capped and actionable-first, opportunities are capped at 8 (`MAX_OBSERVED_OPPORTUNITIES`), and sales slices have their own caps (`SALES_SLICE_LIMIT`, `SALES_SLICE_CHAR_BUDGET`). `noticesDropped` and `noticeCount` disclose the notice cut, but there is no equivalent disclosure for a dropped opportunity or a truncated field/herd slice; the agent must know to page through the domain-specific `get_*` tools. This is an orientation completeness gap, not a hub bypass.
2. **The default argument surface is broader than the handlers.** `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts`, :1401-1420) merges `COMMON_TOOL_ARG_KEYS` (:1199) into every generated schema, and `validateToolArgs` (`src/farmbench/runner/tool-validation.ts`, :252-304) treats that vocabulary as provisionally honoured unless `FARMBENCH_STRICT_SCHEMAS=1`. An agent can therefore send migration-vocabulary keys that no handler reads in the default benchmark mode; they are not rejected at the boundary (they are only rejected if the ignored-argument policy can prove them unsupported). This is a real permissive surface, though unrelated to state invariants.
3. **No orientation surface reports the health of the state itself.** Nothing in `Observation` says whether the current state was hub-validated, when, or on which boundary. An agent cannot orient on "the state I am acting on has passed the fail-fast gate"; it only discovers a problem when a mutation is rejected (see stage 7, HUB-03).

## Fixes

- Add a bounded `omitted` disclosure next to each capped observation slice (opportunities, sales, fields, herds), mirroring `noticesDropped`, so a silent truncation is visible.
- Make `FARMBENCH_STRICT_SCHEMAS=1` the benchmark default (or record the per-tool migration keys actually accepted and expose them as `ignoredArgs` echoes), so orientation and dispatch describe the same argument surface.
- Add a small `validation` read to the observation or a `get_state_health` tool that reports the last hub check boundary and tick (see HUB-03 fix); read-only, no state write.
