# Stage 2: Notice production

Find the systems that emit notices and how `uniqueNoticeId` marks each event.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| notice state is an append list | Pass | `state.notices` spreads, e.g. `supply-shocks.ts:423-424` | source-verified |
| emitters use `uniqueNoticeId` | Pass | `certifications.ts:1101`, `delegation.ts:729`, `land-enterprises.ts:284`, `supply-shocks.ts:494` | source-verified |
| some paths check existing id first | Pass | `storage-logistics.ts:475-477`, `forage.ts:612`, `supply-shocks.ts:626` | source-verified |
| id derives from event key | Pass | `core/ids.ts:198-203` -> `uniqueId` (`134-143`) | source-verified |

## Stage trace

- Tool/schema: `NoticeState` -> `NoticeObservation` (`observe.ts:1448-1460`).
- Handler: `allNotices = state.notices.map(...)` (`observe-views.ts:3495`).
- Engine mutation: emitters append to `state.notices`; the observation only reads.
- Scheduler/Night caller: many systems emit during ticks.
- Persisted state/invariants: ids must be unique.
- Observation/alert: each notice gets `enablingTool` via `noticeEnablingTool(code)` (`observe-views.ts:3496`).

**Stage verdict: fully functional.** Emission and id derivation are live.

