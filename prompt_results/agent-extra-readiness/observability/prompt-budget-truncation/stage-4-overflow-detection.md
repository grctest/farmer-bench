# Stage 4 - Overflow detection

Find where `estimatedChars` exceeds `maxPromptChars`.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Budget = observation budget - schema - output reserve | Pass | `prompt.ts:668-676` |
| Output reserve from maxTokens | Conditional | `session.ts:587-589`; `prompt.ts:669-672` |
| Reserve when `maxTokens` unset | **0** | `prompt.ts:669-672` | source-verified |
| Overflow flag | `estimatedChars > maxPromptChars && !truncated` | `prompt.ts:912` |
| Estimated chars | Rendered prompt length | `prompt.ts:894` |
| Busy-day probe | Not captured | runtime not re-probed | historical |

## Trace

- The loop trims while `rendered.prompt.length > maxPromptChars` (`:861-868`), so overflow detection is the loop condition plus the published flag.
- Defect (F-12-02, Medium): if `maxTokens` is not supplied, `outputReserveChars` is 0 and the prompt may use the entire discovered context, leaving no room for the model's response. `runProviderDay` forwards `outputTokenReserve: options.maxTokens` only when defined (`session.ts:587-589`).
- Defect (F-12-03, Low): the floor-truncation path is called with `Math.max(maxPromptChars, floor)` (`:876-878`). When the 4,000-char floor exceeds the computed prompt budget, the final prompt can be longer than `maxPromptChars` while `overflow` is reported false because `truncated` is true (`:912`). The window record then understates over-budget pressure.
- The concrete busy late-season day was not re-probed; overflow is guaranteed by the trim loop's existence, not demonstrated here.
