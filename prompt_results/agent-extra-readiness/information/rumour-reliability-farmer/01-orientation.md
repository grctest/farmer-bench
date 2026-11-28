# Stage 1 — Orientation

`buildObservation` and `get_observation` surface seeded rumours with tags, confidence, staleness and source tags. **Works.** [source-verified]

- `get_observation` joins `rumours: seededBriefingRumours(seed, yearIndex, day)` into its data (`src/farmbench/tools/registry/observe.ts:310-323`); seed falls back to `'farmbench'`.
- `RumourItem` shape: `tag, sourceTag, confidence, observedDay, claimDay, stale, stateChange` — `src/farmbench/engine/info-network.ts:185-199`.
- Enabling event tool `attend_event` is exposed via `infoEventsToolEntries` folded into `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:76,1221`) and registered at `src/farmbench/tools/registry.ts:136`.
- Design intent: `lat.md/information-programs.md#Advice and rumours` says reliability tags are supposed to inform decisions. [committed-artifact]

Verdict: rumours and enabling tools are visible.
