# Stage 4 - Damage

Question: is swath intensity converted into real stand damage via a hail damage factor, with harder-hit fields losing more?

## Damage factor

`yield.ts#hailDamageFactor({intensity, stage})` returns `1 - intensity * stageWeight`, clamped to 0..1, with stage weights planted 0.3, emergence 0.85, vegetative 0.7, flowering 0.6, grain_fill 0.45, mature 0.25, failed 0 (default 0.5). It is monotone in intensity, so a harder-hit field loses more physical quality. Agronomy multiplies it into `physicalQuality`.

## Kill gate

`crop-kill-gates.ts#evaluateCropKillGates` kills a young stand (`emergence`/`vegetative`) when `hailIntensity >= HAIL_KILL_THRESHOLD` (0.6). With the medium-severity regional value 0.7, a field needs swath intensity above ~0.86 (multiplier 1) to kill, so only the band core kills. Background 0.21 never kills.

## Real damage, wrong units (HS-01)

The whole-field stand is stamped `hailDamagePct: (1 - hailQualityFactor) * 100` (`agronomy.ts`), i.e. a 0..100 percentage. The readers treat it as a 0..1 share:

| Reader | Comparison | Effect at a real 21% hit |
|---|---|---|
| `observe-alerts.ts` hail alert | `>= 0.2` | always fires; message prints `hailDamagePct * 100` = "2100%" |
| `observability.ts` field status | `>= 0.35` | replant recommended |
| `observability.ts` replant advice | `>= 0.35` | replant recommended |
| `crop-zones.ts` zone view | `>= 0.35` | replant recommended |
| `crop-quality.ts` flower overlay | passes `hailDamagePct * 100` to `evaluateFlowerQuality` | 21% becomes 2,100%, physical damage clamps to 1 |

Severity therefore cannot rank fields: a 0.2% hit and a 40% hit look the same to every threshold, and flower lots collapse to cull. A same-pattern `frostDamagePct` exists, so the fix should cover both.

## Severity authorities disagree (HS-05)

- `crop-zones.ts#HAIL_EVENT_INTENSITY`: low 0.45, medium 0.7, high 1.
- `events.ts#EVENT_SEVERITY_MAGNITUDE`: low 0.4, medium 0.7, high 1 (also used for storm outage/structure damage through `eventSeverityMagnitude`).
- `events-breadth.ts#EVENT_MAGNITUDES.hail`: 0.45..1.05, interpolated by `rawSeverity`, midpoint 0.75 when absent.

The same storm prices differently depending on which authority a subsystem reads, and the 0.6 kill threshold sits where they disagree.

## Zones and grid

- Zoned stands receive the field-level intensity but never persist `hailDamagePct` (`crop-zones.ts` stamps only `floweringHotDays` and `frostDamagePct`), so the damage alert/replant readers cannot see zoned hail damage at all (HS-07).
- The grid path prices hail independently: `physicalQuality *= (1 - 0.5 * hailSwath01)`, a flat model with no stage weighting and its own geometry (HS-04).

## Stage verdict

Real damage: yes for whole-field stands. Correctly reported and ranked: no.
