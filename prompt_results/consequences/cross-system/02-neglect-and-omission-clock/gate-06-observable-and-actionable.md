# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation` publishes `readiness.herdCare` with due reasons from `careStatus`, plus alerts, deadlines and notices.
- Enabling tools: `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` normalises every hint and validates it against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
- Named deadlines: `#namedDeadlines` (60-day horizon).
- Waste notices carry `enablingTool: 'collect_waste'`/`'contain_spill'`; machine pauses surface recovery alerts (committed-artifact, `CHANGELOG.md`).
- Prompt slice: `src/farmbench/providers/prompt.ts#buildDayPrompt` front-loads enabling tools and keeps dropped critical ids (`#truncatePromptToFloor`).
- Residual: a clock that never fires (F-02-01) cannot be observed; that is the gate-3/5 gap, not a separate dead hint.
