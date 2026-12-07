# Stage 2 - Window discovery

Trace `discoverObservationChars`: is the chosen budget explicit, model-derived, or a degraded 12k fallback?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Explicit override wins | Pass | `providers/session.ts:281-288` |
| Model context * 4 | Pass | `:320-325`; `CHARS_PER_TOKEN` in `prompt.ts` |
| Empty listing fallback | 12k, degraded | `:292-300` |
| Model not found fallback | 12k, degraded | `:301-310` |
| Invalid context fallback | 12k, degraded | `:311-319` |
| Listing error fallback | 12k, degraded | `:327-338` |
| No listing method | 12k, default | `:339-344` |
| Degraded flag surfaced | Pass | `session.ts:531` -> `contextDegraded` (`:127`); `season/attempt.ts:494-600` |
| Degraded source affects schema accounting | Yes (bug) | `session.ts:559-564` | source-verified |

## Trace

- Budget selection is ordered: explicit, then adapter context, then 12k. A failed or empty listing is marked `degraded: true`, and the season attempt records `contextDegraded`, so a report cannot mistake a fallback for a discovered budget.
- Defect (F-12-01, Medium): `includeToolSchemaChars` is false exactly when the source is `default` or starts with `fallback:`. In that case `toolSchemaChars = 0` (`session.ts:559-564`), so `maxPromptChars = maxObservationChars - 0 - outputReserve` (`prompt.ts:673-676`) ignores the real schema bytes - even though the native schemas are still sent to the provider. A degraded 12k budget is therefore optimistic about what actually fits.
- The usable window is floored at 4,000 chars (`session.ts:256,398-402`), so a tiny discovered context does not abort with zero calls.
