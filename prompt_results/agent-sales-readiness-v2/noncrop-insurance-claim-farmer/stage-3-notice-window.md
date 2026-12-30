# Stage 3 — Notice window

## Question

Does `claimNoticeMet` enforce 30 days, with a caller attestation unable to waive
the deadline?

## Evidence

- `source-verified` — `CLAIM_NOTICE_DAYS = 30`
  (`src/farmbench/engine/non-crop-insurance.ts:98`).
- `source-verified` — `claimNoticeMet` (line 101) returns
  `reportedDay - lossDay <= noticeDays`, throws when `reportedDay < lossDay`, and
  returns `false` when `alreadySettled` is true.
- `source-verified` — `nonCropObservedLoss`
  (`src/farmbench/tools/registry/insurance.ts:139`) derives the loss day from
  persisted state only: an incident's `openedYearIndex`/`openedDay` or an event's
  `startTick` via `clockAtTick`. It converts both to absolute days
  (`yearIndex × 365 + day`) before calling `claimNoticeMet`.
- `source-verified` — `claim_non_crop_loss` (line 1696) validates caller
  `reportedDay`: it must be in 1..365, not before the current day, and not in the
  future — so in practice it must equal `state.clock.day`. The handler then sets
  `reportedDay = currentDay` regardless. Caller `lossDay` is echoed only and
  added to `ignoredArgs`.
- `source-verified` — `get_non_crop_insurance` (line 1331) has the same
  state-derived notice rule for its quote.
- `source-verified` — the `claim_non_crop_loss` denial and quote both publish
  `noticeMet`, `lossDay`, `lossYearIndex` and `lossDaySource`.

## What works

- The 30-day window is measured from the persisted peril day, not from a caller
  assertion. A late claim returns `CLAIM_DENIED` (or a `payoutCents: 0` quote)
  with `noticeMet: false`.
- A backdated `lossDay` cannot reopen the window: the caller's value is echoed as
  `callerLossDay` and ignored for the check.
- A `reportedDay` must be today; future or past attestations are rejected with
  `VALIDATION_ERROR`.
- `claimNoticeMet` throws on a pre-loss report, and the caller guards that with a
  short-circuit check, so malformed evidence cannot silently pass.

## What is broken or missing

1. **The notice window and current deadline are not exposed as a status field.**
   An agent cannot read "your incident from day 12 must be claimed by day 42"
   from `get_insurance_status`. The only place `noticeDays` appears is a denied
   claim.
2. **`claimNoticeMet`'s `alreadySettled` parameter is unused on the non-crop path.**
   The handler checks `nonCropSettledClaimKey` and returns `ALREADY_FILED` before
   calling `claimPayoutCents`, so the guard is duplicated rather than shared. No
   live bug, but the helper's fourth argument is dead code from the tool layer.
3. **A `reportedDay` that is not today is a hard validation error rather than a
   clamped "today" answer.** This is safe for a single-clock session, but an
   agent that retries with a stale/predicted day gets `VALIDATION_ERROR` instead
   of a result with `ignoredArgs`; see `verification.md` probe notes.

## Fixes

- Add `noticeDays: CLAIM_NOTICE_DAYS` and, when a loss is open,
  `claimDeadlineDay` to `get_insurance_status[].nonCropPolicies` and to
  `get_non_crop_insurance`.
- Either pass `isNonCropClaimSettled(...)` as `alreadySettled` to `claimNoticeMet`
  or delete the unused parameter so the settle guard has one authority.

