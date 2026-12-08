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

## Enhancement pass

- **Re-verified:** all 9 original findings plus the stage-gate claims against the current
  tree (no dispatcher probe; runtime still not re-probed).
- **Direct reads:** `src/farmbench/engine/wildlife.ts` (whole file),
  `src/farmbench/tools/registry/wildlife.ts` (whole file),
  `src/farmbench/engine/pests.ts:1000-1059`,
  `src/farmbench/engine/agronomy.ts:960-1071,1600-1689`,
  `src/farmbench/engine/phenology.ts:690-778,930-976`,
  `src/farmbench/engine/community.ts:1060-1111,1250-1315,1415-1474`,
  `src/farmbench/engine/state/invariants-extra.ts:510-551`,
  `src/farmbench/engine/state/field-state.ts:200-239`,
  `src/farmbench/engine/crop-completion-harvest.ts:1085-1134`,
  `src/farmbench/tools/registry.ts:260-399,440-619,735-789,905-943`,
  `src/farmbench/tools/registry/schema-extras.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts:80-121`.
- **Grep queries:** `wildlifeFieldFactor|fieldPestQuality`; `cumulativeQuality`;
  `record_wildlife_observation`; `REQUIRED_TOOL_ARGS|requiredToolArgs|required.*alternative`;
  `scout_field|scoutingOwnerHours|ownerHoursError`; `wildlife` in `lat.md/`.
- **Re-derived arithmetic:** `wildlifeExposureDaysForSpecies('rabbit') = min(120, 90) = 90`;
  band positive days 1-169 vs vulnerable window 0-90 (79-day mismatch);
  `maxLossPct = min(0.18, 0.035 x 90 = 3.15) = 0.18`, saturating at pressure 0.057;
  repellent threshold `900 / (100,000 x 0.18 x 0.38) = 0.1316`; net benefit at the cap
  5,940 c/acre; repellent efficacy at expiry `0.38 - 30 x 0.009 = 0.11`.
- **Evidence-class summary:** all re-checked claims remain source-verified;
  committed-artifact 0; runtime-probed 0; historical 0. `seasonQualityIndex`
  (`phenology.ts:943-976`) averages daily quality, which supports the payback-saturation
  finding but still cannot prove a dispatcher call succeeds.
- **Could not verify:** dispatcher success, a full 365-day fixed-seed run,
  second-season persistence or rabbit-control profitability - no probe was authorized;
  runtime not re-probed.
- **Stale references corrected:** `REQUIRED_TOOL_ARGS` moved from `registry.ts:276-390` to
  `:446-560` (WLD-RABBIT-04); all other cited symbols still exist.
- **New:** NEW-01 - rabbit band extends to day 169 while damage stops at day 90.
