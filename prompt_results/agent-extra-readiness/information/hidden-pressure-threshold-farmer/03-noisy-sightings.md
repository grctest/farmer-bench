# Stage 3 — Noisy sightings

## Contract from the docs

- `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`:
  "`wildlifeObservation` adds bounded agent-facing noise that never publishes
  the hidden draw, and keeps an all-zero draw exactly zero so no absent animal
  is invented." Sightings clamp the noise multiplier to 0.5–2; records older
  than `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (30) are stale.
- `lat.md/precision-agronomy.md#Vertebrate pests`: the observation tail
  publishes each scouted field's noisy pressure with age and stale flag as an
  advisory projection (`settlementInput: false`); a stale sighting reports
  `null` pressure rather than stale numbers.

## Code path verified (live-caller chain)

- `scout_wildlife` (`src/farmbench/tools/registry/wildlife.ts:31`)
  → `wildlifeObservation` (`src/farmbench/engine/wildlife.ts:278`)
  → `recordWildlifeObservation` (`:862`) → ledger post + `field.wildlife`.
  The tool hardcodes `noiseMultiplier = 1` and ignores caller-supplied values.
- `get_wildlife_status` (`tools/registry/wildlife.ts:183`)
  → `observedWildlifePressureStatus` (`engine/wildlife.ts:677`)
  and `freshWildlifeObservation` (`:624`).
- Observation tail: `src/farmbench/engine/observe-alerts.ts:4450-4590`
  builds `wildlifeObservation` from `observedWildlifePressureStatus` and
  `freshWildlifeObservation` only.

## What works (seed 1 evidence, `probes/probe-02-noise-hidden.seed1.out`)

- Bounded noise: scanning days 100–300 on a corn field (456 non-zero truth
  samples) the maximum absolute noise is exactly `0.25` (the published
  `(raw-0.5)*0.5` band at `noiseMultiplier = 1`), observations stay in `[0,1]`,
  and zero-truth species remain exactly 0 (`zeroTruthAlwaysZero: true`).
- The observation differs from the truth: 450/456 non-zero samples differ;
  day 110 truth `{deer 0.22, goose 0.22, crow 0.06, vole 0.22}` is observed as
  `{deer 0.01, goose 0.3, crow 0.03, vole 0.2}`.
- Dispatcher: `scout_wildlife` returns `code: OK`, `costCents: 2500`
  (1,500¢ call-out + 25¢/acre × 40 ac), records the noisy values, activates the
  seam (`damageModelActivated: true`), and `get_wildlife_status` reports
  `observedPressure: 0.3` (the noisy max), `observationAgeDays: 0`,
  `staleObservation: false`, `lastObservation` = the noisy values. The hidden
  day-110 draw does not appear in the status payload.
- Freshness: at 35 days the status returns `observedPressure: null`,
  `staleObservation: true`, `lastObservation: null`, and the observation tail
  nulls every species pressure (`probes/probe-07-observation-surface.seed1.out`).

## What is broken or missing

- Noise is drawn per species from the same `wildlife` stream with independent
  `uniform` calls, so the noise is independent across species and days — fine.
- No sighting surfaces through `get_scouting_history` (that tool only reads
  `field.scoutingHistory` and `extendedSystems.information.scoutingHistory`;
  wildlife records live in `field.wildlife.observations`). See F-04 in
  [findings-and-fixes.md](findings-and-fixes.md).
- `scout_wildlife` charges cash but no owner hours, unlike `scout_field_visit`
  (`0.75` h for 40 ac). See F-05.

## Fixes

- Add a `wildlife` section (or the latest `field.wildlife.observations` entries)
  to `get_scouting_history`, or document that wildlife sightings are only
  readable through `get_wildlife_status` / the observation tail.
- Charge `scoutingOwnerHours(field.acres)` in `scout_wildlife` if wildlife
  scouting is meant to share the visitor-hours contract.
