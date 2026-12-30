# 2. Placement

**Lens question:** Do `manage_bees place`, `assessHiveSiting`,
`geographyForageFactor` and `bloomBonusForField` set the weather-exposed
nectar baseline?

**Verdict:** Works for placement and bloom; the dedicated `assess_hive_siting`
tool is exposed but rejects every argument through the dispatcher.

## Design intent (docs)

- `lat.md/livestock.md#Apiary` — site quality is graded by
  `assessHiveSiting` and `geographyForageFactor`; bloom nectar by
  `bloomBonusForField` over `FORAGE_CUT_NECTAR_WINDOW_DAYS`.
- `lat.md/weather.md#Field weather` — field-local weather matters only where a
  field is involved; apiary placement is a farm-level decision.

## Current implementation (source)

- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` returns
  `allowed`, `hazardFactor`, `colonyHealthPerDay`, `herdHealthPerDay` and
  `driftExposureFactor` for a site kind.
- `src/farmbench/engine/apiary-quality.ts#geographyForageFactor` blends
  `distanceToBloomKm`, `waterDistanceKm`, `shadePct` and `windbreak`.
- `src/farmbench/engine/apiary-quality.ts#bloomBonusForField` returns a
  `nectarMultiplier` (1.25 for a flowering bloom crop, `FORAGE_DEARTH_FLOOR`
  = 0.3 for a cut/bare field) and a `blooming` flag.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — the
  `place` action sets `placement`, `placementFactor` (site factor ×
  `geographyForageFactor`) and `geographyBasis`, and charges
  `hiveMoveStress`.
- `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` exposes the
  `assess_hive_siting` read tool.
- `src/farmbench/engine/bees.ts#createApiarySystem` applies `bloomMultiplier`
  from the seam field's `bloomBonusForField` (or the wildflower calendar
  `WILDFLOWER_GAP_FACTOR` = 0.55) and multiplies it into `nectarFlow` every
  tick.

## Evidence

- `source-verified`: `assessHiveSiting`, `geographyForageFactor` and
  `bloomBonusForField` are exported from
  `src/farmbench/engine/apiary-quality.ts` and wired into
  `createApiarySystem` and `manageBeesPlace`.
- `runtime-probed` (seed `1`, day 1): `manage_bees place` with
  `{ colonyId: 'B-001', site: 'near_bloom' }` returned `OK`,
  `placementFactor: 1.15`, `geographyFactor: 1`, `geographyBasis.source:
  'catalog_default'`.
- `runtime-probed` (seed `1`): passing `placement: 'near_bloom'` instead of
  `site` returned `VALIDATION_ERROR` `{ site: '', allowedSites: [...] }`.
- `runtime-probed` (seed `1`): `assess_hive_siting` with `{}` returned `OK`
  (defaults to `yard`); with `{ siteKind: 'water_point' }` it returned
  `VALIDATION_ERROR` "must NOT have additional properties".
- `runtime-probed` (seed `1`): a full season of `near_bloom` placement yielded
  `13.87 kg` honey by day 240 vs `12.06 kg` unplaced — +15% on the same seed.

## What works

- Site kind and geography set a real `placementFactor` that multiplies daily
  nectar flow (near-bloom is a measured +15%).
- A seamed bloom field adds a `bloomBonusForField` multiplier (1.25 at
  flowering, 0.3 on dearth/cut).
- `geographyForageFactor` and the placement factor are published in the place
  result and `forage_report`.

## Gaps

1. **`assess_hive_siting` is schema-broken through the dispatcher.** The
   tool has no entry in `src/farmbench/tools/input-schema-fallbacks.json`, so
   `fallbackInputSchema` generates a closed object with zero properties; any
   `siteKind`/`neighbourDistanceKm` is rejected. The unit test invokes the
   tool's `invoke` directly, so it never exercises the schema.
2. **Argument name is easy to get wrong.** The `place` action reads `site`,
   not `placement`; the failure data gives an empty `site` with no message.
3. **Placement baseline is not weather-relative.** `geographyForageFactor`
   uses caller/landscape defaults, not the resolved wind, so a windy site with
   a windbreak is not validated against the daily `windMs`.

## Fixes

- Add `assess_hive_siting` to
  `src/farmbench/tools/input-schema-fallbacks.json` with
  `siteKind`, `site_kind`, `neighbourDistanceKm`, `distanceKm` (or declare an
  explicit `inputSchema` on the entry in
  `src/farmbench/tools/registry/quotes.ts`).
- In `manageBeesPlace` (and the `place` branch of
  `registry-livestock-bees.ts`) accept `placement` as an alias of `site` and
  name the missing field in the validation error.
- Optionally feed the resolved `weatherView.windMs` into the
  `manage_bees forage_report` geography read so a windbreak's benefit is
  weather-aware.
