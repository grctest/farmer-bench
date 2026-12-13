# Verification - tile drainage system

## Fixed evidence setup
- Seed: 42
- Ruleset: current (standard)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** - no dispatcher probe was authorized, no
  `bun test`, no full check chain, no live model provider.

## Read first
All non-test `lat.md/*.md` (notably `land-water.md`, `catalog-domains.md`,
`weather.md`, `crops.md`, `information-programs.md`, `scoring.md`,
`finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
`invariants.md`), plus root `README.md` and `CHANGELOG.md`.

## Verified from source
- `DEFAULT_TILE_SYSTEM` 15/1.1/12/95,000 and `TILE_DESIGN_BOUNDS`
  (`engine/tile-drainage.ts:70-92`), `validateTileSystem` (`:95-141`).
- Install path `install_tile` (`tools/registry/field-work.ts:1381-1488`):
  frozen-ground/already-tiled/cash rejections before one structures/cash posting.
- `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185-203`) blowout
  x0.15, blocked x0.25; `tileDrainageForSoilWater` (`:229-243`) is the Night
  soil-water seam; `tileReopensField` (`:387-426`) requires soil >= 2 C.
- `drainedWaterloggingFactor` (`:293-331`), `drainageTrafficabilityGain`
  (`:368-385`), persisted gain (`automation.ts:308-345`).
- `decayTileCondition` 0.015/yr floor 0.35 (`:602-616`), maintenance 250 c/ac and
  1,200 c/ac waterway (`:661-673`) posted day 1 (`automation.ts:345-380`).
- Seeded blowout (`agronomy-field-weather.ts:182-197`), 8% repair
  (`tile-drainage.ts:559-570`), repairs via `repair_tile` and construct orders.
- Waterway sediment capped 5,000 (`tile-drainage.ts:618-641`), live callers
  `agronomy.ts:1490` and `tools/registry/observability.ts:2479`.

## Could not verify
- Realized yield or economic effect of drainage/trafficability (needs a run).
- Dispatcher success of each tool path (no runtime probe).
- mm-level irrigation/drainage interaction magnitude.

## Commands
`grep -rn "<symbol>" src/farmbench --include=*.ts` for each helper; direct reads
of `engine/tile-drainage.ts`, `engine/automation.ts`,
`engine/agronomy-field-weather.ts`, `engine/agronomy.ts`,
`engine/crop-interventions.ts`, `tools/registry/{field-work,infrastructure,water-operations,water}.ts`,
`engine/scoring.ts`, `engine/scoring-nav-helpers.ts`,
`engine/state/invariants-extra.ts`.

## Evidence classes
source-verified: all findings and stage claims. committed-artifact: none.
runtime-probed: none. historical: none relied on.
