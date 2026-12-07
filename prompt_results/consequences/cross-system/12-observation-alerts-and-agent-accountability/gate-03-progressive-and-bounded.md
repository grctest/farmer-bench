# Gate 3 — Progressive and bounded

**Verdict: partial.**

Severity ranks and the slice is bounded, but duplicate notices are *uniquified* rather than deduped, so they are not silently dropped only because they consume space.

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_observation` |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/providers/prompt.ts#selectPromptAlerts` (rank by priority, dedupe by exact id) |
| Scheduler/Night caller | `buildDayPrompt` (line 552) |
| Persisted state | notice list |
| Observation/alert | ranked `AlertObservation[]` |
| Recovery action | enabling tool of surviving alerts |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/core/ids.ts#uniqueNoticeId`; `src/farmbench/providers/prompt.ts#selectPromptAlerts` |
| Evidence class | source-verified |

## Finding O3-1 (Medium)

`uniqueNoticeId(base, notices)` calls `uniqueId`, which suffixes on collision. It
therefore *guarantees distinct ids* for repeated notices instead of returning the
existing id. `selectPromptAlerts` dedupes only by exact `alert.id`, so a notice
re-emitted through `uniqueNoticeId` on the same tick is not collapsed and can
crowd out critical rows in the bounded slice. The doc comment explicitly says an
identical event key should use `stableNoticeId` "at the validity boundary", but
the mandatory duplicate-notice path is not enforced by `uniqueNoticeId` itself.
