# Stage 2 - Alert source

Trace `buildZoneAlerts` and the cause chains/severity it attaches.

## Contract

`lat.md/engine-support.md#Zones and spatial readers` names
`src/farmbench/engine/zone-observability.ts#buildZoneAlerts` as the briefing
source, flattened by `zoneBriefingAlerts`. A documented guarantee is suspect
until it has a live caller and an observable effect.

## What the source shows (verified)

`buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts:544-714`) emits
five types:

| type | source state | threshold | severity | cause chain |
|---|---|---|---|---|
| `ZONE_COMPLETE` | `workOrder.zoneProgress[zoneId] >= 100` (`:546-574`) | 100% | `info` | order id/operation/field, zone progress, paused reason |
| `ZONE_STRESS_ALERT` | `max(zone.pestLevel, diseaseLevel, sprayDamage)` (`:575-607`) | `>= 0.4` | `warn`, `critical` at `>= 0.7` | stress %, zone/field scout age, sensor note |

| `FLOWER_CUT_STATUS` | flower lots matched by `lot.zoneId` or lot-id fallback (`:608-644`) | any lot | `info` | lot count, latest grade, vase life |
| `PEN_HEALTH_ALERT` | `herd.cohorts[].healthPct ?? herd.healthPct` (`:645-668`) | `< 70` | `warn`, `critical` at `< 40` | cohort, herd health, treatment count |
| `WITHDRAWAL_ACTIVE` | individuals with `withdrawalUntilDay`/treated/infected, else herd treatment records (`:669-711`) | any | `critical` | blocked head ids, sale-gate note, per-head select advice |

Live caller chain: `src/farmbench/engine/observe-views.ts:4384`
(`zoneBriefingAlerts` inside `buildObservation`) -> `buildObservation`
(`src/farmbench/engine/observe.ts`) -> `get_observation` / provider prompt. The
same function feeds `get_zone_alerts` (`observability.ts:1525-1565`),
`criticalWakeAlerts`/`shouldWakeEarlyForAlerts`
(`src/farmbench/engine/realism/zone-observation.ts:76-104`) and `quietDayHint`
(`:111-136`).

Severity labels are internally consistent: `zoneBriefingAlerts` maps
`critical -> high`, `warn -> medium`, `info -> low`
(`src/farmbench/engine/realism/zone-observation.ts:45-50`), all members of
`EventState['severity']` (`src/farmbench/engine/state/record-state.ts:127-137`).

Enabling tools are validated against the live registry through
`zoneAlertGuidance` (`zone-observability.ts:522-533`) and
`validateRegisteredToolReference`
(`src/farmbench/engine/enabling-tool-integrity.ts:151-168`); registry names are
installed at `src/farmbench/tools/registry.ts:873`.

## Defects found in this stage

- **ZO-20 (High)** - `ZONE_STRESS_ALERT` is unreachable in live gameplay.
  `zone.pestLevel`/`diseaseLevel` have exactly one writer,
  `applySpilloverProducer` (`src/farmbench/engine/crop-zone-commit.ts:1674-1716`),
  which only redistributes existing pressure between zones and never seeds or
  reduces it; no opening, tick, tool or E-kernel path writes them
  (`src/farmbench/engine/scenario.ts:326-372`, `buildStripField`
  `src/farmbench/engine/crop-zones.ts:230-267`). `field.zoneSpray` is declared
  as "always materialized" (`src/farmbench/engine/state/field-state.ts:169-174`)
  but has no writer either (only a reader at
  `src/farmbench/tools/work-order-label-checks.ts:433`). Stress stays at 0 from
  a fresh opening, so neither the alert nor a treatment that clears it can
  happen; tests reach the branch only by seeding `pestLevel` directly
  (`tests/unit/engine/enh-slice-28.test.ts:76-84`).
- **ZO-02 (High)** - both withdrawal branches ignore the clock. The individual
  filter treats any defined `withdrawalUntilDay` as active (`:675-680`) and the
  legacy branch counts historical treatment records (`:696-711`), while the
  real sale gate compares the current tick (`src/farmbench/engine/livestock-cohorts.ts:741-752`).
- **ZO-03 (Medium)** - `ZONE_COMPLETE` is emitted for terminal orders forever;
  completed orders keep `zoneProgress` at 100 (`src/farmbench/engine/scheduler/work-orders.ts:1192-1218,1469-1482`).
- **ZO-05 (Medium)** - the `lastScoutedDay` cause-chain branch
  (`zone-observability.ts:598-600`) is unreachable because no production writer
  stamps zone scouting.
- **ZO-09 (Medium)** - pen health ignores per-head health while the default
  livestock detail is `individual` (`src/farmbench/engine/run-config.ts:135-147`).

## Verdict

Alert source is **live** (real state, real callers), **but two of its five
signals are not time-correct and one reads a dead field**.
