# Stage 5 - Delayed fidelity

Confirm delayed views never surface a record dated later than the simulated current day.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Main observation notices filtered | Pass | strictly earlier than current absolute day (`observability.ts:214-220`) |
| Current-day postings/events withheld | Pass (over-broad) | `postings: []`, `events: []` (`:221-225`) |
| Alerts kept only when expired | Pass | `expiresAtTick === undefined \|\| <= observation.tick` (`:226-230`) |
| Read projection filters current-day records | Partial | `withoutCurrentDay` (`:470-504`) |
| Read projection recurses into arbitrary nesting | No | only keys in `CURRENT_DAY_KEYS` recurse (`:482-486`) |

## Trace

- In the main observation, delayed uses `< currentAbsoluteDay`, so a same-day notice is hidden and an earlier one kept; postings and events are emptied; alerts that have not expired are hidden. Nothing dated later than today can appear because everything is filtered against today.
- Defect (F-10-02, Medium): the generalized projection only descends through keys named `notices`, `postings`, `events`, `transcript` or `activity` (`:283-289`, `:482-485`). A read tool that returns, say, `orders: [{ day: <today> }]` keeps that record because `orders` is not in the set and the loop copies it verbatim. So "delayed" can leak current-day records in read payloads whose container key is not in the hard-coded set.
- Defect (F-10-03, Low): emptying all postings/events rather than only current-day ones is stricter than the doc ("withholds current-day postings and events"), which hides legitimate history.
