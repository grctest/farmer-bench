# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified.
- Severity/ranking is bounded: `src/farmbench/providers/prompt.ts#selectPromptAlerts` sorts by `#alertPriority` then id and dedupes by id (`#uniqueBy`), so the slice is deterministic.
- Truncation is bounded and preserves critical payload: `#truncatePromptToFloor` keeps at most `MAX_DROPPED_CRITICAL_ALERT_IDS` (8) dropped critical alerts, 8 nearest deadlines, and aggregates critical enabling tools before slicing (`src/farmbench/providers/prompt.ts:227`, `:378-429`).
- Alert dedupe is invariant-checked: `src/farmbench/engine/state/invariants-notice-dedup.ts#noticeDedupReport`, `#assertNoticeStableIdReemission` (runs under the summary-validate gate, committed-artifact).
- Notice volume is capped at the observation layer and reports `noticeCount`/`noticesDropped` from the same merged list (committed-artifact, `lat.md/tools.md`).
- No unbounded alert growth path was found in the prompt builder.
