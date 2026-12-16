# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation builder: `src/farmbench/engine/observe.ts#buildObservation`.
- Alert normalisation: `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` resolves every hint through `src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool` and validates against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
- Deadlines: `src/farmbench/engine/observe-alerts.ts#namedDeadlines` on a 60-day horizon.
- Prompt surface: `src/farmbench/providers/prompt.ts#buildDayPrompt`, private `#selectPromptAlerts` (severity-ranked, id-deduped) and `#truncatePromptToFloor` (retains dropped critical alerts with enabling tools and nearest deadlines; publishes `droppedCriticalEnablingTools`).
- Integrity: `src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled` fails closed at install; `#validateRegisteredToolReferenceStrict` returns `UNKNOWN_TOOL`/`EMPTY_REFERENCE`.
- Warning precedes irreversible loss in the sampled paths (withdrawal, quarantine and hold alerts are emitted while the gate is still openable). No path was found where a warning is emitted only after the enabling action is gone.

Residual: alerts carry bounded detail and the prompt slice is capped (200 tool names, 8 critical alerts, 8 nearest deadlines); see audit 12.
