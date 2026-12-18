# Stage 6 - Quiet hint

**Verdict:** BROKEN
**Evidence:** source-verified; runtime-probed: none.
**Contracts:** `lat.md/engine-support.md#Zones and spatial readers` ("`quietDayHint` is non-null only with no unfinished work orders, no deadlines within three days and no warn-or-worse zone alert").

## What works

`src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (124-149) is a pure reader with three real gates:

1. no work order in a non-terminal status - the `TERMINAL_WORK_ORDER_STATUS` table is exhaustive over the status union (75-86);
2. no obligation or scheduled item within three days - obligations use the same annual wrap convention as `src/farmbench/engine/finance/obligations-night.ts` (154-168), so this matches the engine's own reading of an obligation day;
3. no `ZONE_STRESS_ALERT`/`PEN_HEALTH_ALERT` at `warn` or `critical` (and no other warn-or-worse `ZoneAlert`).

It has two live callers: `src/farmbench/tools/registry/clock.ts` (99-104, morning `quiet_day_hint`) and `src/farmbench/runner/dispatcher.ts` (1675, `quietDay` in the sleep record). It is not a published-but-unused helper.

## What is broken or missing

### F05 - It ignores most of the alert surface and the named deadlines (Medium)

- It only inspects `buildZoneAlerts`. The observation's alert fan-in in `src/farmbench/engine/observe-views.ts#buildObservationTail` (5036-5090) also includes, among dozens of sources, `incidentAlerts` at severity `high` with a `deadlineDay` (`src/farmbench/engine/emergency-response.ts` 737-763), `herdHealthAlerts` at medium/high (`src/farmbench/engine/herd-health-programme.ts` 467-483), `cashFlowAlerts` at high (`observe-views.ts` 5311-5321) and `copperRiskAlerts` (`observe.ts` 3543).
- It also ignores the observation's `deadlines` list (observe-views.ts 5109-5148), which contains `namedDeadlines` such as insurance cutoffs (`src/farmbench/engine/observe-alerts.ts#namedDeadlines` 590) and payables that are not in `state.obligations`/`state.scheduled` (term loans, insurance premiums, payroll via `upcomingObligationItems`, obligations-night.ts 126-209).
- Consequence: with no unfinished work order and an open barn-fire incident due tomorrow, the hint still says "Quiet day: no scheduled events, running work orders or near-term deadlines."

### F06 - The morning hint is delivered at the end of morning (Medium)

`quiet_day_hint` is computed inside the `end_phase` handler while the clock is still in the phase being closed (`clock.ts` 99-104); the dispatcher advances afterwards (dispatcher.ts 1682-1690). Arriving at morning from night produces no hint (the invoke saw night), and the hint appears in the result of the call that leaves morning. It cannot guide the morning it describes, only a later decision.

### F04 - In the sleep envelope the hint is stale (High)

`quietDay` is computed from `nextState`, the pre-sleep state (dispatcher.ts 1608, 1675), and the tool's pre-sleep `quiet_day_hint` is merged into the post-sleep record (1665-1679). A sleep that wakes on a fresh critical alert can therefore report `quietDay: true` alongside `wakeReason: critical_alert`.

### F02 - A permanent withdrawal makes it never quiet (High)

Because `WITHDRAWAL_ACTIVE` is raised for any individual carrying a past `withdrawalUntilDay` (zone-observability.ts 690-695, never cleared), the third gate stays closed while a treated animal remains in the herd - in practice the rest of the run after one scoped treatment.

## Fixes

- Derive quietness from the full observation (`alerts` with severity medium/high/critical, `deadlines` within three days, notices with enabling tools) or rename the helper to `zoneQuietDayHint` and stop calling it a day-level hint.
- Attach the hint to the envelope of the call that *enters* morning (or to the morning observation), not the call that leaves it.
- In the sleep record, compute it from `outcome.run.state`.
- Fix F02 before relying on the hint.
