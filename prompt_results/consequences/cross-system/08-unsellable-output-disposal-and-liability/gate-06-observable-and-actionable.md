# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; alerts from `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`.
- Food-safety read: `get_food_safety_status` registered by `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (committed-artifact, `lat.md/tool-catalog.md`).
- Waste notices name `collect_waste`/`contain_spill` (`#advanceWasteNightTick`); dead-stock and butcher refusals name their clearing tool (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`).
- Predation alerts: `src/farmbench/engine/predation.ts#predationAlerts`.
- Enabling tools resolve against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
