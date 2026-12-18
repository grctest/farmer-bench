# Stage 4 — Tool exposure

**Question:** are rumour reads and event attendance registered, routed and callable from the public surface?

**Docs:** `lat.md/tool-catalog.md#Observation and memory` (`get_observation` order 0, phase `*`), `lat.md/tool-plumbing.md#System tool groups#Information economy` (`infoEventsToolEntries` handles `attend_event`), `lat.md/tools.md#Agent tools#Tool registry`, `lat.md/public-api.md#API surface` (export reachability ≠ authority).

## What works (source-verified)

- `src/farmbench/tools/registry.ts#orderedTools` spreads `observeToolEntries` (line 134), `infoAdviceToolEntries` (144) and `infoEconomyToolEntries` (145). `infoEconomyToolEntries` in turn spreads `infoEventsToolEntries` (`src/farmbench/tools/registry/info-economy.ts` line 1409). `#TOOL_REGISTRY` (registry.ts lines 844–905) sorts and wraps them; duplicate names throw at construction.
- `get_observation`, `get_advice` and `attend_event` are all phase `'*'` and carry no `placeholder`/`agentSafe:false`, so `isAgentAdmitted` (registry.ts lines 962–964) includes them in `providerVisibleTools()` (968–970). `INFORMATION_DOMAIN_TOOL_NAMES` explicitly lists `get_observation`, `get_advice` (via `infoAdviceToolEntries`), `attend_event` (via `infoEconomyToolEntries`) and `get_info_network` (lines 221–229) so the bounded prompt slice cannot hide them.
- Routing is name-based and O(1): `#TOOL_BY_NAME` (registry.ts lines 908–917) indexes the registry, `#findTool` resolves aliases (lines 1002–1006), and the dispatcher invokes `ToolDefinition.invoke(state, args, context)`. `get_observation`'s rumour append lives inside that handler (`observe.ts#observeToolEntries` line 351), so it is on the live path.
- `attend_event` accepts three spellings (`eventId`, `event`, `event_id`) with an `anyOf` schema and answers `UNKNOWN_ID` plus the published list (`info-events.ts` lines 33–77). `get_advice` has an explicit `inputSchema` including `sourceId`, `topic`, `signalRef` and `adviceReadId` (`info-advice.ts` lines 247–271), and is marked `readOnly: false` because paid reads charge cash/time (line 244).
- Schema fallbacks cover the relevant args: `src/farmbench/tools/input-schema-fallbacks.ts` declares `get_advice: ['adviceReadId', 'read_id', 'signalRef']` (line 189) and `get_advice: ['sourceId', 'source_id', 'recommendationId']` (line 1366), plus `eventId`/`event` in `COMMON_TOOL_ARG_KEYS` (lines 1298–1299). `attend_event` additionally has a **hand-written** `inputSchema` typing all three spellings (`eventId`, `event`, `event_id`) as strings (`info-events.ts` lines 39–61), so no permissive fallback is needed. The enabling tools are expressible and admitted.

## What is broken or missing for an AI agent

- Tool exposure is *not* the bottleneck for this lens: registration, admittance, schema and routing are all live. The remaining exposure gap is at the **observation/prompt boundary**, not the registry: `buildObservation` (stage 1) omits `rumours`, and `providers/prompt.ts` uses `cachedObservation`, so the agent's text context does not contain the briefing even though the tool result does. An agent must proactively call `get_observation` to discover rumours; nothing in the prompt points at them.
- `attend_event` and `get_advice` are registered in the broad provider surface; per-phase session availability is narrower (night rejects non-read mutations, `lat.md/simulation.md#Phase clock`), but both are phase `'*'` so morning/afternoon/evening access is genuine. No evidence of a dead or duplicate tool name for these three (registry construction would throw on duplicates).
- Export reachability via `src/farmbench/public/engine.ts`, `engine-misc.ts` and `api-manifest.json` makes the *helpers* (`rumourTruthRate`, `knowledgeFlagReduction`) callable by an external JS consumer, but that is not the agent tool surface. `lat.md/public-api.md#API surface` explicitly warns that an export makes a helper reachable, not authoritative; the audit treats these as API artifacts, not live tool callers.

## Fix

1. Add the rumour briefing to `buildObservation` (stage 1 fix) so the prompt and `get_observation` agree; optionally name `get_observation` as an `enablingTool` on any rumour-related alert.
2. Keep the explicit `get_advice`/`attend_event` entries in `INFORMATION_DOMAIN_TOOL_NAMES`; if a future prompt-slice shrink removes them, this set is the guard to update (already correct today).
3. No registry change is needed for the flag/rumour helpers themselves; instead remove or rewire `rumourTruthRate` (stage 3) so the published API does not imply an unused authority.

**Evidence labels:** source-verified (registry, fallback and handler line ranges); no runtime dispatcher probe was run.
