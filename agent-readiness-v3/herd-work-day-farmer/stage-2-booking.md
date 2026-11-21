# Stage 2 — Booking

## Intended behavior

`lat.md/livestock-systems.md#Herd-work days` says `scheduleHerdWorkDay` books a priced
muster, with three published session kinds (hoof trim, weigh, FEC-directed drench). The
profile costs and hours are published in `HERD_WORK_KINDS`
(`src/farmbench/engine/herd-work.ts:18-22`), and booking is a real charge against the
labor/cash ledger (`lat.md/finance.md#Ledger`). `lat.md/scheduler.md#Capacity` frames
capacity as crew/daylight-limited; a muster day should consume real hours.

## What works now

- Booking is exposed and settles cash. `scheduleHerdWorkDay` validates the kind, herd,
  record cap (`MAX_HERD_SESSIONS = 24`), funds and day range 1..365, then posts a balanced
  labor debit / cash credit and re-derives `finance.cashCents` from the ledger
  (`src/farmbench/engine/herd-work.ts:90-158`; tool case at
  `src/farmbench/tools/registry/herd-work.ts:45-66`).
- Probe: five bookings on day 1 for day 3 (two weigh at 1,500c, two drench at 2,000c,
  one hoof_trim at 3,000c) all returned `OK` and spent exactly 10,000 cents. A `day: 999`
  booking was rejected, and `kind: 'trim'` was rejected because the published id is
  `hoof_trim`.
- Session ids are deterministic (`HERDWORK-<year>-<herd>-<kind>-<index>`,
  `src/farmbench/engine/herd-work.ts:117-125`) and the seam is created on first booking,
  which is what makes the cold chain live (see stage 5).

## What is broken or missing now

- **HW-3 (Medium).** No timing or per-day capacity enforcement.
  `scheduleHerdWorkDay` only bounds the day to 1..365 and never compares it with the
  current clock, so a session for day 365 can be booked on day 1. Completion is also
  ungated: `runWeighSession`, `runHoofTrimSession` and `runDrenchDecision` check only
  existence, kind and `complete` (`src/farmbench/engine/herd-work.ts:161-172`,
  `:205-215`, `:229-244`). Probe: day-3 sessions were completed on day 1. Five sessions
  for the same day were accepted although each profile declares 2-4 hours
  (`HERD_WORK_KINDS`, `:18-22`); hours and crew are never consumed. The only binding
  limits are cash and the 24-session lifetime cap.
- **HW-15 (Low).** The tool description says "complete a trim" and the persona prompt
  says "hoof-trim", but the accepted schedule kind is exactly `hoof_trim`
  (`src/farmbench/engine/herd-work.ts:18-22`, tool text at
  `src/farmbench/tools/registry/herd-work.ts:33-34`). `kind: 'trim'` returns
  `VALIDATION_ERROR`, an avoidable discoverability trap for a text-only caller.

## Exact fixes

1. In `src/farmbench/engine/herd-work.ts:161-202`, `:205-226` and `:229-301`, require
   `clock.yearIndex * 365 + clock.day >= session.scheduledYearIndex * 365 +
   session.scheduledDay` before completion, returning e.g. `SESSION_NOT_DUE`; reject
   bookings whose `scheduledDay` is already past at `:110-116`.
2. Add a per-day hour budget to `scheduleHerdWorkDay` using the `hours` field already in
   `HERD_WORK_KINDS` (`:18-22`), checked against crew/daylight capacity from
   `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`; reject or queue when the
   day is full instead of accepting unlimited same-day sessions.
3. Accept `trim` as an alias of `hoof_trim` at
   `src/farmbench/tools/registry/herd-work.ts:48`, or correct the description at `:33-34`
   to name `hoof_trim` explicitly.
