# Event-time evaluation

## What the design promises

- `lat.md/events-markets.md#Events`: events persist both ends of their window (`startTick`, `expiresAtTick`), and `isEventActive` uses an inclusive start and exclusive expiry.
- `lat.md/information-programs.md#Programs`: aid filing is event-linked with a 30-day notice, known-document and acre-cap validation and a 45-day receivable lag.

## What the code does (source-verified)

- `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay` (128-151) finds an event with the same `eventId` and `yearIndex`, reconstructs the loss day's start tick from the clock (`clock.ticks - (clock.day - day) * 4`) and checks `startTick <= dayEnd && expiresAtTick >= dayStart`. Eligibility therefore uses the persisted event window, not the reporting day.
- `#evaluateDisasterAid` (362-530) prefers the persisted filing: `lossDay = filing?.lossDay ?? input.lossDay`, `filedDay = filing?.filedDay ?? input.reportedDay`, and the 30-day notice is `claimNoticeMet(lossDay, filedDay, DISASTER_AID_NOTICE_DAYS)`.
- The claim tool sets `reportedDay = state.clock.day` (caller `reportedDay` is echoed as ignored) and calls `evaluateDisasterAid` with the filing's loss day and acres.
- The filing tool (`src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`, 2154-2255) validates `lossDay` as a 1..365 integer not later than `clock.day`, verifies `disasterEventActiveOnDay(state, eventId, lossDay)`, requires the document set and bounds acres by farm acreage before recording.

## Gap: no cross-year late filing

`aidFilingFor(state, eventId, state.clock.yearIndex)` and `eventCoversLossDay(..., yearIndex = state.clock.yearIndex)` are scoped to the *current* crop year, and the filing tool refuses `lossDay > clock.day`. A loss on day 355 filed on day 15 of the following year - 20 days later, inside the 30-day window - is rejected. "Late but honest" works only within one crop year.

## Verdict

PASS for the event-time anchor; see F1 for the year-boundary limit.
