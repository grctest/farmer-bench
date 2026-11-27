# Stage 7 — Action

## Question

After an early wake, can the agent resolve the alert through a real tool and settle it?

## Intended contract (docs)

`lat.md/tools.md#Observations` says proposed orders surface as `work_order` alerts naming `activate_work_order`, and machine breakdowns name `repair_machine` then `activate_work_order` — i.e. alerts are expected to carry an enabling tool. `lat.md/engine-support.md#Zones and spatial readers` lists `criticalWakeAlerts` as governing sleep but names no resolution tool for zone stress.

## What works

- The wake is observable: after the injected critical zone wake, `get_zone_alerts` returned the same alert (`ZONE_STRESS_ALERT:F-001:Z-01`, severity critical) with its cause chain, so the agent can see what woke it, and `get_zone_detail` can read the underlying zone (`pestLevel: 0.9`).
- Withdrawal alerts have a genuine settlement path: `buildZoneAlerts:519-544` says blocked head stay until the tick clears the withdrawal, and a multi-day sleep advances ticks — so `interrupt:'none'` sleep is a real (if blunt) resolver for `WITHDRAWAL_ACTIVE`.
- Pen-health alerts have candidate mutation tools in the registry (`manage_livestock`, `manage_herd_work`, `schedule_health_programme`, `manage_livestock_parasites`) that raise `healthPct`; these are plausible resolvers for a `PEN_HEALTH_ALERT`.

## What is broken or missing for an AI agent

- **A critical `ZONE_STRESS_ALERT` is a dead end.** The alert's `causeChain` is "zone stress max=90% ← no zone scout on record … ← sensor noise preserved …" and names **no enabling tool**, unlike work-order alerts. The tool list for zone/pest/disease is read-only (`get_zone_alerts`, `get_zone_detail`, `get_management_zones`, `scout_field`) plus work-order creators (`spray_field`); none writes `zone.pestLevel` or `zone.diseaseLevel`.
- Code check: the only assignment to `zone.pestLevel`/`diseaseLevel` in `src/` is `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer:628-670`, which spreads pressure from neighbouring zones (it can raise a zone, not treat it). `src/farmbench/engine/crop-zones.ts#advanceZoneTick:527-567` leaves both untouched. There is no decay path and no tool-driven reduction.
- Probe (`resolve.ts`/`resolve2.ts`/`resolve3.ts`): `get_zone_alerts` surfaced the alert but named no enabling tool; `spray_field` with candidate products returned `UNKNOWN_ID` or `VALIDATION_ERROR` (no matching inventory / rate alias), created **no** work orders, and `ALERTS_AFTER_SPRAY` was unchanged. `repeat.ts` then showed three consecutive critical sleeps all returning `simulatedDays: 0` with the same alert and no clock movement — a permanent wake lock.
- Even a perfectly executed spray would settle `sprayDamage`/pest economics on the field, not lower `zone.pestLevel`, so the wake predicate would still fire.

## Fix

1. Add a real resolver: a `treat_zone` / `scout_zone` tool (or extend `spray_field` zone settlement) that reduces `zone.pestLevel`/`diseaseLevel` through the existing pest-treatment economics and posts its cost to the ledger; name that tool in the `ZONE_STRESS_ALERT.causeChain` exactly as work-order alerts name `activate_work_order`.
2. Add zone-level decay for `pestLevel`/`diseaseLevel` in `advanceZoneTick` (or a night pass) so an alert can clear with time, and gate `criticalWakeAlerts` on current truth so a resolved alert stops waking.
3. Add a regression test/probe: inject critical zone stress, wake, call the resolver, then assert `criticalWakeAlerts(state) === []` and a subsequent `interrupt:'critical'` sleep advances 5 days.

## Evidence citations

`src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548` (cause chains 472-477, 499-502, 524-528); `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer:628-670`; `src/farmbench/engine/crop-zones.ts#advanceZoneTick:527-567`; `src/farmbench/tools/registry/observability.ts` (read-only `get_zone_detail`, `get_zone_alerts`); probes `resolve.ts` (`GET_ZONE_ALERTS`, `SPRAY_FIELD`, `ALERTS_AFTER_SPRAY`, `WORKORDERS []`) and `repeat.ts` (three 0-day wakes).
