# Upkeep debt

Checks neglected-asset debt points/haircuts accrue and reach NAV as documented.

## Documented intent
- `lat.md/machinery-labor.md#Upkeep` / `lat.md/finance.md`: deferred upkeep accrues debt points and a haircut.

## Current source
- `assetDebtHaircutPct` is exported but has **no caller in `engine/scoring.ts#scoreFarmRun`**; references are exports/API barrel only. `[source-verified]` (`engine/upkeep.ts:265`; grep of `src/` shows only `api-manifest.json`, `public/engine-finance.ts`, `public/engine.ts`).
- `upkeepReserveNight` posts the ordinary 5%/365 reserve on every ruleset but gates deferred-upkeep accrual on `runConfig.rulesetId === 'realism_v1'`. `[source-verified]` (`finance/obligations-night.ts:496–543`).

## Finding
- **NP-2 (still open, Medium):** a `standard` no-op accrues no deferred debt and the documented haircut cannot fire in scoring. `[source-verified]`.

## Verdict
Ordinary upkeep reserve: **pass**. Deferred debt → NAV: **gap** (realism-only / uncalled).
