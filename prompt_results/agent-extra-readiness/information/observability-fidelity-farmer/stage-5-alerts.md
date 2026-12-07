# Stage 5 — Alerts

Do alerts leak fidelity-derived values or hidden canonical truth?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `noisy` may append one ambiguous alert | `ambiguousAlerts` `src/farmbench/runner/observability.ts:163-178`, called `:201` | source-verified |
| `delayed` keeps only expired/no-expiry alerts | `src/farmbench/runner/observability.ts:226-230` | source-verified |
| `missing` does not drop alerts in the observation path | `src/farmbench/runner/observability.ts:242-274` touches fields/herds/workOrders/notices only | source-verified |
| Critical alerts hidden by fidelity are surfaced with enabling tools | `unobservableCriticalAlerts` `src/farmbench/providers/prompt.ts:535-551`, published `:924-926` | source-verified |
| Alert dedup/ranking before prompt | `selectPromptAlerts` `src/farmbench/providers/prompt.ts:552-556` | source-verified |

## Trace

- Tool/schema: prompt window and `get_observation`.
- Registration/availability: `buildDayPrompt` and dispatcher read projection.
- Handler: fidelity alert transforms.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: `noisy` can introduce a synthetic medium alert (`observability:ambiguous-alert`); `delayed` withholds current-day alerts with a future expiry.
- Ledger/NAV: untouched.
- Source symbol: `src/farmbench/runner/observability.ts:163-178`, `src/farmbench/providers/prompt.ts:535-551`.
- Evidence class: source-verified.

## Result

Pass with a caveat. The prompt window recovers hidden critical alerts with their enabling tools, so a withheld alert cannot hide an unreachable remedy there. The `get_observation` payload has no equivalent "withheld critical" record at `delayed` (F-10-05, Low).
