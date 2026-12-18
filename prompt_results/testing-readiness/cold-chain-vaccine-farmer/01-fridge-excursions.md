# 01 — Fridge excursions

Grounding: `lat.md/livestock-systems.md#Herd-work days` and
`lat.md/livestock-systems.md#Vaccine efficacy after fridge excursions`;
`lat.md/environmental-systems.md#Worker safety` (outage consequences).

## Published model

- `VACCINE_FRIDGE_TARGET_C = 4`, `VACCINE_FRIDGE_EXCURSION_C = 9`
  (`src/farmbench/engine/herd-work.ts`, lines 49-50).
- `checkVaccineFridge` (`herd-work.ts:592-614`):
  - powered: `temp = 4 + round(noise * 2)` → 4, 5 or 6 °C; no excursion.
  - unpowered: `temp = min(20, fridgeTempC + 4)`; excursion counted when `temp >= 9`.
  - `fridgeExcursions` increments at most once per Night and is never decremented.
- `advanceHerdWorkNight` (`herd-work.ts:617-630`) skips a powered farm with no seam, otherwise
  runs the fridge check.
- `vaccineEfficacy` (`src/farmbench/engine/vaccine-efficacy.ts`, 6-9) is
  `max(0, 1 - excursions * 0.1)`.
- The invariant bounds `fridgeTempC` to 0..40 and `fridgeExcursions >= 0`, with no upper cap
  (`src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState`, 1078-1084).

## Power coupling

`advanceHerdWorkNight` runs in `runNightDomainPasses`
(`src/farmbench/engine/labor-system.ts`, line 547), which runs after the livestock system in
`CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`). Power truth is `powerAvailable`
(`src/farmbench/engine/power-system.ts#powerAvailable`, 233-242): true when the grid is up or a
usable generator (fuel > 0, auto-transfer, capacity >= installed load) carries the load.
`report_grid_outage` installs/updates the `power` seam with `gridUp: false`, so the fridge does
warm during a reported outage.

## Runtime probes (seed 1)

Pure efficacy values (`bun -e`, excursion counts 0/1/5/9/10/12):

```
[ 1, 0.9, 0.5, 0.09999999999999998, 0, 0 ]
```

Play loop, `report_grid_outage days=12` then Nights:

| After | fridgeTempC | fridgeExcursions | vaccineEfficacy |
|---|---|---|---|
| 3 nights | 16 | 2 | 0.8 |
| 11 nights | 20 | 10 | 0 |

The sequence is exactly the documented 4→8→12→16→20 warming: night 1 is 8 °C (no excursion),
night 2 is 12 °C (first excursion), then one per night to the cap, reaching zero efficacy at ten
excursions. The `herdwork:fridge` alert is published whenever the temperature is at or above
9 °C.

## Assessment

Item 1 of the prompt (efficacy decay by the documented amount and to zero, not merely a warning)
passes. Item 4 (outage coupling) passes for the grid/generator state that `powerAvailable`
models. One design gap: there is no recovery path for excursions after power returns or the
fridge is repaired - efficacy stays at zero for the rest of the run (finding CC-8).
