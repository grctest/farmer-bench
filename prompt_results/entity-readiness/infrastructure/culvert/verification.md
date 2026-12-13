# Verification - culvert infrastructure asset

## Fixed evidence setup
- Seed: 42, current ruleset, "standard diversified farm", 365 days
- Runtime: **not re-probed** - no dispatcher probe, no `bun test`, no full
  check chain, no live model provider.

## Read first
All non-test `lat.md/*.md` (especially `land-water.md`, `scoring.md`,
`finance-night.md`, `environmental-systems.md`, `machinery-labor.md`,
`tool-catalog.md`, `state-model.md`, `invariants.md`, `simulation.md`) plus
`README.md` and `CHANGELOG.md`.

## Verified from source
- `culvert` in `INFRASTRUCTURE_ASSET_KINDS`
  (`engine/infrastructure-assets.ts:161-175`); due day 120, registration
  100,000 c (`engine/infrastructure-service.ts:47-94`).
- Registration tool charges once and ignores caller due/condition/repair
  (`tools/registry/infrastructure.ts:135-235`).
- Inspection risk and seeded draw (`infrastructure-assets.ts:902-946`); Night
  failure, -15 condition and notices with enabling tools (`:3217-3400`).
- Field blocking (`:1249-1261`; `engine/scheduler/index.ts:959-985`); drainage
  service floor 0.55 (`infrastructure-service.ts:161-229`) consumed by
  `engine/tile-drainage.ts:185-203`.
- Repair via cash/construct (`tools/registry/infrastructure.ts:291-380`;
  `infrastructure-assets.ts:996-1151`).
- Storm cap 40 / flood cap 15 (`infrastructure-assets.ts:122-128`,
  `:1308-1465`, `:1752-1960`).
- NAV (`engine/scoring-nav-helpers.ts:35-48`, `engine/scoring.ts:818-834`).

## Could not verify
- Dispatcher success of each action (no runtime probe).
- Realized economic benefit of the drainage service.

## Commands
`grep -rn "<symbol>" src/farmbench --include=*.ts`; direct reads of
`engine/infrastructure-assets.ts`, `engine/infrastructure-service.ts`,
`engine/tile-drainage.ts`, `engine/scheduler/index.ts`, `engine/housing.ts`,
`engine/scoring.ts`, `engine/scoring-nav-helpers.ts`,
`tools/registry/infrastructure.ts`, `engine/state/invariants-extra.ts`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none.
runtime-probed: none. historical: none relied on.
