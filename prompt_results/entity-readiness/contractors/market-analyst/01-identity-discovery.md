# Stage 1 — Identity, service ID and discovery

## Question

Does the `market_analyst` source carry accuracy 0.60, bias 0.10, fee 50,000 ¢,
lag 1 day, 0.25 owner-hours and a no-conflict flag; is it exposed exactly once
through `get_advice` / `infoAdviceToolEntries` / `exportToolSchemas`; is the
no-conflict posture discoverable; and does any alias collapse it into the
dealer or weather service?

## Result

Gate **Exposed: pass**. Gate **Reachable: pass**. Gate **Observable: pass**.
Evidence class: `source-verified` throughout.

### Published source record

`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` contains
exactly one `market_analyst` entry:

| Field | Value | Matches prompt |
|---|---|---|
| `id` | `market_analyst` | yes |
| `kind` | `analyst` | yes |
| `accuracy` | `0.6` | yes |
| `bias` | `0.1` | yes |
| `costCents` | `50_000` | yes |
| `lagDays` | `1` | yes |
| `ownerHours` | `0.25` | yes |
| `sellsRecommendation` | `false` | yes (no-conflict) |

`adviceSource('market_analyst')` resolves by exact `id` match and rejects
unknown ids with a `RangeError`; there is no alias table over source ids.

### Registration, visibility and schema

| Layer | Symbol / evidence |
|---|---|
| Registry entry | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — one entry, `order: 54`, `name: 'get_advice'`, `domain: 'observe'`, `action: 'get_advice'`, `phase: '*'`, `readOnly: false` |
| Duplicate check | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` throws on any duplicate tool name at construction |
| Provider visibility | `providerVisibleTools()` = `[...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES].filter(isAgentAdmitted)`; `get_advice` has no `placeholder` and no `agentSafe: false`, so it is admitted exactly once |
| Alias check | `ENV_TOOL_NAME_ALIASES` (`src/farmbench/tools/input-schema-fallbacks.ts`) and `CONSULTATION_TOOL_ALIASES` contain no `get_advice` alias; no alias resolves to an analyst read |
| Schema export | `exportToolSchemas()` maps `providerVisibleTools()`; `get_advice` appears with `schemaVersion` and the declared `inputSchema` |
| Argument surface | declared `inputSchema.properties`: `action, adviceReadId, read_id, signalRef, source, sourceId, source_id, topic, crop_id, field_id, herd_id, lot_id, machine_id, order_id, worker_id, work_order_id, yearIndex, fromDay, toDay`, with `additionalProperties: false` |
| Normalization | `normalizeToolArgKeys` mirrors `source_id` → `sourceId` (and other snake/camel ids); the handler also reads `source|sourceId|source_id` explicitly via `stringArgAny` |
| Availability predicate | no `available`, no `prerequisite`; `domain: 'observe'` is not in the livestock-only or external-labour gates; `isToolAvailableInPhase` accepts `'*'` in every phase |
| Caller economics | `costCents`, `capBps`, `accuracy`, `value`, `observedAt` are not in the schema; closed schema rejects them with `VALIDATION_ERROR` |

### No-conflict posture is discoverable

- `get_advice` response carries `conflictOfInterest: source.sellsRecommendation`
  (`false`) and publishes the full `sources` array on a source-less call:
  `id, kind, accuracy, bias, costCents, lagDays, ownerHours,
  conflictOfInterest, coveredBySubscription`.
- `src/farmbench/engine/observe.ts#buildObservation` publishes an `info`
  slice whose `adviceSources` includes `sellsRecommendation`,
  `qualityMultiplier` (`adviceQualityMultiplier`, 0.5 for the analyst) and
  `biasScore` (0.5). This slice exists only once
  `state.extendedSystems.infoNetwork` exists; before the first info purchase
  the agent still sees the same catalogue via
  `get_info_network` (`src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot`,
  `catalogue.adviceSources`) and via `get_advice` with no source.
- `src/farmbench/engine/observe.ts#buildObservation` also publishes
  `adviceReads` with `confidence.accuracy/bias` and `ageDays`.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Source record fields | `info-network.ts#PUBLISHED_ADVICE_SOURCES` | source-verified | pass |
| Exactly one registry entry | `info-advice.ts#infoAdviceToolEntries`, `registry.ts#TOOL_REGISTRY` | source-verified | pass |
| Provider-visible once | `registry.ts#providerVisibleTools`, `#ALIAS_TOOL_ENTRIES` | source-verified | pass |
| Schema admits handler args | `info-advice.ts` inputSchema, `registry-types.ts#normalizeToolArgKeys` | source-verified | pass |
| No shadow/alias collapse | `input-schema-fallbacks.ts#ENV_TOOL_NAME_ALIASES` | source-verified | pass |
| No-conflict discoverable | `info-advice.ts` response, `observe.ts#buildObservation` | source-verified | pass |
| Availability | `registry.ts#availableToolsForState`, `registry-types.ts#isToolAvailableInPhase` | source-verified | pass |

## Trace record

- Public tool: `get_advice` (observe domain, `phase: '*'`).
- Handler: `infoAdviceToolEntries[0].tool.invoke`.
- Engine mutation: none at discovery; purchase path is stage 2.
- Observation/alerts: `adviceSources` in `info` slice; `get_info_network`
  catalogue.
- Ledger/NAV: none for discovery.
- Evidence: `source-verified`; no runtime probe.

## Status

Partially satisfied at the capability level (all stage-1 claims pass) but the
overall entity verdict remains Partially functional because of the stage-2
consumer gaps.

