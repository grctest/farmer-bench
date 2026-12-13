# Path 1: event-time eligibility

Objective 1 - aid eligibility and rates use the event's persisted day, not the
day the form was filed.

## Intended behaviour

`lat.md/events-markets.md#Events`: events carry a start tick and an expiry tick
and are evaluated against the simulation clock. `lat.md/information-programs.md`
(Programs): feed and grazing disaster aid use `evaluateDisasterAid` "with
current-event checks, 30-day notice, known-document and acre-cap validation,
shared programme pools and a 45-day receivable lag".

## Source evidence

- Filing tool `file_disaster_aid_documents`
  (`src/farmbench/tools/registry/logistics.ts:2151-2234`): validates
  `eventId` non-empty, integer `lossDay` in 1..365 and `lossDay <= clock.day`
  (2175-2189), acres finite/positive and within farm acreage (2190-2196),
  known document ids, event coverage of the loss day
  (`disasterEventActiveOnDay`, 2195-2206), and required documents
  (2208-2217). It records `filedDay: state.clock.day` (2218-2233) - the caller
  cannot supply a filed day.
- `src/farmbench/engine/disaster-aid.ts#recordAidFiling:90-114` persists the
  filing (bounded to 24 entries).
- `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay:127-150` maps a loss
  day back to ticks and compares the event's `startTick`/`expiresAtTick`.
- `evaluateDisasterAid` (`disaster-aid.ts:363-531`) takes `lossDay` and
  `filedDay` from the persisted filing when present (376-378), and the claim
  tool passes `filing.lossDay` (registry 140) and `reportedDay = state.clock.day`
  (registry 114), echoing any caller `reportedDay`/`lossDay` as ignored
  (registry 149-155).
- A loss day later than the clock throws when a filing exists
  (`disaster-aid.ts:382-384`), and the tool converts that to
  `VALIDATION_ERROR` (registry 183-189).

## Assessment

**Pass for the main path.** A backdated form cannot move the effective date:
the filing owns loss day and filed day, the claim ignores caller days, a future
loss day is rejected, and a loss day outside the event window is
`UNLINKED_EVENT`.

Two event-time edges are reported:

- The filing is keyed by the catalog `eventId`, not the unique event row id, so
  a second occurrence of the same event type in one year is invisible to
  `aidFilingFor`/`eventCoversLossDay` (both use `find` on the first match) -
  **LOW-2**.
- `eventCoversLossDay` treats the expiry tick as inclusive
  (`expiresAtTick >= dayStart`, 148) while the rest of the engine treats it as
  exclusive (`clock.ticks < event.expiresAtTick`, `events.ts:468`, `1210-1211`,
  `1443-1444`) - **LOW-3**.

Runtime not re-probed.
