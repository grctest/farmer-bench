# 05 — Delayed fidelity

## Question

Confirm delayed views never surface a record dated later than the simulated current day.

## Verdict

**Fail on read tools (F-01).** The main observation correctly withholds today's notices, postings, events and transcript, and keeps persistent/expired alerts. The arbitrary read-tool projection over-applies a `day >= current` filter to every array record, deleting legitimate scheduled and forward-looking data.

## Source check (`source-verified`)

`src/farmbench/runner/observability.ts#applyObservability` delayed branch:

- `notices`: keeps `notice.yearIndex * 365 + notice.day < observation.date.yearIndex * 365 + observation.date.runDay`. A notice recorded on the current day is withheld; a future-dated one is also withheld.
- `activity`: `transcript: []`, `postings: []`, `events: []`.
- `alerts`: keeps persistent alerts (`expiresAtTick === undefined`) and alerts with `expiresAtTick <= observation.tick`; active time-limited alerts are withheld and counted in `observability.notes`.
- It does not alter fields, herds, work orders or deadlines.

`src/farmbench/runner/observability.ts#applyAgentObservability` delayed branch:

- `projectValue` filters every array entry through `recordAbsoluteDay` (`record.day ?? record.runDay`, defaulting missing `yearIndex` to the current year): entries with `absoluteDay >= currentAbsoluteDay` are removed.
- `withoutCurrentDay` also filters records under `CURRENT_DAY_KEYS`.
- `recordAbsoluteDay` has no notion of whether `day` means "recorded day" or "scheduled/due day".

## Runtime probes (`runtime-probed`, seed 1)

### Main observation

Synthetic state at day 2 with notices dated day 1 (yesterday), day 2 (today), day 3 (future):

- full notices: `N-FUTURE@3`, `N-TODAY@2`, `N-YESTERDAY@1`
- delayed notices: `N-YESTERDAY@1` — no current/future notice leaks.
- `applyAgentObservability` over the same rows with `currentDay: 2` kept only `N-YESTERDAY`.
- In a live 4-level session after advancing to day 5, `activity.transcript`, `postings` and `events` were empty at delayed.

### Read tools (the defect)

Fresh seed-1 session, day 1, comparing every `get_*` tool result under `full` vs `delayed`:

| Tool | Full | Delayed | Why it is wrong |
|---|---|---|---|
| `get_chain_audit` | 31 `rows` | 0 `rows` | Every row carries `yearIndex:0, day:1` as the duty day; the predicate deletes the whole checklist. |
| `get_elevator_slots` | 7 `slots` | 0 `slots` | Slots are keyed by `day: 1..7` (future availability); all are removed at day 1. |
| `get_lease_status` | `upcomingRent` 2 | `upcomingRent` 0 | Rent installments carry `day: 1` (today) and `day: 215`; both are removed. |

The same `get_*` sweep showed these are the only day-dated array shrinks at seed 1; `get_weather_forecast` is unaffected because it uses `targetDay` rather than `day`.

## What works

- Current-day notices and the tool transcript are withheld from the main observation.
- Persistent alerts remain visible; expired time-limited alerts remain; active ones are withheld with an explicit note.
- `get_notices` and `get_events` read tools did not leak current-day records in the seed-1 probe.

## What is broken or missing

- **F-01 (High):** `applyAgentObservability` treats any record with a `day` field as a dated log. This destroys scheduled/future data (`get_chain_audit`, `get_elevator_slots`, `get_lease_status`) and contradicts `lat.md/providers.md#Fidelity and perturbation`, which describes only current-day notices/postings/events/transcript being stripped.
- The delayed read-tool metadata notes say only "Read data was projected through the run observability level" and do not warn that scheduled records may be missing.

## Fixes

1. Restrict the delayed date predicate to record-log containers (`notices`, `postings`, `events`, `transcript`) or to records explicitly tagged as `recordedDay`/`createdDay`; leave `day` when it means a schedule/due date.
2. Add regression tests asserting `get_chain_audit`, `get_elevator_slots` and `get_lease_status.upcomingRent` are preserved at `delayed`.
3. Add a delayed note when scheduled records are filtered, so the agent knows the read is partial.
