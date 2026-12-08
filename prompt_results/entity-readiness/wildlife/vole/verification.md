# Verification - vole

## Fixed setup

- Seed: `42`
- Ruleset: `realism_v1` (the only ruleset; grid/zones on - `src/farmbench/engine/run-config.ts:241-242`)
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime behaviour: **not re-probed**. No dispatcher probe was authorized; no
  `bun test`, no full check chain, no live provider, no `lat` CLI (not installed).

## What was verified (source-verified)

- `WILDLIFE_PROFILES.vole` exists with peak 30, spread 120, vulnerable 0-365, 0.05 damage.
- `wildlifePressure` draws from the `wildlife` stream and applies a triangular seasonal band.
- `economicThresholdForSpecies` is the single threshold authority and gates both damage
  and install payback.
- `wildlifeFieldFactor` is passed as the `wildlifeFactor` argument of `fieldPestQuality`
  and reaches `cumulativeQuality` -> harvest yield and standing-crop NAV.
- `installWildlifeControl` charges a balanced ledger entry, enforces duplicate/cap/cash
  before posting, and stores a record read by the same damage math.
- `controlEfficacy` decays with habituation and expires at persistence.
- Sightings are capped at 12 and 30 days; alerts and night complaints are wired.
- `field.wildlife` is a canonical persisted member validated by invariants.
- Year-boundary age/elapsed math uses absolute days.

## What could not be verified

- Whether a fixed-seed 365-day run reaches terminal state (needs the harness).
- Actual profit from vole control (needs a dispatcher probe).
- Whether the generated JSON fallback table already admits `controlId` for
  `install_wildlife_control`: the minified `input-schema-fallbacks.json` line exceeds the
  reader limit, so only the missing required-arg declaration is asserted, not schema
  admission of `controlId`.
- Any runtime claim about dispatcher success; source cannot prove a dispatcher path succeeds.

## Queries used (ripgrep patterns via the grep tool, and direct reads)

- `wildlifeFieldFactor|economicThresholdPressure|fieldPestQuality`
- `scout_wildlife|install_wildlife_control|get_wildlife_status`
- `wildlifeAlerts`
- `record_wildlife_observation`
- `wildlife` scoped to `tick.ts`, `observe.ts`, `invariants.ts`, `scoring.ts`
- `crop_protection`, `gridQuality|qDayByZone|fieldQDay`
- Direct reads: `engine/wildlife.ts`, `tools/registry/wildlife.ts`, `engine/agronomy.ts`
  (984-1071, 1600-1679, 1990-2026), `engine/pests.ts` (980-1059), `engine/phenology.ts`
  (720-778, 940-976), `engine/spatial/grid-tick.ts` (640-1008, 1080-1209),
  `engine/crop-completion.ts` (1400-1431), `engine/crop-completion-harvest.ts` (415-447),
  `engine/scoring.ts` (1185-1220), `engine/community.ts` (1067-1111, 1268-1300),
  `engine/state/field-state.ts` (210-224, 340-365), `engine/state/invariants-extra.ts`
  (500-551), `tools/registry.ts` (120-232, 276-390, 560-771),
  `tools/tool-codes.ts`, `tools/registry/schema-extras.ts`,
  `tools/input-schema-fallbacks.ts` (80-140, 770-1005),
  `runner/dispatcher.ts` (470-529, 890-1109, 1110-1237, 1239-1520),
  `runner/tool-validation.ts` (90-163), `tools/dry-run.ts`,
  `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/architecture.md`.

## Evidence-class summary

| Class | Count of material claims |
|---|---|
| source-verified | All stage-gate claims and all 9 findings |
| committed-artifact | 0 (not used to establish current status) |
| runtime-probed | 0 |
| historical | 0 (prior findings were not assumed resolved; current source was re-read) |

Source-derived arithmetic can show the seasonal band ends at day 149 and that the
payback term saturates; it cannot show that a dispatcher call succeeds.

## Enhancement pass

Re-verified source-first against the current tree with read/grep/glob only (no harness, no
dispatcher probe, no `bun test`, no lat CLI).

- Re-verified at current lines: WLD-VOLE-01, 02, 03, 04, 05, 06, 07, 08, 09. All nine original
  findings still reproduce; WLD-VOLE-03's saturation was extended to every species
  (`damage*exposure >= 3.0` for all five profiles).
- Invalidated: none.
- New: NEW-01 (crossfix aliases admitted by the schema but unread by the wildlife handlers).
- Stale references refreshed: `REQUIRED_TOOL_ARGS` moved from `tools/registry.ts:276-390` to
  `:446-560`; `availableToolsForState` is now at `tools/registry.ts:919-943`.
- Grep queries used: `REQUIRED_TOOL_ARGS|install_wildlife_control|scout_wildlife|get_wildlife_status`;
  `record_wildlife_observation|CROSSFIX_HANDLER_ARG_KEYS`;
  `wildlifeFieldFactor|fieldPestQuality|seasonQualityIndex`;
  `enforcePayback|enforce_payback|advisoryOnly|advisory_only`; `lastProgressHours`;
  `availableToolsForState`; `wildlifeAlerts`; `wildlife|complaint` in `community.ts`.
- Direct reads: `engine/wildlife.ts` (full), `tools/registry/wildlife.ts` (full),
  `tools/registry.ts:250-800`, `engine/agronomy.ts:960-1090,1590-1680`,
  `engine/phenology.ts:700-760,935-980`, `core/rng.ts`, `tools/input-schema-fallbacks.ts:1-330`.
- Evidence-class summary for this pass: source-verified all dispositions; committed-artifact 0;
  runtime-probed 0; historical 0.
