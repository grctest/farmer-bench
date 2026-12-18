# Event-time evaluation

## What the design promises

- `lat.md/events-markets.md#Events`: event records persist both ends of their window
  in `startTick` and `expiresAtTick`; `isEventActive` uses an inclusive start and
  exclusive expiry.
- `lat.md/information-programs.md#Programs`: disaster aid is event-linked with a
  30-day notice, known-document and acre-cap validation, and a 45-day receivable lag.
- `lat.md/finance-night.md#Insurance and payroll`: indemnities settle at year end from
  persisted policy and measured shortfall.

## What the code does (source-verified)

- `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay` (143-166) finds an event by
  `eventId` **and `yearIndex`**, rebuilds the loss day's start tick from the clock
  (`state.clock.ticks - (state.clock.day - day) * PHASES_PER_DAY`) and overlaps
  `[dayStart, dayStart + 3]` with `[event.startTick, event.expiresAtTick]`. The event
  record, not the reporting day, is the authority.
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (379-548) resolves
  `lossDay = filing?.lossDay ?? input.lossDay` and `filedDay = filing?.filedDay ??
  input.reportedDay` (392-394), then measures the notice window
  `claimNoticeMet(lossDay, filedDay, 30)` (410). `claimNoticeMet`
  (`src/farmbench/engine/non-crop-insurance.ts`, 101-121) is pure day-of-year
  arithmetic: `reportedDay - lossDay <= noticeDays`.
- The claim tool `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid`
  (91-332) sets `reportedDay = state.clock.day` and ignores a caller value (147-153);
  it passes the filing's loss day and acres into the evaluator (138-143, 166-180).
- The filing tool `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  (2170-2260) validates `lossDay` as a 1..365 integer not later than `clock.day`,
  re-checks `disasterEventActiveOnDay`, requires the full document set and bounds acres
  by farm acreage before calling `recordAidFiling` with `filedDay: state.clock.day`.

## Runtime probe

Minimal state fixture on the current source (see verification.md):

- filing loss 80 / filed 95, claim on day 100 with `lossDay: 80` -> `OK`,
  `paymentCents` 720,000, `filedDay` 95, `dueDay` 145.
- forged event id `hail` at the filing tool -> `UNLINKED_EVENT` with
  `enablingTool: get_disaster_aid_status`.
- future loss day 101 on day 100 -> `VALIDATION_ERROR`.

## Limits (see findings)

- **Cross-year late filing is not representable.** Filings are looked up by the
  *current* `yearIndex` (`aidFilingFor`, 79-88), the event check is current-year
  (174), the notice clock is day-of-year only, and the filing tool refuses
  `lossDay > clock.day`. A day-355 loss filed on day 15 of the next year - 20 days
  later, inside the 30-day window - is refused. Runtime-probed:
  `disasterEventActiveOnDay(state, 'drought', 355)` is `false` on year 1, and
  `aidFilingFor(state, 'drought', 0)` is `null`.
- **Loss day is caller-asserted inside the event window.** The filing tool accepts any
  day inside the event window that is not in the future; it does not bind the loss to
  event onset or to evidence. A later loss day shortens the notice gap (F5).

## Verdict

PASS for the event-time anchor; the crop-year boundary is F3, the loss-day assertion
F6.
