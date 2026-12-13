# Stage: notices

Design intent: `lat.md/providers.md#Agent observability` says the notice cap retains actionable notices first (`:59`), while `:61` says the prompt notices are capped at the newest 25. The prompt asks that the 25-notice cap prioritise severity/actionability, not insertion order.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | notices appear in the observation. |
| Reachable | Yes | any notice-producing system. |
| Executed | Yes | the first trim step slices notices (`src/farmbench/providers/prompt.ts:694-700`). |
| Effective | Partial | newest 25 by id order, not actionable-first (F46-2). |
| Observable/recoverable | Yes | `trimmedSections` records the step. |
| Settled/durable | N/A | prompt-only reduction. |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Observation cap:** `MAX_OBSERVED_NOTICES = 100`; actionable notices are kept first with pond priority, then passive, then sorted by id (`src/farmbench/engine/observe-views.ts:31`, `:4542-4573`).
- **Prompt cap:** `value.notices.length <= 25 ? null : { ...value, notices: value.notices.slice(-25) }` (`src/farmbench/providers/prompt.ts:694-700`).
- **Ordering at the prompt boundary:** because the observation is id-sorted, the tail slice keeps the 25 highest ids, which may all be passive notices.
- **Enabling tools:** `visibleToolNames` iterates the notice list in order (`:350-352`), so a notice evicted at the prompt boundary also loses its tool lead.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/providers/prompt.ts#buildDayPrompt` notice trim.
- **Evidence class:** source-verified.

## Notes

The observation boundary already implements the policy the prompt asks for; the prompt boundary re-slices without it. A newer passive notice can therefore evict an older actionable one under overflow. F46-2.
