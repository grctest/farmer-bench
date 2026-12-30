# 03 — Hail swath

## Scope

`hailSwathIntensity`, `hailDamageForField`; does localized hail damage a field's
panels and structures?

## What the docs promise

`lat.md/weather.md` says `hailSwathIntensity` places a seeded band offset
perpendicular/along the storm motion (600 m default width) and returns 0 outside
the band and 0–1 inside; `hailDamageForField` multiplies regional intensity by
swath intensity and a per-field risk multiplier. "Hail and drift damage feed
crop and spray outcomes."

## Source evidence (`source-verified`)

- `src/farmbench/engine/weather.ts#hailSwathIntensity` (line 1651) — seeded band
  geometry keyed by `seed`, `day`, `fieldId`; 0 outside the band.
- `src/farmbench/engine/weather.ts#hailDamageForField` (line 1703) —
  `regional × swath × riskMultiplier`, clamped 0–1.
- `src/farmbench/engine/agronomy.ts` (≈1804-1843) — crops use both helpers, then
  `hailDamageFactor` and the `crop-kill-gates` threshold.
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (line 1495):
  - **structures[] loop**: takes `severity * MAX_STORM_STRUCTURE_DAMAGE_PCT`
    with **no swath term at all**. Every structure is damaged even when the swath
    intensity for its field is 0.
  - **infrastructure assets loop**: computes
    `localSeverity = severity * hailSwathIntensity({seed, day, fieldId})` when
    `eventId === 'hail'`, `asset.fieldId !== undefined` and `seed` is present.
    It does not use `hailDamageForField` or `microclimate.hailRiskMultiplier`.
- No observation or tool surfaces `hailSwathIntensity` for a field (grep over
  `observe*.ts` and `tools/` returns nothing).

## Runtime probe (`runtime-probed`)

Seed `1`, real weather → `hailSwathIntensity` for `F-001`:

| Day | swath | barn condition after `applyStructureWeatherDamage('hail', severity 0.7)` |
|---|---|---|
| 200 | 0.706 | 70 → 42 (28 % lost) |
| 220 | 0.000 | 70 → 42 (28 % lost) |

So the swath reaches crops and (partly) field infrastructure assets, but not
`state.structures` — including the solar/wind installation structure recorded by
`convertFieldToEnergy`.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Broken for panels/structures.**

## Gaps and fixes

1. **Apply the swath to structures tied to a field.** In
   `applyStructureWeatherDamage`, resolve a structure's field from
   `structure.id`, `structure.name`, or an explicit `fieldId` field (the energy
   site's `EnergySite.fieldId` is the authority). When `input.eventId === 'hail'`
   and a field is known, multiply `damagePct` by
   `hailSwathIntensity({seed, day, fieldId})`; leave field-less yard structures
   on a small background share. Reuse `src/farmbench/engine/crop-kill-gates.ts#HAIL_BACKGROUND_INTENSITY_SHARE`
   so the crop and structure paths agree.
2. **Use `hailDamageForField`** (not raw multiplication) for both structures and
   assets so `microclimate.hailRiskMultiplier` applies uniformly.
3. **Surface the swath to the agent.** Add a read-only field block
   (`hailSwathIntensity`, `hailDamagePct`) to `get_field_status`/observation when
   a hail event is active, or expose the swath through `get_events` details.
4. **Do not pass a missing `seed`**. `applyStructureWeatherDamage` skips swath
   localization for assets when `seed` is undefined, silently making hail global
   again. Make `seed` required for the hail branch (default to the system seed in
   `events.ts`; it is already available).

