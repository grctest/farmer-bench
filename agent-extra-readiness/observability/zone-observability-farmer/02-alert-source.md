# Stage 2 — Alert source

## Question

Trace `buildZoneAlerts` to see the cause chains and severity it attaches to each zone alert.

## Intended contract (docs)

`lat.md/engine-support.md#Zones and spatial readers` says `[[src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts]]` "adds zone alerts" and that zone navigation ties realism data to reports. `lat.md/engine-support.md#Advisories and evidence` warns that advisory reports grade standing while evidence rows record findings without NAV effect — i.e. an alert that cannot change a decision is suspect. The source header itself states the surface is "read-only, no new agronomy, no RNG, no state mutation."

## What works

`src/farmbench/engine/zone-observability.ts#buildZoneAlerts:420-548` emits four families, all with an `id`, `type`, `severity`, `message`, and a three-link `causeChain` (`ZoneAlert` interface at `:406-417`):

| Family | Trigger | Severity rule | Cause chain (observed) |
|---|---|---|---|
| `ZONE_COMPLETE` | `workOrder.zoneProgress[zoneId] >= 100` | `info` | order/operation/field → zone progress % → coverage truth or paused note |
| `ZONE_STRESS_ALERT` | `max(pestLevel, diseaseLevel, sprayDamage) >= 0.4` | `warn` at `<0.7`, `critical` at `>=0.7` | zone stress max% → scout record/no scout → sensor-noise note |
| `PEN_HEALTH_ALERT` | cohort `healthPct < 70` | `warn` at `>=40`, `critical` at `<40` | cohort head report → herd health → treatment record |
| `WITHDRAWAL_ACTIVE` | individual treated/infected/withdrawal day, else legacy treatment count | `warn` | blocked head sample → sale rejection codes → selection guidance |

`--seed 1` probe on a synthetic stressed realism state (F-001 zone `pestLevel: 0.8`, one completed zone work order, one cohort at 35% health, two treated individuals) produced exactly these four alerts:

- `ZONE_STRESS_ALERT:F-001:Z-01` **critical**, `cause=["zone Z-01 stress max=80%", "no zone scout on record; field scouting age applies", "sensor noise preserved; only sensor-covered zones tighten reads"]`
- `PEN_HEALTH_ALERT:H-001:C-1` **critical**, `cause=["cohort C-1 head report", "herd H-001 health 100", "no treatment on record; isolate + treat per head"]`
- `WITHDRAWAL_ACTIVE:H-001` **warn**, `cause=["treated/isolated head: A-1, A-2", "sale of blocked head rejected with WITHDRAWAL_ACTIVE / COHORT_MIXED_WITHDRAWAL", "select clean animalIds explicitly to sell; blocked head stays until tick clears"]`
- `ZONE_COMPLETE:WO-A:Z-01` **info**, `cause=["order WO-A plant on F-001", "zone Z-01 progress 100%", "coverage truth from work-order progress"]`

Severity thresholds are correctly implemented (`stress >= 0.7 → critical`, `hp < 40 → critical`). The cause chains are concrete, state-derived, and name enabling actions (`activate_work_order`, `repair_machine`, clean-animal selection).

## What is broken or missing for an AI agent

- **The alert set is entirely reactive to three pre-populated seams.** `buildZoneAlerts` only reads `workOrder.zoneProgress`, `zone.pestLevel/diseaseLevel/sprayDamage`, `cohort.healthPct`, and `individual` treatment/withdrawal. It never derives an alert from the realism grid, per-zone soil divergence, zone yield potential, or zone crop stand — the very data that exists *only* in realism (`lat.md/spatial-realism.md#Field zones`, `#Grid truth`). A 365-day no-action realism year therefore emits zero alerts (see stage 8).
- **No `ZONE_STRESS_ALERT` is produced by normal simulation ticking.** The `pestLevel`/`diseaseLevel`/`sprayDamage` zone fields are not advanced by the zone crop lifecycle (`crop-zones.ts#advanceAllZones`) or the spatial grid tick. The stress alert is only reachable if another system writes those fields or a test/probe injects them.
- **Legacy withdrawal fallback can be stale.** The `else` branch at `:530-545` uses `(herd.treatments ?? []).length` with no expiry check; a treatment record that no longer blocks a sale still produces a warn alert.

## Fix

1. Add a zone-signal derivation to `buildZoneAlerts` from realism truth that a normal year populates (e.g. zone moisture deficit from `gridMoistureMean`, zone `yieldPotentialPct` below field mean, or zone stand stress), while returning `[]` when `field.zones` is absent.
2. Wire pest/disease/spray zone levels to the existing `advancePestPressure` / spatial-nutrient-spray-health tick so the stress threshold is reachable in play.
3. Gate the legacy withdrawal branch on an actual active withdrawal window rather than a permanent treatment count.

## Evidence citations

`src/farmbench/engine/zone-observability.ts#ZoneAlert:406-417`, `#buildZoneAlerts:420-548`; `--seed 1` synthetic-stress probe fields: four `ALERT` lines with `type/severity/id/cause`.
