# Stage 5 - Trim steps

Trace each `trimSteps` cut in order.

## Evidence matrix

| Order | Step | Cut | Source |
| --- | --- | --- | --- |
| 1 | notices | keep last 25 | `prompt.ts:689-695` |
| 2 | alerts | keep 25 ranked + 8 deadline floor | `:696-734` |
| 3 | transcript | last 5 | `:735-751` |
| 4 | postings | last 25 | `:752-764` |
| 5 | events | last 25 | `:765-777` |
| 6 | infrastructure | drop whole slice | `:778-786` |
| 7 | externalities | drop whole slice | `:787-795` |
| 8 | activity | postings/events to last 5 | `:796-814` |
| 9 | tool-transcript | transcript limit 5 -> 2 | `:815-822` |
| 10 | opportunities | drop (unless preserved) | `:823-833` |
| 11 | weather | drop | `:834-842` |
| 12 | reputation | drop | `:843-849` |
| 13 | yesterday | drop | `:850-858` |

## Trace

- The loop stops as soon as the prompt fits (`:861-862`), applies one step at a time, records the step name in `trimmedSections`, and re-renders without cache (`:863-867`).
- Each step returns `null` when it has nothing to cut, so `trimmedSections` reports only real reductions.
- Deadlines are **not** a trim step: `observation.deadlines` is never sliced. Alerts are sliced, but with a deadline-bearing floor and with ids recorded (`droppedDeadlineAlertIds`, `:726-730`).
- Defect (F-12-04, Low): the deadline floor is 8 and the recorded dropped-deadline ids are capped at 8, so on a very busy day some deadline-bearing alerts are removed from the alerts body with only partial id evidence. Their entries in `deadlines` and their tool names in the tool line still survive.
