# Character floor

**Docs:** `lat.md/remediation-state.md#Agent observability`, `lat.md/providers.md#Prompt module`. **Source:** `providers/prompt.ts#buildDayPrompt:347`, `providers/prompt.ts#truncatePromptToFloor:303`, `providers/session.ts#MIN_USABLE_PROMPT_CHARS:227`, `runner/dispatcher-transcript.ts#boundToolResultData`. Evidence `S`.

## Intended behaviour

Truncation respects the 12,000-character observation budget and the 4,000-character floor; a truncated view remains replayable.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Busy day overflow | Default `maxObservationChars = 12,000` (`prompt.ts:350`); trim steps drop notices/alerts/transcript before the floor (`:483-629`) `S` | guarded |
| Floor | `runProviderDay` floors the window at `MIN_USABLE_PROMPT_CHARS = 4,000` (`session.ts:227,348,532`) `S` | guarded |
| Critical payload | `truncatePromptToFloor` writes the marker plus ≤8 critical alerts and ≤5 deadlines, returning `null` only for genuine overflow (`prompt.ts:303-334`) `S` | guarded |
| Tool-result preview | `boundToolResultData` reserves 1,200 of 2,000 preview chars for decision-critical fields under a 512 KiB cap (`limits.ts:22,25,28`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
