# Stage 6 — Late-activating seams

## Question

Does a critical alert from a domain that only becomes active late still reach the merged list, and can it interrupt a multi-day sleep?

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` says zone alerts feed the fan-in and that `shouldWakeEarlyForAlerts` / `quietDayHint` govern multi-day sleep around critical alerts. `lat.md/runner-scripts.md#Emergency response playbooks` states that multi-day sleep wake-up is intentionally out of scope for emergency incidents and that "wake alerts are driven only by zone/pen truths in `criticalWakeAlerts`." `lat.md/agent-readiness.md#V3 scenario sweep` records that advisory-only seams without live callers are findings.

## What works

- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548` is live and produces `'critical'` labels for `ZONE_STRESS_ALERT` (stress ≥ 0.7) and `PEN_HEALTH_ALERT` (health < 40). Its callers are all live: `zoneBriefingAlerts` (fan-in), `criticalWakeAlerts` (sleep), `quietDayHint` (morning hint), and `get_zone_alerts` (tool).
- Derived seed-1 realism zone (pest 0.95): `buildZoneAlerts` returns severity `'critical'`; `criticalWakeAlerts` returns the id; `shouldWakeEarlyForAlerts(...,'critical')` returns `true`; the merged alert sits at index 0 with severity `'high'`. So the zone seam activates late and does reach both the fan-in and the wake path.
- `src/farmbench/runner/phase-advance.ts#advanceSleepDays:280-293` and `:319-335` call the wake helpers on entry and after each simulated morning, and `src/farmbench/tools/registry/clock.ts:71-97` exposes a `wouldWakeNow` preview with `wakeTriggers`. The wiring is real, not a published stub.

## What is broken or missing for an AI agent

- **Severity-label collapse:** `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36-48` maps `critical→high`, `warn→medium`, `info→low`. In the merged view a critical late-domain alert is indistinguishable from any routine `high` event; `alertPriority` has no `critical` rank (`observe.ts:2182`). The raw `'critical'` survives only through the separate `get_zone_alerts` tool, whose `paginate` (`zone-observability.ts#paginate:37`) slices by arrival order with no severity sort — a critical zone alert can be pushed past page 1 by many `ZONE_COMPLETE` info rows.
- **Wake coverage gap:** `criticalWakeAlerts` (zone-observation.ts:58-65) and `shouldWakeEarlyForAlerts` (`:72-83`) only match zone/pen critical and `WITHDRAWAL_ACTIVE`. Derived seed-1 state with a `high` `cash_flow:payable_wall` alert and no zones: `criticalWakeAlerts: []`, `shouldWakeEarly: false`. A sleeping agent therefore cannot be woken by a critical finance shortfall, a `domain:X not configured` high alert, or a high herd-attrition alert — all of which are live fan-in feeds. This is consistent with `lat.md/runner-scripts.md` for incidents but contradicts the broader "critical alerts outrank warnings and late seams still appear" expectation for the merged list.
- A critical zone alert that *does* wake sleep is still dropped from the provider prompt whenever >25 alerts exist (stage 4), so waking does not guarantee the agent sees the trigger.

## Fix

1. Preserve `critical` through `zoneBriefingAlerts` and add a `critical` rank to `alertPriority`; render it distinctly in the prompt.
2. Generalize the wake predicate: have `criticalWakeAlerts`/`shouldWakeEarlyForAlerts` accept the merged `Observation.alerts` (or a `wakeWorthy` flag derived from severity), while keeping the documented single-phase-sleep exemption. At minimum, include `cash_flow:payable_wall` and `severity:'high'` `domain:` alerts.
3. In `get_zone_alerts`, sort by severity before `paginate` so page 1 carries critical rows.

## Evidence citations

`src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420`, `#paginate:37`; `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts:36`, `#criticalWakeAlerts:58`, `#shouldWakeEarlyForAlerts:72`, `#quietDayHint:90`; `src/farmbench/runner/phase-advance.ts#advanceSleepDays:280-293`, `:319-335`; `src/farmbench/tools/registry/clock.ts:71-97`; `src/farmbench/engine/observe.ts#alertPriority:2182`; `--seed 1` probe fields `C_severityOrder.zoneAlertsBuilder`, `criticalWakeAlerts`, `shouldWakeEarly`, `sleepWake`.
