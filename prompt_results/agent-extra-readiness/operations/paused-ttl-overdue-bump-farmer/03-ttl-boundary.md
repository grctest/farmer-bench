# Stage 3 — TTL boundary

## Question

At `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41) and `carry-over.ts:19` define `AUTO_CANCEL_PAUSED_DAYS = 21` as a hard cap: "a order paused longer than this is auto-cancelled." `carry-over.ts#autoResumeDecision:326-350` documents the 21-day cap as the first decision in the re-validation state machine (cancel with `WEATHER_WINDOW_CLOSED` and a sunk-cost booking).

## What works

- The live night pass does enforce a 21-day TTL for operator pauses. Probe `probe-ops13.ts` `ttlBoundaryOperator`, seeding `paused_operator` ages around the cap into a fresh seed-1 opening and advancing one night:

  | pause age at night | 19 | 20 | 21 | 22 | 23 |
  |---|---|---|---|---|---|
  | status | paused | paused | **cancelled** | **cancelled** | **cancelled** |
  | reason | operator gap | operator gap | `stale_paused_order` | `stale_paused_order` | `stale_paused_order` |

  So it cancels at the bound, not before, with the live caller chain `runTick` (`engine/tick.ts:92`) → `createSchedulerSystem.run` (`index.ts:981`) → night carry-over block (`:1014`) → `index.ts:1029-1036` (`day - pausedDay >= AUTO_CANCEL_PAUSED_DAYS` → `cancelWorkOrder`).
- The 365-day probe confirmed the bound in settled state: a pause created at day 1 cancelled `stale_paused_order` at day 23 (tick 86), i.e. at the night of day 22 with age 21.

## What is broken or missing for an AI agent

- **The bound is only applied to `paused_operator`.** `index.ts:1030` gates the cancel on `carried.status === 'paused_operator'`, while `carry-over.ts#isPaused:145-152` covers weather and zone-blocked pauses too. Probe `probe-ops13b.ts` `weatherTTL`: a `paused_weather` order aged **25 days** (past the 21-day "hard cap") was read as `action:'cancel', reason:'paused 25 days, past the 21-day cap'` by `get_work_order_resume`, yet after one night its state became **`complete`** — it resumed and executed instead of cancelling. The "hard cap" is advisory for the other two pause kinds.
- **Two disagreeing definitions of the boundary.** The live path uses `>= 21` (`index.ts:1032`), cancelling at age 21. The documented `autoResumeDecision` uses `> 21` (`carry-over.ts:343`), cancelling at age 22. Probe `probe-ops13.ts` `autoResumeDecision`: age 20 → `resume`, age 21 → `resume`, age 22 → `cancel`. At the exact boundary the prompt asks about, the read tool would tell the agent "resume" while the night path cancels.
- **The owner-injury exception extends the cap.** `index.ts:1033` suppresses cancellation while `ownerPaused && ownerUnavailable`, and `:1037-1045` repeatedly resets `pausedDay` to the current day each night. That is a deliberate extension but is not visible to the agent through any tool.

## Fix

1. Apply the TTL uniformly to all `isPaused` orders in the night block (remove the `paused_operator`-only gate at `index.ts:1030`) and make `resumeWeatherPausedOrders` honour `pausedDay`; add a seed-1 regression that a 25-day weather pause cancels rather than completing.
2. Pick one boundary. Either change `index.ts:1032` to `>` (matching `autoResumeDecision` and the "longer than this" doc) or change `carry-over.ts:343` to `>=` and update the doc; then route the night cancel through `autoResumeDecision` so a single policy owns the decision.
3. Publish the pause age and `daysUntilTtl` in `get_action_capacity.pausedOrders` (stage 1 fix) so the agent can act before the bound.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts:1029-1036`, `:1037-1045`; `src/farmbench/engine/scheduler/carry-over.ts#carry-over.ts:19`, `#autoResumeDecision:330-350`; `src/farmbench/tools/registry/scheduler.ts:898-902`; `lat.md/scheduler.md#Carry-over and resume:41`; `--seed 1` probes `probe-ops13.ts` (`ttlBoundaryOperator`, `autoResumeDecision`, season) and `probe-ops13b.ts` (`weatherTTL`).
