# Verification - ditch infrastructure asset

## Fixed evidence setup
- Seed: 42
- Ruleset: current (standard)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** - no dispatcher probe authorized, no `bun test`,
  no full check chain, no live model provider.

## Read first
All non-test `lat.md/*.md` (notably `land-water.md`, `scoring.md`,
`finance-night.md`, `environmental-systems.md`, `machinery-labor.md`,
`tool-catalog.md`, `state-model.md`, `invariants.md`, `simulation.md`) plus root
`README.md` and `CHANGELOG.md`.

## Verified from source
- `INFRASTRUCTURE_ASSET_KINDS` includes `ditch`
  (`engine/infrastructure-assets.ts:161-175`); due day 90 and registration
  100,000 c (`engine/infrastructure-service.ts:47-94`).
- `register_infrastructure_asset` charges once and ignores caller due day,
  condition and repair cost (`tools/registry/infrastructure.ts:135-235`).
- Inspection risk and seeded draw (`infrastructure-assets.ts:902-946`); Night
  failure risk, -15 condition, due/failure notices with enabling tools
  (`:3217-3400`).
- Field blocking (`:1249-1261`; `engine/scheduler/index.ts:959-985`) and
  drainage service derate 0.45 (`infrastructure-service.ts:161-229` ->
  `engine/tile-drainage.ts:185-203`).
- Repair via cash or a bound construct order
  (`tools/registry/infrastructure.ts:291-380`;
  `infrastructure-assets.ts:996-1151`).
- Storm cap 40 / flood cap 15 (`infrastructure-assets.ts:122-128`,
  `:1308-1465`, `:1752-1960`); flood protection tool admits asset ids
  (`tools/registry/infrastructure.ts:818-905`).
- NAV (`engine/scoring-nav-helpers.ts:35-48`, `engine/scoring.ts:818-834`).

## Could not verify
- Dispatcher success of each action (no runtime probe).
- Realized economic benefit of drainage service or avoided field blockage.

## Commands
`grep -rn "<symbol>" src/farmbench --include=*.ts` per helper; direct reads of
`engine/infrastructure-assets.ts`, `engine/infrastructure-service.ts`,
`engine/tile-drainage.ts`, `engine/scheduler/index.ts`, `engine/housing.ts`,
`engine/scoring.ts`, `engine/scoring-nav-helpers.ts`,
`tools/registry/infrastructure.ts`, `engine/state/invariants-extra.ts`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none.
runtime-probed: none. historical: none relied on.
