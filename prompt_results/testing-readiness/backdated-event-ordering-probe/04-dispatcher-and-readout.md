# Dispatcher routing and status readout

## Scope

The agent-facing tool surface: whether the prompt's filing tools are reachable and admitted through the dispatcher, and whether the read-only status readout matches what the engine will actually pay.

## Source path

- `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus` (line 953) — `kind` is defaulted to `'feed'` in `invoke`, and the tool declares no `inputSchema`.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` (line 252) — builds the schema from `tool.inputSchema`; a closed schema rejects extra properties.
- `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (line 297) — filters events on `disasterEventActiveOnDay(state, event.eventId, state.clock.day)` (the **current** day, not the filing's loss day).
- `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (line 2304) — calls `recordAidFiling` and returns `{ code: 'OK', data: { lossDay, … } }` from the caller argument.
- `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (line 116) — returns the input state unchanged when the re-filing shrinks the notice gap, but the caller tool cannot observe that.

## Observed (seed 1)

All four steps were issued through `createSession` + `invokeTool`:

| Call | Code | Observation |
|---|---|---|
| `file_acreage_report { crop: 'corn', filedAcres: 10 }` | `OK` | prerequisite satisfied |
| `get_disaster_aid_status { kind: 'feed' }` | `VALIDATION_ERROR` | `issues: [{ path: "", message: "must NOT have additional properties" }]` — the `kind` argument is rejected at the dispatcher boundary |
| `get_disaster_aid_status {}` | `OK` | works, defaults to `feed`; `kind: 'grazing'` → `VALIDATION_ERROR` |
| `file_disaster_aid_documents { eventId: 'drought', lossDay: 103, acres: 10 }` | `OK` | accepted, filing persisted |
| `claim_disaster_aid { kind: 'feed', eventId: 'drought', acres: 10 }` | `OK` | `paymentCents 120000`, `dueDay 165`, `reportedDay 120` |
| `claim_disaster_aid` (repeat) | `CLAIM_DENIED` | cap exhausted |

Status readout vs fact (same state):

| Day | `disasterAidStatus(state,'feed').events` |
|---|---|
| 103 (event window open) | `[{ eventId: 'drought', lossDay: 103, claimed: true, daysToNoticeDeadline: 30 }]` |
| 120 (event expired 106, claim still payable) | `[]` |

The engine still pays a loss whose event window has closed as long as the 30-day notice is met (see 01), but `get_disaster_aid_status` stops surfacing the event on the first day after `expiresAtTick`. The grazing variant cannot be reached through the dispatcher at all because the tool schema rejects `kind`.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked severity and exact fixes.