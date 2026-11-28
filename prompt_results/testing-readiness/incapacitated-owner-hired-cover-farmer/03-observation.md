# 03 — Observation and alternatives

**Docs:** `lat.md/tools.md#Observations (readiness, owner view, alternatives)`. **Source:** `engine/observe.ts:2714-2751`, `engine/wellbeing-system.ts:495-520`, `engine/owner-health.ts:34`. Evidence `S`,`R`.

## Observed owner view

`buildObservation` (`observe.ts:2377`) publishes under `owner`: `status`, `unavailable`, `recoveryDaysRemaining` (live, `:2732`), `laborFactor`, `coverageHint`, `blockedCapabilities` (`:2739`), `alternatives` (`:2740`), `expectedRecoveryDay` (`:2743`), fatigue/stress/sleep debt and hours. `ownerRecoveryGuidance` (wellbeing-system.ts:495-520) derives alternatives from hired crew size and computes `expectedRecoveryDay = clock.day + max(0, recoveryDaysRemaining)`.

## Runtime probe (`R`)

With `clock.day=100`, `recoveryDaysRemaining=2`, no crew: `alternatives=["get_owner_status","rest_until_fit","end_day"]`, `expectedRecoveryDay=102`, `recoveryDaysRemaining=2`, `capacityMultiplier=0`. The readiness/hands view is available through the scheduler observation path.

## Verdict

**HELD.** The prompt's "owner view shows blocked capabilities and delegation alternatives every round" is met. Alternatives include `assign_task`/`delegate_work_order` when crew exist (`wellbeing-system.ts:509-514`). No fix recommended.
