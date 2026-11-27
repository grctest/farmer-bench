# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface rumours, their reliability tags and the enabling brief/event tools?

**Source-verified — yes for rumours and tags, partially for enabling tools.** `src/farmbench/tools/registry/observe.ts#get_observation` (lines 306-323) spreads `buildObservation` and adds `rumours: seededBriefingRumours(seed, yearIndex, day)`. Each `RumourItem` (`info-network.ts:186-199`) publishes `tag`, `sourceTag`, `confidence`, `observedDay`, `claimDay`, `stale` and `stateChange: false`. The published tag set is `BRIEFING_RUMOUR_TAGS` (lines 239-247), and the reliability band per tag is visible in `RUMOUR_RELIABILITY` (lines 166-174) through the module's public barrel.

The enabling tools are registered: `attend_event` is defined in `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` and folded into `infoEconomyToolEntries` at `info-economy.ts:1221`, which `registry.ts:136` includes in `TOOL_REGISTRY`; `get_advice` is at order 54. `buildObservation.infoView` publishes `enablingTool: 'get_advice'` (`observe.ts:2414`), but the rumour array itself carries no `enablingTool` hint pointing to `attend_event` or `get_advice`.

**Verdict:** rumours and tags are surfaced; a small orientation gap exists because the rumour payload names no enabling tool. **Fix (Low):** add `enablingTool: 'get_advice'` to each briefing rumour item or to the `rumours` array wrapper.
