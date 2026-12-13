# Stage 5 - Manage-markets route

Question: do `manage_markets action=bid` and `action=weight` dispatcher routes exist and return real state, not just notices?

## Verdict

Fully functional as read routes. Both are registered under one tool entry, dispatch through a real switch, and return state-derived payloads (they mutate nothing by design).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Single registration | `marketRhythmToolEntries` has one `manage_markets` entry (44-48) | source-verified | Pass |
| Dispatcher switch | `stringArgAny(input, 'action', 'verb')` then enable/calendar/bid/weight (60-271) | source-verified | Pass |
| `bid` route | 79-172 | source-verified | Pass |
| `weight` route | 173-268 | source-verified | Pass |
| Unknown action | `VALIDATION_ERROR` with the action (269-270) | source-verified | Pass |
| Returns farm state | Both branches return the input `state` unchanged | source-verified | Pass (read-only by design) |
| Mutation flag | Absent from both payloads | source-verified | Gap (F03-3) |
| Phase | M/A/E | source-verified | Pass |

## Trace

`manage_markets` is a single registered tool whose handler switches on the action (or `verb`) alias. The bid route validates the crop or lot against state, refuses flower lots on the bushel-only gate, and returns the quote/bid/spread; the weight route validates species against an optional herd and returns the class assessment. Neither writes state. The only concern is presentation: an agent could read a successful bid response as a placed or reserved bid, because nothing in the payload says it was a read.

## Findings

- **F03-3 (Low)** - no `executable`/`mutated` flag on the read payloads.
