# Stage 1 — Orientation

## Question

Before any request, do `buildObservation` and the info reads surface the published advice sources and the enabling `get_advice` tool?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (lines 7–11) says published sources carry explicit accuracy and bias and that `get_advice` reports them, with individual advice shaped by `adviceSource` and `adviceObservation` "whose published form omits the engine's hidden `truth` field". `lat.md/tools.md#Observations` (lines 19–25) says a compact observation projects fields, alerts, notices, and opportunities so an agent can act without hidden-state lookups. `lat.md/tool-catalog.md#Info, compliance, and systems` (lines 37–43) lists `infoAdviceToolEntries` as the advice seller.

## What works

- `get_observation` is live and reachable: the fixed-seed dispatcher probe returned `observationOk: true` with 31 top-level keys (`fields`, `notices`, `alerts`, `opportunities`, `deadlines`, `rumours`, `cashFlow`, `workOrders`, `readiness`, …), matching the docs.
- Rumours are surfaced before any request: `seededBriefingRumours` is called from `src/farmbench/tools/registry/observe.ts:266`, and the probe observed `rumourCount: 7` with a sample `{tag:'price', sourceTag:'neighbour_coffee', confidence:0.38, observedDay:1, claimDay:1, stale:false, stateChange:false}`. Confidence is a published band, not hidden truth.
- The information-network read exists and is callable: `get_info_network` (`observe.ts:1203-1214`) returns `informationNetworkSnapshot`, which includes the 8-entry `catalogue.adviceSources` and `catalogue.events`.
- Schema fallbacks are live as documented (`lat.md/tool-domains.md#Schema fallbacks`): `fallbackArgKeysFor('get_advice')` includes `source` and `topic` (probe: `getAdviceSchemaHasSource: true`, `getAdviceSchemaHasTopic: true`), so a native tool caller can supply the arguments.

## What is broken or missing for an AI agent

- **No advice source or enabling-tool hint in the observation.** Probe: `observationMentionsGetAdvice: false` and `observationMentionsAdviceSources: false`. The 31-key observation never names `get_advice`, `get_info_network`, or any of the eight source ids. A text-only agent that relies on the observation alone does not learn that paid advice exists or which sources publish accuracy/bias.
- **The enabling catalog requires a second, undiscoverable call.** The eight sources are only visible through `get_info_network`; nothing in `buildObservation` points at that tool. Native tool schemas carry the tool name, so a native caller can still find it — hence Medium, not High.
- The absence of any orientation hint matters more because the observation *does* advertise other enabling affordances (`crewHint`, `pendingInputs`, `opportunities`, `lockedUntilPhase`), so the omission is an inconsistency rather than a general design choice.

## Fix

1. Add a compact `advice` view to `src/farmbench/engine/observe.ts#buildObservation` carrying the catalogued source ids with their published accuracy/bias bands and a hint naming `get_advice` (paid read) and `get_info_network` (catalog).
2. Alternatively add one `advice` entry to `visibleProfitOpportunities` so the existing `opportunities` slice advertises `get_advice` with `tool`/`label`/`requires`, matching `lat.md/tools.md#Observations` line 24.

## Evidence citations

`lat.md/information-programs.md#Advice and rumours:7-11`; `lat.md/tools.md#Observations:19-25`; `src/farmbench/tools/registry/observe.ts:250-273` (`get_observation`), `:1200-1214` (`get_info_network`); `src/farmbench/engine/info-network.ts#seededBriefingRumours:249-263`; `probes/out-orientation.json` fields `observationTopKeys`, `observationMentionsGetAdvice`, `observationMentionsAdviceSources`, `rumourCount`, `sampleRumour`, `getAdviceSchemaHasSource/Topic`.
