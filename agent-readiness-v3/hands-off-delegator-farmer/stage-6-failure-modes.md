# Stage 6 — Failure modes: fail-closed and owner-unavailable cover

**Agent goal:** be confident that unreviewed critical work fails rather than silently passes, and that an unavailable owner can be covered by hired hands at a known, priced premium.

**Intent:** `lat.md/scheduler.md#Supervisor hierarchy` says the Night labour pass calls `advanceDelegationNight` so critical unreviewed work fails closed (`:53-55`), and `lat.md/machinery-labor.md#Worker performance and coaching` ties that to the `reviewThreshold`/`autoVerify` policy (`lat.md/machinery-labor.md:53`). `lat.md/community-welfare.md#Owner work capacity` says an injury records `blockedCapabilities`, `buildObservation` adds an owner view with capabilities and delegation alternatives, `assign_task`/`delegate_work_order`/`hire_worker` are offered as alternatives, and short-notice cover adds a published urgency premium (`lat.md/community-welfare.md:49-53`).

## What works now (verified)

- **Critical work fails closed.** Seed-1 probe with a `0.9` floor: `ditch_mowing` (a `critical: true` chore in `TASK_KIND_SPECS`, `src/farmbench/engine/task-assignments.ts:109-114`) assigned by foreman W-1 finished the Night as `status: 'failed'` with no `reviewState`. The gate is `failed = critical && reviewState === undefined && !autoVerified` in `advanceDelegationNight` (`src/farmbench/engine/delegation.ts:264-272`).
- **Blind trust auto-verifies.** With `reviewThreshold: 0, autoVerify: true` the same chore finished as `verified / reviewed_ok` (stage 3 probe). Both sides of the dial are functional; this is the core "trust with guardrails" mechanic.
- **Owner-unavailable cover is real and priced.** `isOwnerUnavailable` treats `ownerInjury.unavailable` or an `ill` lifecycle status as lost owner labor (`src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:417-424`). Seeded injury probe: `get_owner_status` returned `unavailable: true, condition: 'unavailable', recoveryDaysRemaining: 21, capacityMultiplier: 0, blockedCapabilities: ['heavy_machinery','night_work']`; `hire_worker` then charged `hiringCostCents: 10000` with `urgencyPremiumCents: 5000` versus the 5000¢ base (`src/farmbench/tools/registry/labor.ts:251-262`), and `buildObservation` published an `owner` view with `coverageHint` and `alternatives: ['get_owner_status','rest_until_fit','assign_task','delegate_work_order']` (`src/farmbench/engine/observe.ts:1218-1251`; `wellbeing-system.ts#ownerRecoveryGuidance:493-520`). A delegated `water_round` chore still succeeded under the injured owner.
- **Multi-day recovery is bounded.** `rest_until_fit` clamps sleep to the horizon and returns the same owner guidance with `wakeReason`/`reflectionsSkipped` (`src/farmbench/runner/dispatcher.ts:1263-1294`); `lat.md/simulation.md#Sleep and multi-day advance` documents the bounded cascade.

## What is broken or missing now

**HD-5 (Low, doc drift) — the documented capability-based dispatch block does not exist.** `lat.md/community-welfare.md:53` states that "the dispatcher blocks owner-only tools whose capability is listed in `blockedCapabilities` (`OWNER_CAPABILITY_TOOLS`) with `assign_task`, `delegate_work_order` and `hire_worker` offered as alternatives." No `OWNER_CAPABILITY_TOOLS` symbol exists anywhere in `src/` (grep-verified), and `invoke-guards.ts` only gates terminated runs (`src/farmbench/runner/invoke-guards.ts:21-29`). What *does* exist is the observation-level `owner.alternatives` list and the priced cover path, both verified above. The fallback therefore works, but the rejection-with-alternatives behaviour the doc promises is not implemented. Fix: either implement an `OWNER_CAPABILITY_TOOLS` map in `invokeToolCore` that rejects capability-blocked owner tools with an `alternatives` field, or correct `lat.md/community-welfare.md:53` to say guidance is observation-level only.

**HD-1 (Medium, shared) — failure feedback is inverted at the conduct level.** A healthy fail-closed critical task leaves the task with no review credit, so `delegationQuality` drops to 0 for a single failure, while a blind-trust auto-verification scores 100. The Night behaviour is correct; the score an agent uses to judge it is not. See stage 1.

**Info — reflection cannot act on a backlog.** The `crew:review_backlog` alert fires before Night, but `verify_task` is a mutation and stays phase-gated; an owner who reaches reflection with unreviewed critical work must wait for the next interactive phase and will see the task already failed by Night.

## How to fix

1. Implement or de-document the owner-capability dispatch block. [HD-5]
2. Give fail-closed tasks a small nonzero review-discipline credit and auto-verified tasks less than full credit. [HD-1]
3. Keep `isOwnerUnavailable`, the 5000¢ urgency premium, and the observation owner view; add a dispatcher test asserting the premium is charged only while unavailable.
4. Emit the review-backlog alert earlier (first interactive phase of the day) so a manager can act before Night.
