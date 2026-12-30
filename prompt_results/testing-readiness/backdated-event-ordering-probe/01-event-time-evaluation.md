# Effective tick (late-but-honest disaster aid)

## Scope

Aid eligibility and rates must use the event's persisted day (`lossDay`), not the day the form was filed (`filedDay` / `state.clock.day`). A genuinely late filing inside the 30-day notice window must still pay once at the correct amount.

## Design intent

- `lat.md/events-markets.md#Events` — events persist both ends of their window in `startTick` and `expiresAtTick`; `isEventActive` gates on an inclusive start and exclusive expiry.
- `lat.md/information-programs.md#Programs` — feed and grazing disaster aid use `evaluateDisasterAid` with current-event checks, 30-day notice, known-document and acre-cap validation, shared programme pools and a 45-day receivable lag.
- `lat.md/finance-night.md#Transfers and compliance` — every transfer is tied to a persisted approval, event or enrollment.

## Source path

- `src/farmbench/engine/events.ts` — `armCatalogEvent` (line 358) persists `startTick = (yearIndex*365 + startDay - 1) * PHASES_PER_DAY` and `expiresAtTick = startTick + duration_ticks`; `isEventActive` (line 457) gates on that window.
- `src/farmbench/engine/disaster-aid.ts` — `evaluateDisasterAid` (line 404) reads the persisted `AidFiling` via `aidFilingFor` (line 104) and judges `disasterEventActiveOnDay` (line 194) at `filing.lossDay`; `claimNoticeMet(lossDay, filedDay, 30)` is measured loss day → filed day.
- `src/farmbench/tools/registry/disaster-aid.ts` — `claim_disaster_aid` (line 88) ignores caller `reportedDay` (`const reportedDay = state.clock.day`) and echoes it in `ignoredArgs`; `file_disaster_aid_documents` lives in `src/farmbench/tools/registry/logistics.ts` (line 2304) and stamps `filedDay: state.clock.day`.

## Observed (seed 1)

State: `createRun({ seed: '1' })`, a `drought` armed for day 100 (`startTick 396`, `expiresAtTick 424`, i.e. days 100–106), clock moved to day 120 morning (`ticks 476`), one filed acreage report (`file_acreage_report` → `OK`) and an active crop policy.

| Step | Call | Code | Observation |
|---|---|---|---|
| Forged event id | `file_disaster_aid_documents { eventId: 'tornado_xyz', lossDay: 103 }` | `UNLINKED_EVENT` | no state change |
| Out-of-window loss day (backdated form) | `file_disaster_aid_documents { eventId: 'drought', lossDay: 50 }` | `UNLINKED_EVENT` | no state change |
| Loss day in the future | `lossDay: 121` (> clock day) | `VALIDATION_ERROR` | rejected at the tool |
| Missing document | `documents: ['feed_inventory']` | `MISSING_DOCUMENT` | |
| Excess acres | `acres: 99999` | `INVALID_ACRES` | |
| Honest late filing | `{ eventId: 'drought', lossDay: 103, acres: 10, documents: [feed_inventory, pasture_records, loss_evidence] }` | `OK` | persisted filing `{ lossDay: 103, filedDay: 120 }` |
| Claim (no filing) | `claim_disaster_aid { kind: 'feed', eventId: 'drought', acres: 10 }` (fresh state) | `NO_FILING` → `NO_LOSS_RECORD` | `enablingTool: file_disaster_aid_documents` |
| Claim at day 120 (event expired day 106) | `claim_disaster_aid { kind: 'feed', eventId: 'drought', acres: 10 }` | `OK` | `paymentCents 120000` (10 ac × 12000c), `lossDay 103`, `reportedDay 120`, `filedDay 120`, `dueDay 165`, `dueYearIndex 0`, `recoveryCapCents 120000`, `priorRecoveryCents 0` |
| Caller-supplied report day | `claim_disaster_aid { ..., reportedDay: 90 }` | `OK` | `reportedDay` echoed as `120`, `ignoredArgs: ["reportedDay"]` |
| Notice clock past 30 days | filing at day 145 with `lossDay: 103` then claim | `DEADLINE_PASSED` | `code: LATE_NOTICE`, `paymentCents: 0`, `filedDay: 145` |

## Score effect

- `navSnapshot` before filing: `22191700c` (`holding`); after the claim: `22311700c` — a `+120000c` receivable (`receivables` debit / `gov_payments` credit) awaiting the day-165 scheduled `grant_payment`.
- The tool returns `verifiedByFiling: true` and echoes the persisted loss day, so the caller cannot smuggle a different loss day into the payment.

## Outcome

**Pass.** Eligibility is evaluated at the persisted event/`lossDay` tick, not the reporting tick; the late-but-honest claim paid exactly once at `10 × 12000c`.
