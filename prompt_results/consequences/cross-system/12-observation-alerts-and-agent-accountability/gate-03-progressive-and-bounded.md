# Gate 3 — Progressive and bounded

Severity and deadline mature under clamps; alerts dedupe without silently dropping critical items. Evidence class: **source-verified**.

| Mechanism | Bound | Evidence |
|---|---|---|
| Alert slice | 25 ranked alerts + up to 8 deadline-bearing extras | `MAX_PROMPT_ALERTS` 25, `MAX_PROMPT_DEADLINE_ALERT_FLOOR` 8 (`prompt.ts:217-222, 703-737`) |
| Dropped critical disclosure | up to 8 ids and their enabling tools | `MAX_DROPPED_CRITICAL_ALERT_IDS` 8 (`prompt.ts:387, 544, 900-908`) |
| Prompt floor | critical alerts, enabling tools, nearest deadlines, spillover line | `truncatePromptToFloor` (375-481) |
| Duplicate alerts | one per id, highest severity first | `selectPromptAlerts` (277-293) |
| Duplicate notices | `uniqueNoticeId` suffixes repeats and `assertNoticeStableIdReemission` rejects suffixed twins (opt-in under `FARMBENCH_VALIDATE_SUMMARY`) | `core/ids.ts`, `invariants-notice-dedup.ts` |
| Tool result | 512 KiB cap, 2,000-char preview, 1,200 critical reserve | `runner/limits.ts`, `dispatcher-transcript.ts#boundToolResultData` |
| Tool-name slice | 200 names, enabling tools and expansion levers first | `MAX_PROMPT_TOOL_NAMES` 200 (`prompt.ts:212, 324-368`) |
| Observability | fixed level set; noise bands published | `observability.ts:19-26` |
| Severity ranking | `alertPriority` then id | `observe-alerts.ts#alertPriority`, `prompt.ts:282-285` |

The deadline floor exists precisely so truncation cannot drop due dates. Dedup keeps the highest-severity copy because ranking happens before the id filter.

## Verdict

Gate 3 passes for the prompt surface. One disclosure gap remains in the observation transform: `delayed` removes active alerts without a note (F12-02).
