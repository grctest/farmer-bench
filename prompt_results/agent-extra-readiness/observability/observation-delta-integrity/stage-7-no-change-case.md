# Stage 7 - No-change case

Does an unchanged observation yield no deltas, and a new day yield the full view?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| New day -> full view | Pass | `observe.ts:3561-3564` |
| Unchanged counts omitted | Pass | `:3618-3625` |
| Unchanged finance omitted | Pass | `:3636` |
| Empty `changes` omitted | Pass | `:3637` |
| `noticesDropped` always echoed when defined | Note | `:3626-3628` (unconditional spread) |
| Transcript changes included | No | `changes` has no `transcript` key (`:3592-3609`) |

## Trace

- On a day rollover the function returns the whole current observation, which is the documented behaviour.
- Within the same day and with no state change, the optional count/finance/change fields are all absent; the delta reduces to the header (`yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick`). Strictly, `noticesDropped` is still emitted whenever it is defined, so the object is not empty (F-11-04, Low).
- A same-day change to the day transcript does not appear at all, because `changes` enumerates only fields/herds/workOrders/alerts/notices/deadlines/postings/events (F-11-01, Medium).
