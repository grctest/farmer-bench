# Stage 6 — Resume decision

Question: does `autoResumeDecision` follow bounded resume rules instead of a generic cancel?

## What works (source-verified)

`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (`:638-743`) is a live state
machine, not a published-only helper. Its decision order in code:

1. Throw if not paused (`:642-644`).
2. Cancel at the TTL cap for a pausable kind (`:654-664`, reason "past the 21-day cap").
3. Hold on a closed work window (`SMOKE_RESTRICTED`/`LIGHTNING_WINDOW`/`TRAFFICABILITY`,
   `:671-691`) with an enabling tool and `resumeAfterTick`.
4. Cancel when the agronomic window is closed (`:692-699`).
5. Hold on an open root-crop plow duty (`plowObligationResumeDecision`, `:700-707`).
6. Hold an operator pause unless `allowOperatorResume === true` (`:708-717`).
7. Hold when gates exist but observed conditions are missing (`:718-724`), or gates are unmet
   (`:725-734`).
8. Hold when no operator is free (`:735-741`).
9. Resume (`:742`).

Live callers (all source-verified):
- `scheduler/index.ts#applyResumeDecisionPlan` (`:2212-2269`) applies cancel/rebind/resume on
  the Night plan built by `autoResumePlan` (`:2466-2495`).
- `scheduler/index.ts#resumeWeatherPausedOrders` (`:1831`, `:1933`) uses it for weather/zone
  and machine-breakdown recovery, with `allowOperatorResume: true` on the latter.
- `tools/registry/scheduler.ts#activate_work_order` (`:403-441`), `#resume_work_order`
  (`:1388-1421`), `#get_work_order_resume` (`:1225`), `#get_night_resume_plan`
  (`:1490-1492`).

`applyResumeCancel` (`:750-796`) is the priced cancel path; `ResumeConditions` is a closed
set validated by `parseResumeConditions` (`:154-198`) and checked by `resumeConditionsMet`
(`:222-266`). `set_resume_conditions` now catches parser errors and returns
`VALIDATION_ERROR` (`registry/scheduler.ts#set_resume_conditions`, `:1284-1295`).

## What is broken (F2, F7)

- The Night stale-cancel path never calls `autoResumeDecision`; it cancels inline
  (`scheduler/index.ts:2354-2360`). The Night *resume* plan does use it, so the two Night
  halves use different authority for the same order.
- **Precedence mismatch:** `lat.md/scheduler.md:72` says "past-cap or closed window cancels,
  operator pauses hold, smoke/lightning/trafficability hold...". In code the work-window hold
  (step 3) precedes the closed-window cancel (step 4). An order whose window closed while a
  smoke/lightning/trafficability hold is active is therefore held, not cancelled, until the
  21-day TTL fires. Fix: move `:692-699` above `:671-691`, or correct the doc.
- `isPausableCancelKind` (`:350-357`) returns `true` for every one of its four enum values,
  so step 2's kind gate imposes no real constraint.

## Fix

- Route the Night stale-cancel through `autoResumeDecision` or at least
  `isPastAutoCancelThreshold`; align the doc's decision order with the code (or vice versa);
  remove/give semantics to `isPausableCancelKind`.

## Evidence

Static file/symbol with the full live-caller chain listed above. No runtime probe was run.
