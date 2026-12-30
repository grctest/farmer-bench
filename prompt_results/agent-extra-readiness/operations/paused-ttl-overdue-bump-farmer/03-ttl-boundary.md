# 3. TTL boundary — does a paused order cancel at `AUTO_CANCEL_PAUSED_DAYS` and not before?

**Verdict: works at the boundary, with one contract-drift finding.** A pause of
20 days stays paused; a pause of exactly 21 days is cancelled on the Night pass
with a `STALE_PAUSED_ORDER` notice, and the manual read/mutate paths cancel on
the same boundary. The Night pass reimplements the comparator instead of using
`isPastAutoCancelThreshold` (F5).

## What the design says

`lat.md/scheduler.md#Carry-over and resume` (line 71): "`AUTO_CANCEL_PAUSED_DAYS`
is 21; `isPastAutoCancelThreshold` is the single comparator shared by the night
stale-cancel path and `autoResumeDecision`, so a pause of exactly 21 days always
cancels and the read/mutate paths cannot disagree by a day."

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS = 21`
  (line 110) and `#isPastAutoCancelThreshold` (lines 119–121) returns
  `daysPaused >= AUTO_CANCEL_PAUSED_DAYS`.
- `autoResumeDecision` (lines 658–685) calls the comparator and returns a
  `cancel` decision (`WEATHER_WINDOW_CLOSED`) with `sunkCostCents: 0`.
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (lines
  ~2370–2390) checks `isPaused && pausedDay !== null &&
  pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline, then calls
  `cancelWorkOrder(carried, 'stale_paused_order')` and pushes a
  `STALE_PAUSED_ORDER` notice. The loop afterwards restores an abandoned
  transplant batch through `restoreTransplantBatchAfterAbandonedPlanting`.
- `resume_work_order` and `activate_work_order` in
  `src/farmbench/tools/registry/scheduler.ts` call `autoResumeDecision` first
  and route a `cancel` through `applyResumeCancel`, so manual attempts do not
  bypass the cap.

## Probe evidence — `runtime-probed (seeded tick)`

`probes/probe-paused-ttl-and-bump.seed1.out` (`WO-PAUSED`, paused day 10):

```json
"pausedTtl": {
  "age19": { "status": "paused_operator", "staleNotice": 0 },
  "age20": { "status": "paused_operator", "staleNotice": 0 },
  "age21": {
    "status": "cancelled",
    "pausedReason": "stale_paused_order",
    "staleNotices": ["WO-PAUSED auto-cancelled after 21 paused days"]
  }
}
```

`autoResumeDecisionReadPath` in the same probe agrees: age 20 → `hold`
(`WORK_ORDER_PAUSED` for an operator pause), age 21 → `cancel`
(`"paused 21 days, past the 21-day cap"`). Age and cancellation are computed on
absolute run days, so the year boundary does not reset the TTL.

## Probe evidence — `runtime-probed (dispatcher)`

`probes/probe-dispatcher-resume-loop.seed1.out`: after pausing on day 1 and
advancing the session clock to day 21 (age 20), `get_work_order_resume`
reports `allowed: true, action: resume` (manual path permits operator resume).
At day 22 (age 21) the read reports `allowed: false, action: cancel,
decisionCode: WEATHER_WINDOW_CLOSED`, and `resume_work_order` returns
`code: "WEATHER_WINDOW_CLOSED"` with the order `status: "cancelled"`. No ledger
row is posted (`ledgerPostingsBefore: 2`, `ledgerPostingsAfter: 2`).

## Gaps found here

1. **Night path does not use the documented single comparator** (F5):
   `scheduler/index.ts` uses `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline,
   so the doc's "single comparator shared" claim is false. Behaviour currently
   agrees because both compare the same constant, but a change to the threshold
   helper would silently diverge the read and mutate paths.
2. **No settlement cost on cancel** (F7): `sunkCostCents` is always `0`, and both
   the Night stale-cancel and the read-path cancel leave the ledger untouched.
   The published `VALIDITY` exploit description "auto-cancelled with sunk cost"
   is not what the engine settles.
3. **Stale-cancel notice has no enabling tool**; the order is already terminal
   when the notice is read, so this is informational only.

