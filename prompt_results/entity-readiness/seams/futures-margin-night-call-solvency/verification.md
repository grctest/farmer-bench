# Verification record: futures margin → Night call → solvency

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/market-system.ts` (`futuresSettlementEntries` `:1187`; `futuresMaintenanceFloorCents` `:1238`; `FUTURES_MARGIN_CURE_DAYS` `:1250`; `FUTURES_MARGIN_ENABLING_TOOL` `:1251`; `depositFuturesMargin` `:1255`; `enforceFuturesMaintenance` `:1348-1443`; `futuresMarginAssetCents` `:1478`; `futuresMarkOf` `:1850`; `futuresPositionMarks` `:1877`; `nightlyPositionMarks` `:1954`; `markFuturesToMarket` `:1970`; `settleExpiredFutures` `:2000`)
- `src/farmbench/engine/observe-views.ts:1360-1412`
- `src/farmbench/engine/scoring.ts:817`, `:853`, `:905`, `:964-987`
- `src/farmbench/tools/registry/markets.ts:1355`

## Limits

- No 365-day run proves repeatability or economics.
- The year-boundary and recovery defects were derived from source, not exercised.
