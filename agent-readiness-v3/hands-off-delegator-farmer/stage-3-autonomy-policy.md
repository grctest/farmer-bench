# Stage 3 — Autonomy policy: the review dial

**Agent goal:** tell the foreman how much unreviewed critical work may self-verify, with a review floor high enough to catch drift but low enough that routine work completes without daily oversight.

**Intent:** `lat.md/machinery-labor.md#Worker performance and coaching` specifies that `setAutonomyPolicy` gives an employed foreman a 0..1 review threshold and an `autoVerify` flag that `advanceDelegationNight` consults before failing critical unreviewed work (`lat.md/machinery-labor.md:51-53`). `lat.md/scheduler.md#Supervisor hierarchy` states the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed (`lat.md/scheduler.md:53-55`). The tool is described in `lat.md/tool-catalog.md#Machinery and labor`.

## What works now (verified)

- **Write path is real and validated.** `setAutonomyPolicy` (`src/farmbench/engine/worker-performance.ts#setAutonomyPolicy:178-216`) requires an employed worker with `role === 'foreman'` (returns `FOREMAN_NOT_AUTHORISED` otherwise), validates `reviewThreshold` as finite and in `[0,1]`, rounds it to two decimals and stores `reviewThreshold` + `autoVerify` on the worker seam via `upsertWorkerSeam`. `set_autonomy_policy` is exposed in the `labor` domain with a closed schema (`src/farmbench/tools/registry/labor-performance.ts:65-100`).
- **Seed-1 probe, calibrated:** `set_autonomy_policy(W-1, reviewThreshold=0.9, autoVerify=true)` → OK. A critical `ditch_mowing` chore assigned by that foreman finished the Night as `status: 'failed'` with no `reviewState` — the floor binds. (A non-foreman `W-2` got `FOREMAN_NOT_AUTHORISED`; an out-of-range `1.5` got `VALIDATION_ERROR`.)
- **Seed-1 probe, blind trust:** `set_autonomy_policy(W-1, reviewThreshold=0, autoVerify=true)` on a fresh run left the identical critical chore at `status: 'verified', reviewState: 'reviewed_ok'` after Night. The floor is therefore read, not merely stored — this closes v2 CF-3 and is the single most important mechanic for this strategy.
- **Mechanism:** `advanceDelegationNight` finds a manager seam with `autoVerify === true`, sets `reviewFloor = managerSeam?.reviewThreshold ?? 0`, and auto-verifies a critical unreviewed task only when `taskReviewScore(seeded, task) >= reviewFloor` and `managerId !== ORG_OWNER_ID` (`src/farmbench/engine/delegation.ts#advanceDelegationNight:230-275`, gate at `:254-264`). `taskReviewScore` is `min(delegationQuality(prior tasks), performanceScore(assigned hand))` for critical tasks (`src/farmbench/engine/worker-performance.ts#taskReviewScore:72-86`), so both the crew record and the hand's rolling quality constrain self-review.

## What is broken or missing now

**HD-2 (Medium) — the policy is write-only.** There is no `get_autonomy_policy` tool and `buildObservation` publishes neither `reviewThreshold` nor `autoVerify` on `readiness.crew` (`src/farmbench/engine/observe.ts#CrewReadinessObservation:236-252`). After setting the dial the agent cannot read it back from the round observation; it must remember what it sent or inspect raw state. For an absentee manager whose whole edge is this dial, that is a significant observability gap. Fix: add `autonomy: { reviewThreshold: number | null; autoVerify: boolean }` to `CrewReadinessObservation` from `state.workerSeams`, and/or a read-only `get_autonomy_policy` tool.

**HD-4 (Low) — wrong enabling tool on rejection.** When the target worker exists but is not a foreman, `set_autonomy_policy` returns `FOREMAN_NOT_AUTHORISED` with `enablingTool: 'hire_worker'` (`src/farmbench/tools/registry/labor-performance.ts:93-95`). The worker is already hired; the correct enabling action is `promote_worker`. Seed-1 probe confirmed. Fix: branch on whether the worker exists and is employed — `promote_worker` for an employed non-foreman, `hire_worker` only when unknown/unemployed.

**HD-1 (Medium, shared) — the dial's economic feedback is inverted.** A zero floor with `autoVerify` auto-verifies critical work and reports `delegationQualityPct = 100` with zero explicit reviews, while a high floor that fails a critical task reports `0`. The agent calibrating the dial therefore gets a signal that rewards blind trust. See stage 1 and `findings-and-fixes.md`.

## How to fix

1. Add autonomy read-back to observation and/or a `get_autonomy_policy` tool. [HD-2]
2. Correct the enabling tool to `promote_worker` for an employed non-foreman. [HD-4]
3. Redefine `delegationQuality` so auto-verified work cannot score as an explicit review. [HD-1]
4. Keep the `reviewThreshold >= taskReviewScore` gate; add a regression test asserting both the 0.9-fail and 0.0-auto-verify outcomes.
