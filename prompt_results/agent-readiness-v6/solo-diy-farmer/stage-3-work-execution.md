# Stage 3 — Work execution — solo do-it-yourself farmer

**Verdict: Fully functional. Evidence: source-verified.**

With only the owner as operator, work orders must activate, qualify, run through a full-day cascade and reflect/end-day without silent day skip or deadlock.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Clock | `engine/clock.ts#PHASE_WINDOWS`, `tools/registry/clock.ts#clockToolEntries` | three interactive phases + Night | source-verified |
| Phase control | `runner/phase-controller.ts#parseSleepRequest`, `#MAX_END_DAY_TRANSITIONS` | `:26,53`; round limits, horizon locks, idempotency reset | source-verified |
| Dispatcher | `runner/dispatcher.ts#invokeToolCore` | `:1319,1519`; guard chain, sleep clamp, capability blocks | source-verified |
| Owner capacity | `engine/scheduler/capacity.ts#capacityResourcesForState`, `#ownerHoursForState`, `#schedulableCrewSlots` | owner hours + serviceable fleet; qualifications enforced | source-verified |
| Full-day tools | `advance_one_day`, `reflect`, `end_day`, `end_phase` | registered in `tools/registry/labor.ts` / clock | source-verified |
| Scheduler | `engine/scheduler/index.ts#runScheduler` | canonical tick; machine capability gate; settlement-fault handling | source-verified |

## Trace

- **Exposed / reachable:** start/activate work order with owner-only operator; qualification gates enforced.
- **Executed / effective:** real state mutation, one-person capacity; `get_action_capacity` honest; no silent crew supplementation.
- **Observable / recoverable:** `verify_field`, `manage_*` chores and blocked-capability codes name recovery tools.
- **Settled / durable:** completion posts once; invariants hold across phase/day boundaries.
- **Repeatable:** round budgets do not truncate required work; guard paths fail safely.

## What works
Clock guard chain, sleep clamp, round limits and owner-derived capacity are live and consistent.

## What is broken or missing
No work-execution-stage finding. Owner capability map integrity is tracked at SOLO-03 (stage 4).

## How to fix
None here; see SOLO-03.
