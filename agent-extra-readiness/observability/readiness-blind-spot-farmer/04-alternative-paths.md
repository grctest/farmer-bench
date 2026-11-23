# Stage 4 — Alternative paths

## Question

When a capability is blocked, does readiness name a usable alternative tool rather than a dead end, and is the care chore itself reachable?

## Intended contract (docs)

`lat.md/community-welfare.md#Owner work capacity` states the dispatcher blocks owner-only tools whose capability is in `blockedCapabilities` (`OWNER_CAPABILITY_TOOLS`) and offers `assign_task`, `delegate_work_order`, `hire_worker` as alternatives; `buildObservation` adds the owner view with those alternatives. The suspected seam is that *care* readiness omits blocked-capability alternatives.

## What works

- The dispatcher choke is live: with an in-memory seed-1 injury blocking `livestock_handling`, `manage_livestock action=feed` returned code `OWNER_CAPABILITY_BLOCKED` with `alternatives: ['get_owner_status','rest_until_fit','end_day']` (no crew hired at that point). With a hired hand the alternatives become `['get_owner_status','rest_until_fit','assign_task','delegate_work_order']` (`src/farmbench/runner/dispatcher.ts:1024-1062`).
- The `owner` observation view mirrors those alternatives (`observe.ts:1314-1319`); probe `owner_view_alternatives: ['get_owner_status','rest_until_fit','end_day']`, `owner_view_blockedCapabilities: ['livestock_handling']`.

## What is broken or missing for an AI agent

- **Readiness is silent about the block.** Probe `readiness_has_alternatives: false`. `HerdCareObservation` has no `alternatives`/`blockedCapabilities` fields (`observe.ts:258-270`), so an agent reading `readiness` sees "feed due" with no hint that one of its two care tools is blocked.
- **The other care tool bypasses the block entirely.** `OWNER_CAPABILITY_TOOLS` maps `manage_livestock → livestock_handling` but **not** `husbandry_task` (`src/farmbench/engine/owner-exposure.ts:137-143`). Probe: with `livestock_handling` blocked, `husbandry_task task=feed` returned `OK` while `manage_livestock` was blocked. The block is therefore inconsistent across the two tools that can perform the same chore, and readiness names neither tool.
- The alternatives offered by the dispatcher (`rest_until_fit`, `end_day`) do not include the unblocked `husbandry_task` path, so the agent is steered toward waiting rather than toward the working alternative.

## Fix

1. Add `blockedCapabilities` and `alternatives` to `HerdCareObservation`, filled in `buildObservation` from `ownerInjury.blockedCapabilities` and `requiredOwnerCapability('manage_livestock')`.
2. Extend `OWNER_CAPABILITY_TOOLS` with `husbandry_task: 'livestock_handling'` (or explicitly publish which care tool is unblocked), and include `husbandry_task` in the dispatcher's alternatives list when a care chore is due.
3. Add a seed-1 regression test that a blocked `livestock_handling`-capability herd still surfaces a non-dead-end care path in `readiness`.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#OWNER_CAPABILITY_BLOCKED:1024-1062`; `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS:137-143`, `#requiredOwnerCapability:163-166`; `src/farmbench/engine/observe.ts:1291-1319`, `#HerdCareObservation:258-270`; seed-1 probe `probe.ts` `stage4_alternatives` fields (`blocked_code`, `blocked_alternatives`, `husbandry_task_while_blocked_code`, `readiness_has_alternatives`); `lat.md/community-welfare.md#Owner work capacity`.
