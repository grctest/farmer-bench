# Stage 3 - Zone wake alerts

**Verdict:** BROKEN
**Evidence:** source-verified; runtime-probed: none.
**Contracts:** `lat.md/engine-support.md#Zones and spatial readers` ("`shouldWakeEarlyForAlerts` interrupts multi-day sleep only for critical zone/pen alerts or an active withdrawal"), `lat.md/runner-scripts.md#Emergency response playbooks` ("wake alerts are driven only by zone/pen truths").

## The pipeline

`src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` filters `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` through `isWakeWorthy`:

| Alert | Produced when | Wake-worthy when |
|---|---|---|
| `ZONE_STRESS_ALERT` | `max(zone.pestLevel, zone.diseaseLevel, zone.sprayDamage) >= 0.4` (zone-observability.ts 590-621) | severity `critical`, i.e. stress `>= 0.7` (line 609) |
| `PEN_HEALTH_ALERT` | a cohort's `healthPct < 70` (zone-observability.ts 660-683) | severity `critical`, i.e. `healthPct < 40` (line 671) |
| `WITHDRAWAL_ACTIVE` | any individual with `withdrawalUntilDay !== undefined`, or `healthStatus` `treated`/`infected`; or, only when there are no individuals, any herd treatment record (zone-observability.ts 684-726) | always (severity is hard-coded `critical`) |

The live chain is: `end_phase` with `wake_in_days > 1` -> `dispatcher.ts#invokeToolCore` (1651-1655) -> `phase-advance.ts#advanceSleepDays` (294, 336) -> `zone-observation.ts#criticalWakeAlerts` -> `buildZoneAlerts`.

## What works

- The filter is a real allow-list, not a pass-through: warn-level zone stress and warn-level pen health do not wake a `critical` sleep, and `interrupt: 'none'` never wakes (zone-observation.ts 111-117).
- Alerts are recomputed from current state at each morning, not from a cached snapshot.
- `WITHDRAWAL_ACTIVE` is deliberately independent of the display-severity downgrade in `zoneBriefingAlerts`, so a display mapping cannot weaken the wake decision.

## What is broken or missing

### F01 - Critical zone stress can never be reached (High)

- `ZONE_STRESS_ALERT` is `critical` only at stress `>= 0.7` (zone-observability.ts 609).
- `zone.sprayDamage` is capped at `SPRAY_DAMAGE_CAP = 0.5` (`src/farmbench/engine/spatial-nutrients-spray-health.ts` line 97; enforced at 683-694, 740-747 and in `applySprayToZones` 811-885).
- `zone.pestLevel` and `zone.diseaseLevel` have exactly one writer in the whole tree: `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer` (1744-1786), which only spreads pre-existing pressure between zones. No path seeds zone pest/disease from the field or grid; `src/farmbench/engine/spatial/grid-tick.ts` only reads them (lines 968-969) to compute field pressure.
- Therefore max stress is 0.5, the critical branch of the zone wake rule is unreachable, and the documented "critical `ZONE_STRESS_ALERT`" wake is dead code in live play.
- The surviving warn branch is also a trap: zone `sprayDamage` has no decay path (the nightly 0.9 decay in `src/farmbench/engine/agronomy.ts` 1588-1595 applies to `field.sprayDamage`, not zones), so one over-spray leaves a permanent warn alert that blocks `quietDayHint` forever and can never be cleared by any tool.

### F02 - `WITHDRAWAL_ACTIVE` ignores the clock and never clears (High)

- `buildZoneAlerts` treats `animal.withdrawalUntilDay !== undefined` as active withdrawal (zone-observability.ts 690-695); it never compares it with the current tick.
- The authoritative sale gate does compare ticks: `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed` (759-770) and `#saleGateForHerd` (1730, 1850-1947).
- `withdrawalUntilDay`/`withdrawalUntilYearIndex` are written on treatment (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` 1132-1152; `src/farmbench/engine/livestock-nutrition.ts` 872-881) and are never cleared anywhere in `src/` (grep finds only reads and writes).
- Consequence: after one scoped treatment, every multi-day `critical` sleep wakes at once (0 days) or at the first morning forever, long after the sale gate has cleared. The agent cannot use multi-day sleep again, and `quietDayHint` can never return a hint. `healthStatus === 'infected'` is additionally labelled a withdrawal even when no treatment or withdrawal exists, and its guidance ("wait out withdrawal ticks") is wrong for an untreated infection.

### F03 - Group/cohort treatments are invisible to the wake alert (High)

- `treatLivestock` only stamps per-animal withdrawal fields when the caller passes `animalIds` (registry-livestock-husbandry.ts 1139-1152); `parseAnimalScope` returns `animalIds` only for that explicit form (livestock-cohorts.ts 832-955). Cohort, head-count and default batch calls record a herd-level treatment instead (`src/farmbench/engine/livestock-health.ts#recordTreatment` 145-173).
- `saleGateForHerd` blocks sales from those group records (livestock-cohorts.ts 1850-1947), but `buildZoneAlerts` skips its legacy treatment branch whenever `individuals.length > 0` (zone-observability.ts 696-726). Once the individual table is materialized (first livestock tick), a real active withdrawal is therefore not wake-worthy.
- Consequence: the wake surface and the sale gate disagree - an agent can be under an active withdrawal, unable to sell, and still sleep through it.

### F07 - Pen health is cohort-only and treatment can create the alert (Medium)

- `buildZoneAlerts` reads `herd.cohorts` only (660-683); a herd with individuals but no materialized cohorts never raises it.
- `cohortHealth` computes `healthPct = (healthy + recovered) / animals` (`livestock-cohorts.ts` 434-494), so `treated` animals count as unhealthy. Treating a large share of a cohort can push it below 40% and *create* a critical pen alert.
- A cohort-scoped treatment does not update individual `healthStatus` (same code path as F03), so the alert may not clear even after treating.

### F14 - Wake alerts lack structured zone/field ids (Low)

`zoneBriefingAlerts` copies `alert.zoneId`/`alert.fieldId` into `data` only when the `ZoneAlert` sets them (`zone-observation.ts` 45-68); `ZONE_STRESS_ALERT` and `PEN_HEALTH_ALERT` set neither (zone-observability.ts 606-620, 668-682), leaving the zone only in the id and message text. The agent must parse strings to call `scout_field` on the right zone.

## Fixes

- Feed real pest/disease pressure into zones (from the grid/field rollup) or lower the zone-stress critical threshold to a reachable value; add nightly zone `sprayDamage` decay. Add a regression probe that a seeded zone can reach `critical`.
- Derive `WITHDRAWAL_ACTIVE` from the same tick-aware source as `saleGateForHerd`, and skip expired records. Separate "infected, untreated" from "withdrawal active".
- Base withdrawal wake on group records plus per-head records, not on the presence of the per-head table.
- Include individual health in pen alerts; do not count `treated` as zero health; update per-head health on cohort-scoped treatment.
- Set `zoneId`/`fieldId` on every zone alert.
