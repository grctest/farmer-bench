# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- First damage changes persisted state (field soil, lot grade/hold, herd health/treatments, machine condition, notices), and observation reads that same state: `src/farmbench/engine/observe.ts#buildObservation`; alert rows are derived from persisted entities, not a separate counter.
- Read tools (`get_field_status`, `get_nav_breakdown`, `get_crop_guide`, `get_food_safety_status`, etc.) are registered by `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` and `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (committed-artifact, `lat.md/tool-catalog.md`).
- The observation cache is keyed by state identity plus options (`src/farmbench/engine/observe.ts#cachedObservation`, `#observationCacheKey`), so a stale view cannot be served for a new state.
