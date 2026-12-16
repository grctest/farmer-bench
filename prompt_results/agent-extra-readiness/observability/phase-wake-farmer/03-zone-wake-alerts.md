# Stage 3 - Zone wake alerts

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/realism/zone-observation.ts#isWakeWorthy` (zone-observation.ts:71-78) and `criticalWakeAlerts` (85-87) define the set exactly:

- a `ZONE_STRESS_ALERT` with severity `critical`;
- a `PEN_HEALTH_ALERT` with severity `critical`;
- any `WITHDRAWAL_ACTIVE` (sale-blocking, regardless of severity).

`shouldWakeEarlyForAlerts` (94-100) applies the same predicate and honours `interrupt: 'none'`. The source is `buildZoneAlerts(state)` over live zones/herds/work orders (zone-observability.ts:547-...), so the filter sees current truth, not a snapshot. The `critical` severity here is the raw `ZoneAlert` severity, so the downgrade done by `zoneBriefingAlerts` for display does not weaken the wake decision.

## What is broken or missing

- The set excludes every non-zone critical condition: an active emergency incident (barn fire, chemical spill, outage), a storage explosion, a margin call, a bankruptcy warning or a critical market/contract deadline cannot wake a multi-day sleep. `lat.md/runner-scripts.md#Emergency response playbooks` documents this as intentional ("wake alerts are driven only by zone/pen truths"), but from the agent's perspective a configured "critical interrupt" does not cover the severest farm incidents.
- `WITHDRAWAL_ACTIVE` is always wake-worthy, so a routine withdrawal wakes every sleep, even when the agent planned around it.

## Fix

- Either rename the mode to `zone_critical` in the tool schema to match the implementation, or fold the observation's top-severity alerts (incidents, margin, forced-liquidation window) into `isWakeWorthy`. Consider letting the agent exclude a known withdrawal id.
