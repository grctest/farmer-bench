# Verification - rabbit

## Fixed setup

- Seed: `42`
- Ruleset: `realism_v1` (the only ruleset; grid/zones on - `src/farmbench/engine/run-config.ts:241-242`)
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No dispatcher probe was authorized; no
  `bun test`, no full check chain, no live provider, no `lat` CLI (not installed).

## What was verified (source-verified)

- `WILDLIFE_PROFILES.rabbit` exists with peak 60, spread 110, vulnerable 0-90, 0.035 damage.
- `wildlifePressure` draws from the `wildlife` stream and applies a triangular band.
- `economicThresholdForSpecies` is the single threshold authority and gates damage and
  install payback.
- `wildlifeFieldFactor` is the `wildlifeFactor` argument of `fieldPestQuality` and reaches
  `cumulativeQuality` -> harvest yield and standing-crop NAV.
- `installWildlifeControl` charges a balanced ledger entry, enforces duplicate/cap/cash
  before posting, and its record is read by the same damage math.
- `controlEfficacy` decays with habituation and expires; the only rabbit control is
  `repellent` (30 days, 0.38 efficacy, 0.009/day habituation).
- Sightings are capped at 12 and 30 days; alerts and night complaints are wired.
- `field.wildlife` is a canonical persisted member validated by invariants.
- Year-boundary age/elapsed math uses absolute days.

## What could not be verified

- Whether a fixed-seed 365-day run reaches terminal state (needs the harness).
- Actual profit from rabbit control (needs a dispatcher probe).
- Whether the generated JSON fallback table admits `controlId` for
  `install_wildlife_control`: the minified `input-schema-fallbacks.json` line exceeds
  the reader limit, so only the missing required-arg declaration is asserted.
- Any runtime claim about dispatcher success.

## Queries used (ripgrep patterns via the grep tool, and direct reads)

- `wildlifeFieldFactor|economicThresholdPressure|fieldPestQuality`
- `scout_wildlife|install_wildlife_control|get_wildlife_status`
- `wildlifeAlerts`, `record_wildlife_observation`, `crop_protection`
- `wildlife` scoped to `tick.ts`, `observe.ts`, `invariants.ts`, `scoring.ts`
- `gridQuality|qDayByZone|fieldQDay`
- Direct reads: `engine/wildlife.ts`, `tools/registry/wildlife.ts`, `engine/agronomy.ts`
  (980-1071, 1600-1679, 1990-2026), `engine/pests.ts` (980-1059),
  `engine/phenology.ts` (720-778, 940-976), `engine/spatial/grid-tick.ts`
  (640-1008, 1080-1209), `engine/crop-completion.ts` (1400-1431),
  `engine/crop-completion-harvest.ts` (415-447), `engine/scoring.ts` (1185-1220),
  `engine/community.ts` (1067-1111, 1268-1300), `engine/state/field-state.ts`
  (210-224, 340-365), `engine/state/invariants-extra.ts` (500-551),
  `tools/registry.ts` (120-232, 276-390, 560-771), `tools/tool-codes.ts`,
  `tools/registry/schema-extras.ts`, `tools/input-schema-fallbacks.ts` (1-140, 770-1005),
  `runner/dispatcher.ts` (470-529, 890-1109, 1110-1237, 1239-1520),
  `runner/tool-validation.ts` (90-163), `tools/dry-run.ts`,
  `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/architecture.md`.

## Evidence-class summary

| Class | Count of material claims |
|---|---|
| source-verified | All stage-gate claims and all 9 findings |
| committed-artifact | 0 (not used to establish current status) |
| runtime-probed | 0 |
| historical | 0 (prior findings were not assumed resolved; source was re-read) |

Source-derived arithmetic can show the band/peak relationship and the payback
saturation; it cannot show that a dispatcher call succeeds.
