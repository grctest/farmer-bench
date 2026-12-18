# Stage 3 - Notice window: 30 days, from which day, and can a caller waive it

Lens question: *does `claimNoticeMet` enforce 30 days, with a caller attestation unable to waive the deadline?*

## What the docs say

- `lat.md/information-programs.md#Insurance`: "Claim timing is also reported as `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, and `INSURANCE_CLAIM_BLOCKED` result codes."
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: `CLAIM_NOTICE_DAYS` is 30 days.

## The live code path

- `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` = `30` (98), `#claimNoticeMet(lossDay, reportedDay, noticeDays = 30, alreadySettled = false)` (101-115).
- Evidence day: `src/farmbench/tools/registry/insurance.ts#nonCropObservedLoss` (129-168) derives the loss day from the incident's `openedYearIndex/openedDay` or the event's `startTick` through `clockAtTick`, then compares absolute days (`yearIndex * 365 + day`) with `claimNoticeMet`.
- Both `get_non_crop_insurance` (1148) and `claim_non_crop_loss` (1531) call that helper; the claim tool sets `reportedDay = currentDay` (1509) and echoes `lossDay`/`reportedDay` in `ignoredArgs` (1469-1472).

## What works

- **The deadline is enforced from recorded evidence, not the caller.** A caller `lossDay` is echoed only; the tool uses the incident/event day.
- **A caller cannot waive it.** `claimNoticeMet` is called with the module constant; neither tool accepts `noticeDays`. `alreadySettled` is not caller-reachable either.
- **Inclusive boundary:** fixed-input probe `claimNoticeMet(1, 31)` = `true`, `claimNoticeMet(1, 32)` = `false` (reported - loss <= 30).
- **The claim refuses late notice:** `claimPayoutCents` returns 0 when `noticeMet` is false (`non-crop-insurance.ts` 137), and the tool returns `CLAIM_DENIED` with `noticeDays: 30` and `reason: 'notice window missed or deductible exceeds the loss'` (`insurance.ts` 1587-1607). No settlement marker is written, so a late claim is not "settled" as paid.
- **Backdating is impossible**: the caller loss day is only echoed (`ignoredArgs`), and the observed loss day comes from the persisted incident/event record (`nonCropObservedLoss` 137-158).

## What is broken or missing

**M - the 30-day window is never surfaced as a deadline or alert.**
`src/farmbench/engine/observe-alerts.ts#namedDeadlines` publishes non-crop renewal deadlines only (833-856). Nothing publishes "claim by day X" after an incident or active event, and `profit-opportunities.ts` has a crop-loss lever (`risk_loss_claim` -> `report_crop_loss`) but no non-crop claim lever. The agent learns about the window only by calling the claim tool (and then only when it is already late). The notice itself (`NON_CROP_CLAIM_PAID`) has no enabling-tool entry.

**M - the renewal deadline names the wrong tool and disappears when lapsed.**
`observe-alerts.ts` 851-858 pushes `insurance:<id>:non_crop_renewal` with `enablingTool: 'enroll_non_crop_policy'`; the tool that actually re-enrols is `renew_non_crop_policy` (`insurance.ts` 1401-1437). Worse, the loop `continue`s when `policyActive` is false (837-850), so a lapsed policy - the only case where renewal matters - gets no deadline at all. The same wrong-tool hint appears in the observation only while the policy is active.

**M - the notice clock runs from the event start, not from loss discovery.**
`nonCropObservedLoss` uses `event.startTick` (154-155). For a long event, an agent that claims near the end of the event may already be outside 30 days even though the damage was ongoing. The event active window can outlast 30 days (`EventState.expiresAtTick`), so the window and the event lifetime are not aligned.

**L - a multi-day event crossing the year boundary is unclaimable in the new year.**
`deriveNonCropLossCents` requires `candidate.yearIndex === state.clock.yearIndex` (`non-crop-insurance.ts` 666-670) even while the event is still active. A claim filed on day 1-5 of the next year against a still-active December event returns `NO_LOSS_RECORD`.

**L - `claimNoticeMet` conflates "already settled" with "notice missed".**
It returns `false` when `alreadySettled` is true (107), so callers cannot distinguish a late notice from a replay. No live caller passes `alreadySettled: true`, but the conflation is baked into the exported contract.

**L - an ignored argument can still reject the call.**
`claim_non_crop_loss` validates caller `reportedDay` (1473-1508) before discarding it in favour of `currentDay` (1509). A caller that sends an out-of-range `reportedDay` gets `VALIDATION_ERROR` even though the value is echoed as ignored.

## Fixes

- Emit an `insurance_claim_notice` deadline (with `enablingTool: 'claim_non_crop_loss'` and `dueDay = lossDay + 30`) from `namedDeadlines` whenever an incident or active event has no settled claim, and add an observation alert at day 25.
- Fix the renewal hint to `renew_non_crop_policy` and emit it when the policy is **lapsed** (not only when active).
- Measure the notice from `max(event start, first observed damage day)`, or cap event-backed claims at the event's recorded loss day rather than its start.
- Drop the `yearIndex` filter when the event is still active in the current tick (compare absolute ticks instead).
- Return a distinct `SETTLED` reason instead of overloading `claimNoticeMet`.
- Do not validate ignored arguments; echo them only.
