# Stage 7 - Action after the wake

**Verdict:** BROKEN
**Evidence:** source-verified; runtime-probed: none.
**Contracts:** `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/tool-plumbing.md` (enabling tools), `lat.md/runner-scripts.md#Emergency response playbooks`.

## What works

- Every wake-worthy alert carries guidance from `ZONE_ALERT_GUIDANCE` in `src/farmbench/engine/zone-observability.ts` (508-535), and each enabling tool is validated against the live registry by `validateRegisteredToolReference` (538-548). None of `scout_field`, `manage_livestock` or `get_herd_status` is a dangling name.
- `manage_livestock action:treat` is a real mutating tool (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` 987) that records a treatment and writes withdrawal state.
- `scout_field` is a real tool (`src/farmbench/tools/registry/field-work.ts` 699) that appends a scouting record.
- Once a phase is committed, the post-wake state is a normal interactive morning; the agent can call any morning tool, so an early wake does not itself strand the run.

## What is broken or missing

### F02 - A withdrawal wake is a dead end (High)

`WITHDRAWAL_ACTIVE`'s enabling tool is `get_herd_status`, a read-only projection (zone-observability.ts 527-530). No tool clears `withdrawalUntilDay`; it is only compared against the clock by the sale gate (`saleGateForHerd`, livestock-cohorts.ts 1730) and otherwise persists. The alert therefore keeps firing after the withdrawal window ends, and the only "action" is to wait or sell (which the gate blocks while the window is open). An agent woken by this alert cannot settle it.

### F03 - A real withdrawal may not wake at all (High)

Default/cohort treatment records a herd-level treatment but stamps no per-animal withdrawal fields (registry-livestock-husbandry.ts 1139-1152), and `buildZoneAlerts` does not read herd treatments when individuals exist (zone-observability.ts 696-726). The agent can be sale-blocked by `saleGateForHerd` without ever being woken.

### F07 - Pen-health resolution is weak (Medium)

`PEN_HEALTH_ALERT` points at `manage_livestock action:treat` (zone-observability.ts 523-526). But health is computed from cohort membership (`cohortHealth`, livestock-cohorts.ts 434-494), and a cohort-scoped treat does not update individual `healthStatus` (registry-livestock-husbandry.ts 1139-1152). Treating can also lower the cohort's health percentage because `treated` counts as unhealthy, creating or prolonging the very alert it was meant to resolve.

### F01 - Zone-stress resolution cannot clear the alert (High)

- The critical form cannot occur (see F01 in stage 3), so the documented "scout then treat" remediation is never exercised for a critical wake.
- The warn form is sticky: `scout_field` does not reduce `zone.pestLevel`/`diseaseLevel`; a spray only writes a capped `zone.sprayDamage`; zone damage never decays. There is no tool that lowers zone stress.
- `scout_field` is the enabling tool but it is a read/record action, not a reducer.

### F14 - The alert does not carry structured zone ids (Low)

`ZONE_STRESS_ALERT` and `PEN_HEALTH_ALERT` set no `zoneId`/`fieldId` on the `ZoneAlert` (zone-observability.ts 606-620, 668-682), so the observation data cannot name the target zone without parsing the message/id.

## Fixes

- Give `WITHDRAWAL_ACTIVE` a real resolution path and a tick-aware lifetime: derive it from `saleGateForHerd`, clear expired per-animal records, and name a mutating tool (treat/sell/isolate) instead of only `get_herd_status`.
- Include group treatment records in the wake alert.
- Make cohort treat update the per-head health table and compute pen health without counting `treated` as zero.
- Wire a real zone-stress reducer (scouting that lowers pressure, or a treatment that clears `zone.sprayDamage`) and include zone ids in alert data.
