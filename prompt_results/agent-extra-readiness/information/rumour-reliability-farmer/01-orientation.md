# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface rumours, their reliability tags and the enabling brief/event tools?

**Docs:** `lat.md/information-programs.md#Advice and rumours` (rumours are published observations with explicit reliability), `lat.md/tool-catalog.md#Observation and memory` (`get_observation` at order 0, phase `*`), `lat.md/tool-plumbing.md#Information economy`, `lat.md/state-model.md#Core and extensions`.

## What works (source-verified)

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `get_observation.invoke` (order 0, phase `*`) spreads `buildObservation(state, …)` and appends `rumours: seededBriefingRumours(seed, yearIndex, observedDay, undefined, state.market)` (lines 338–358). The seed comes from the invoke context (fallback `'farmbench'`), and the run seed is normally `'1'` in fixed mode (`lat.md/public-api.md#Settings` → `settings.ts#resolveSeed` fallback `'1'`).
- Each returned rumour is a `RumourItem` (`info-network.ts#RumourItem`, lines 189–214) carrying `tag`, `sourceTag`, `confidence`, `reliability`, `calibratedReliability`, `evidenceStrength`, `observedDay`, `claimDay`, `stale`, optional `claim`, and `stateChange: false`. So the reliability tag *is* readable by a tool-calling agent.
- `src/farmbench/engine/observe.ts#buildObservation` builds an `info` slice whenever `extendedSystems.infoNetwork` exists (lines 4112–4121, 4356). That slice publishes `knowledgeFlags` via `knowledgeFlagReadouts(...)` (line 4153), `eventOffers` via `eventOfferReadouts(...)` (line 4156), the `adviceSources` table (lines 4157–4166), retained `adviceReads` and `pendingAdvice`, and `enablingTool: 'get_advice'` (line 4219). The slice is explicitly labelled `ADVISORY_PROJECTION_BASIS` with `settlementInput: false` (lines 887–892, 2881–2883).
- The dashboard town board surfaces rumours separately: `src/_elysia/app/src/sessions/observation.ts` lines 3782–3796 call `townBoardRumours(seed, year, day, market)` and copy `knowledgeFlags`/`eventOffers`. `lat.md/web-client.md` line 924 states "Rumour reliability is a published band, never a hidden draw."

## What is broken or missing for an AI agent

- **`buildObservation` itself does not include rumours.** The `info` slice contains flags, offers and advice, but no `rumours` key. Rumours exist only in the `get_observation` tool result and the dashboard projection. The model's day prompt uses `src/farmbench/providers/prompt.ts#buildDayPrompt` → `cachedObservation(...)` (lines 523–543), which is `buildObservation`; no `rumour` symbol appears in `prompt.ts` (grep-verified). A text-only agent that never calls `get_observation` therefore never sees the briefing, and the prompt context does not match the tool view the docs describe as "every observation carries seven rumour rows" (prior report headline).
- **No enabling brief/event tool is advertised beside the rumour rows.** `RumourItem` has no `enablingTool` field; the `info.events` slice does (`enablingTool: 'attend_event'` in `eventOfferReadouts`, `info-network.ts#EventOfferReadout`), but a rumour reader must already know to call `get_observation`/`get_advice`.
- The `info` slice is gated on the `infoNetwork` seam existing. On a fresh run it is absent until some info tool writes the seam (`info-common.ts#withInfo`), so flags/offers are not in the *first* observation even though they are static catalog data.

## Fix

1. Move the rumour array into `buildObservation` (e.g. `rumours: seededBriefingRumours(seed, year, day, undefined, state.market)` alongside the `info` slice at `observe.ts#buildObservation`), and have `get_observation` stop appending it separately. This makes the prompt and the tool view agree and removes the duplicate projection.
2. Add `enablingTool: 'get_advice' | 'attend_event'` (as appropriate) to the rumour/claim readout so a text-only agent can discover the next action from the row itself.
3. Seed the `infoNetwork` seam at run creation (or make `eventOfferReadouts` fall back to the published catalog when the seam is absent) so the first observation always lists event offers.

**Evidence labels:** source-verified (file/symbol cited above); the prompt-level absence of `rumour` in `prompt.ts` is grep-verified static evidence, not a runtime probe.
