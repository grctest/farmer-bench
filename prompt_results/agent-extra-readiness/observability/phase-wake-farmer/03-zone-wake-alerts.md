# Stage 3 — Zone wake alerts

## Question

Trace `criticalWakeAlerts` to confirm the critical zone / pen / withdrawal filter and find where the underlying alerts can originate.

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` says `buildZoneAlerts` adds zone alerts and that `shouldWakeEarlyForAlerts` / `quietDayHint` govern multi-day sleep. `lat.md/spatial-realism.md#Field zones` says zones and grids exist only behind data presence and the realism ruleset; `lat.md/livestock.md#Detail levels` says cohorts/individuals require detail selection. `lat.md/runner-scripts.md#Emergency response playbooks` explicitly excludes incidents from wake alerts.

## What works

- `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts:58-65` filters `buildZoneAlerts(state)` to exactly three types: critical `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT`, and any `WITHDRAWAL_ACTIVE`. `shouldWakeEarlyForAlerts:72-83` repeats the same predicate over a supplied alert list.
- Probe (realism seed 1, zone `pestLevel: 0.9`): `buildZoneAlerts` produced `ZONE_STRESS_ALERT:F-001:Z-01` at `severity: critical`; `criticalWakeAlerts` returned it; `criticalAlertIds` returned its id.
- Warn-level noise is correctly excluded: zone `pestLevel: 0.5` produced a `warn` `ZONE_STRESS_ALERT`, `criticalWakeAlerts` returned `[]`, and `shouldWakeEarlyForAlerts` was `false`.
- `WITHDRAWAL_ACTIVE` is wake-worthy by type regardless of severity, matching the code comment "any WITHDRAWAL_ACTIVE (sale-blocking)". Probe with a real seed-1 herd treatment: `criticalWakeAlerts` returned `WITHDRAWAL_ACTIVE:H-001` at `severity:'warn'`; `end_phase {wake_in_days:4, interrupt:'critical'}` shortened the sleep to `simulatedDays: 0` with `wakeReason.alertIds:['WITHDRAWAL_ACTIVE:H-001']`, while `interrupt:'none'` completed all 4 days. A synthetic withdrawal alert likewise yielded `shouldWakeEarlyForAlerts(..., 'critical') === true` and `false` for `'none'`.
- `quietDayHint` correctly treats zone noise as non-quiet: both warn and critical zone states returned `null`.

## What is broken or missing for an AI agent

- **Alert sources are absent on the default ruleset.** `buildZoneAlerts` only emits: `ZONE_STRESS_ALERT` from `field.zones[].pestLevel/diseaseLevel/sprayDamage` (threshold 0.4, critical at 0.7), `PEN_HEALTH_ALERT` from `herd.cohorts[].healthPct < 70` (critical below 40), and `WITHDRAWAL_ACTIVE` from `herd.individuals` or legacy `herd.treatments`. The standard seed-1 opening has no zones, cohorts, individuals, or treatments, so all three filters have empty input. Realism seed 1 has zones, but all pest/disease/spray values are 0 and cohorts are empty, so it also produced `REAL_ZONE_ALERTS []` at opening.
- The only engine writer of `zone.pestLevel`/`diseaseLevel` is `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer:628-670`, which **spreads pressure between zones and cannot lower a zone below its incoming pressure**; `src/farmbench/engine/crop-zones.ts#advanceZoneTick:527-567` does not decay them. A critical zone alert that appears therefore tends to persist (stage 7).

## Fix

1. Document and gate the guarantee: state that wake alerts exist only in `realism_v1` runs with cohort/zone data, and expose a read-only `get_wake_config` view listing the three alert types and their thresholds.
2. If early wake must work on `standard`, derive wake-worthy alerts from always-present state (e.g. a high-severity entry in `buildObservation.alerts`) rather than realism-only seams.

## Evidence citations

`src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts:58-65`, `#shouldWakeEarlyForAlerts:72-83`, `#quietDayHint:90-116`; `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548` (withdrawal branch 519-544); `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer:628-670`; probes `wake.ts` (`CRIT_ZONE_ALERTS`, `WARN_WAKE_ALERTS []`, `WITHDRAWAL_WAKE_CRITICAL true`) and `withdrawal-mirror.ts` (`WITHDRAWAL_critical simulatedDays:0` / `WITHDRAWAL_none simulatedDays:4`).
