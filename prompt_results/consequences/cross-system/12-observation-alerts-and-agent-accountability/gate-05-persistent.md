# Gate 5 - Persistent

**Verdict: PASS**

- Evidence class: source-verified.
- Warnings and deadlines derive from persisted state each round; `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex` keeps a prior-year notice from reading as current (committed-artifact).
- Enabling tools survive truncation as `droppedCriticalEnablingTools` and in the retained critical alert payload (`src/farmbench/providers/prompt.ts#truncatePromptToFloor`, `buildDayPrompt` return window).
- Dedup by `src/farmbench/core/ids.ts#uniqueNoticeId` and event-key stable ids (`#stableNoticeId`) prevents suffixed twins on re-emission.
- Replay: transcript and observation are deterministic from state; `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` attaches a digest so a truncated preview is auditable against the original payload.
- No phantom warning after the underlying state clears was found: alerts are recomputed from current state each round.
