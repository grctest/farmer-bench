# Verification

## What was verified

- `qDayRollup` is acreage-weighted across zones and is called from the Night tick
  (`grid-tick.ts:996`).
- `rollupZoneScalars` is acreage-weighted and served by `get_zones`.
- `zoneCropValues` feeds NAV through `cropAssetValues`.
- `gridQualityFactorFor` is consumed by harvest/completion and zoned NAV.
- `createRollupCache` is memo-only (a hit returns the same value `zoneMean` would compute).

## What was not verified

- No runtime dispatch or 365-day seeded season was run: **runtime not re-probed**. The brief
  forbids `bun test`, the check chain, model providers and the lat CLI, and no dispatcher
  probe was authorized.
- Numeric equality of `qDay` between a seeded uninterrupted run and a replay was not measured.

## Queries used

- `rg "qDayForCell|qDayRollup|rollupZoneScalars|zoneCropValues|createRollupCache|cachedZoneMean|cachedFieldRollup|scoreFarmRun|buildObservation" src/farmbench`
- `rg "gridQualityFactorFor|closeNightChunks|gridQuality|qDayByZone|qDay" src/farmbench/engine/spatial/grid-tick.ts`
- `rg "describeFieldZones|rollupZoneScalars|zoneCropValues" src/farmbench`
- `rg "qDayForCell" src/farmbench` → one match (definition)

## Evidence summary

- source-verified: 6
- committed-artifact: 0
- runtime-probed: 0
- historical: 0

## Fixed setup

seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm",
horizon 365 days. The prompt suggested `--seed 1`; no probe was run under either seed.
