# Gate 05 — Persistent

Warnings, deadlines, and enabling tools survive ticks, truncation, replay, and the crop-year boundary until resolved.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Tick survival | alerts persist across ticks to deadline | src/farmbench/engine/observe-alerts.ts#namedDeadlines |
| Truncation survival | critical alerts lead ranked slice | src/farmbench/providers/prompt.ts#selectPromptAlerts |
| Floor guarantee | deadline floor kept under truncation | src/farmbench/providers/prompt.ts#truncatePromptToFloor |
| Bounding survival | critical preview retained | src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData |
| Dedup survival | same event never double-posts | src/farmbench/core/ids.ts#uniqueNoticeId |
| Replay survival | notices stable under replay | src/farmbench/engine/facade.ts#stateHash |
| Rollover survival | deadlines cross day 365 | src/farmbench/engine/observe.ts#buildObservation |
| Prompt agreement | prompt and engine agree on facts | src/farmbench/validity/disclosure.ts#promptParityGate |
| Tool refs survive | enabling tools travel with alerts | src/farmbench/engine/observe-alerts.ts#noticeEnablingTool |
| Session agreement | run session renders same slice | src/farmbench/providers/session.ts#runProviderDay |

Verdict: Partial

Evidence class: source-verified with noted gap
