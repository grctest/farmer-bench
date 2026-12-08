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

## Enhancement pass

Re-verified against the current tree (read/grep/glob only; runtime not re-probed).

- Confirmed: ZR-01 (`qDayForCell` still has no caller and its equal-weight default differs from
  `DEFAULT_SENSITIVITIES`), ZR-02 (`lastStats` is still a module-global with no world scope).
- New: NEW-01 - `rollupZoneScalars` normalizes per-operation progress over participating
  zones only, so a small worked zone can report 100% for the field.
- Not re-verified: numeric equality of `qDay` between a seeded run and its replay.

Queries used: `qDayForCell|qDayRollup|rollupZoneScalars|zoneCropValues|cachedZoneMean|lastGridTickStats`
over `src/`; `DEFAULT_SENSITIVITIES|closeDayCell` over `engine/spatial`; `zoneCropValues|gridQualityFactorFor|sprayDeposit`
over `engine`; plus reads of `field-zones.ts:240-568`, `spatial/grid-tick.ts:240-1010`,
`realism/zone-nav.ts` and `engine/scoring.ts` (cropAssetValues).

Evidence summary: source-verified 3 (2 confirmed + 1 new), committed-artifact 0,
runtime-probed 0, historical 0.
