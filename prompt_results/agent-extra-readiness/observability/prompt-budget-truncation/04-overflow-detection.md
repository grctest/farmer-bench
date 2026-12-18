# Stage 4 - Overflow detection

## What this stage must prove

When the assembled prompt exceeds the usable window, the run records it and either trims
to a documented floor or ends the day with an explicit `context_overflow` - never a silent
over-budget request and never a false "fits" claim. The contract is
`src/farmbench/providers/prompt.ts#PromptWindow` and
`src/farmbench/providers/session.ts#runProviderDay`.

## What works

- `maxPromptChars` is computed from the discovered window minus counted schema characters
  and the output reserve (prompt.ts:681-689). The output reserve is real: an eighth of the
  window in tokens, floored at 512 and capped at 4,096 (session.ts:615-624), i.e. 2,048
  characters on the 12k default.
- `overflow` is `estimatedChars > maxPromptChars && !truncated` (prompt.ts:925), and
  `runProviderDay` consumes it: on overflow it writes a transcript entry with
  `errorCode: 'CONTEXT_OVERFLOW'`, emits a failed attempt event and returns
  `result('context_overflow', 'context_overflow')` before any adapter call
  (session.ts:822-869).
- `estimatedChars` is the actual prompt length (prompt.ts:906-907, 926), not an estimate,
  and `promptChars` on the transcript entry is the same number (session.ts:840).
- A successful floor cut is distinguished from a genuine overflow: `truncated: true`
  appears on the window and in the transcript (`promptWindowEvidence`, session.ts:540),
  and `overflow` stays false.
- `context_overflow` is preserved as its own failure class through the season taxonomy
  (`src/farmbench/season/attempt.ts#seasonFailureClass`,
  `lat.md/scoring.md#Failure attribution`), so a context limit is not recorded as a harness
  bug.

## What is broken or missing for an AI agent

1. **The critical payload is unbounded, so the floor can fail for the wrong reason**
   (`PBT-03`). `src/farmbench/providers/prompt.ts#truncatePromptToFloor` serialises up to
   8 critical alerts with their full `data`/`requires`, 8 warnings, 8 deadlines, 8 nearest
   dropped deadlines and up to 25 enabling tools (prompt.ts:388-479), then returns `null`
   when `budget <= critical.length + marker.length + 3` (prompt.ts:480-481). A single
   alert with a large `data` object can make a trimmable day fail as `CONTEXT_OVERFLOW`
   with zero provider calls. The doc comment says `null` is returned "when even the floor
   cannot hold that payload (a genuine context overflow)" (prompt.ts:373-377), but the
   payload size is a construction choice, not a property of the day.
2. **`overflow` can be false while the prompt is over `maxPromptChars`** (`PBT-14`).
   When the 4,000-character floor exceeds `maxPromptChars`, the cut is made against
   `Math.max(maxPromptChars, floor)` (prompt.ts:888-892). If it succeeds, the final prompt
   is up to 3,999 characters while `maxPromptChars` may be 0, and `overflow` is false
   because `truncated` is true (prompt.ts:925). The window record stores the pre-floor
   `maxPromptChars` only; the effective floor budget is never recorded.
3. **Overflow can be under-reported because schema characters were not counted**
   (`PBT-10`). On the default/fallback discovery path `toolSchemaChars` is 0
   (session.ts:764-769) although `providerToolsForSession` is sent
   (session.ts:761-763, 944-960). The window can therefore report no overflow for a
   request whose real size is far above the model context.
4. **No window field records the overflow itself.** `promptWindowEvidence`
   (session.ts:524-557) records `truncated` but not `overflow`; the only evidence is the
   `CONTEXT_OVERFLOW` error code on the transcript entry (session.ts:853). That is enough
   to see the outcome but not to distinguish "floor unviable" from "no floor configured".

## How to fix

- Bound the critical payload by characters: per-record message/detail caps, drop `data`
  unless it fits, cap the whole critical JSON at a share of the budget, and degrade in a
  fixed order (warnings → nearest deadlines → critical details) before returning `null`
  (`PBT-03`).
- Add `effectivePromptBudgetChars`/`floorApplied` to `PromptWindow` and the transcript
  evidence, and treat `truncated` as a disclosed over-budget state rather than a clean
  pass (`PBT-14`).
- Count schema characters on every path (`PBT-10`).

## Evidence

Source-verified: prompt.ts:373-377, 378-484, 681-689, 888-907, 925;
session.ts:524-557, 598-624, 764-769, 822-869, 944-960.
Live caller chain: `season/attempt.ts#executeAttempt` → `providers/session.ts#runProviderDay`
→ `providers/prompt.ts#buildDayPrompt`. No runtime probe was run.
