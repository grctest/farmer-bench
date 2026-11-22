# Stage 3 — Hail swath

The question is whether a hail swath damages a field's panels and structures. **The swath helpers are live, but only for crop quality — never for structures, and not truly localized.** This is the clearest "works, but not for this persona" result in the loop.

## What works

- `hailSwathIntensity` (`src/farmbench/engine/weather.ts:740-778`) computes a seeded 0..1 banded footprint from a perpendicular offset (`uniform(...,'hail-swath',0)`), along-track offset (index 1), field location (`fieldLocationFromId`) and wind direction; `hailDamageForField` (`:781-790`) multiplies regional × swath × optional multiplier into a clamped 0..1 damage fraction. Both are deterministic by seed/day/field. [[lat.md/weather#Field weather]]
- They have **real production callers**: `src/farmbench/engine/agronomy.ts:80-81` imports them, and the per-tick field pass calls them at `:1002-1017` when `hailActive`. `hailActive` is `isEventActive(state.events, 'hail', ticks)` (`agronomy.ts:784-788`); the `hail` event exists in the catalog at 0.08 annual probability (`src/farmbench/catalog/data/events/events.json:41-48`), so on seed-driven seasons it does fire.
- The effect settles into state: `physicalQuality` is multiplied by `1 - 0.5 * damage` (`agronomy.ts:1002-1019`), and a young stand (`emergence`/`vegetative`) is killed with `deathCause: 'hail'` (`agronomy.ts:1064-1071,1109-1119`). Crop-quality/stand mutation is real, not notice-only.

## What is broken or missing for an AI agent

- **No structure or panel damage.** `hailDamageForField` returns a number; the only consumer multiplies crop `physicalQuality`. `createEventSystem` (`events.ts:84-288`) has no hail branch — its structure-damage loop at `:186-226` runs only for `eventId === 'fire'`. So the persona's "hail damages panels" premise has no code path.
- **The swath is not localized in practice.** `agronomy.ts:1007-1015` passes `swathIntensity: Math.max(0.35, hailSwathIntensity(...))`. The 0.35 floor means a field *outside* the seeded band (where `hailSwathIntensity` correctly returns 0, `weather.ts:770-771`) still takes `0.5 * 0.35 = 17.5%` quality loss while the hail event is active. The "fields kilometres apart do not share a hit" comment (`weather.ts:735-738`) is therefore false for the live call site.
- **Dead guard in the helper.** `hailSwathIntensity` checks `perpendicular > width / 2` and then `perpendicular > width` (`weather.ts:770-771`); the second return is unreachable. Low-impact but confirms the helper was tuned without a live field-level integration test.
- **No per-field damage record to repair from.** Nothing persists `hailDamagePct` on the field or on an energy site, so even if `repair_structure` existed for panels, the agent has no damage severity to price. [[lat.md/state-seams#Field and records]]
- The calibrated `severe_hail` band (`CALIBRATED_EXTREMES`, 1-in-3 years, 0.4–1 stage-dependent loss; `calibrated-weather.ts:271-277`) is not used by this path either — the live event probability is the low-confidence catalog value 0.08.

## How to fix

1. Add a per-field/per-structure storm record (`hailDamagePct`, `lastHailDay`, `swathIntensity`) to the field or energy-site seam, and have `createAgronomySystem` write it from the already-computed `hailDamageForField` value.
2. Remove the `Math.max(0.35, …)` floor at `agronomy.ts:1009` so `hailSwathIntensity`'s 0 result really means no damage; add a seeded test that two fields on opposite sides of the swath get different damage.
3. In `createEventSystem` (`events.ts:186-226`), extend the structure-damage loop to `hail`/`derecho`/`blizzard` events: scale condition loss by the recorded swath intensity and the calibrated severity midpoint, and target the energy structures linked to the affected fields (join `EnergySite.fieldId` → `StructureState.id`).
4. Delete the unreachable `perpendicular > width` check (`weather.ts:771`) or fold it into a single `width / 2` condition.

## Evidence

Source-verified: `weather.ts:735-790`; `agronomy.ts:80-81,784-788,1002-1019,1064-1071,1109-1119`; `events.ts:84-288`; `events.json:41-48`; `calibrated-weather.ts:271-277`. No seeded runtime probe (environment EIO), see folder README.
