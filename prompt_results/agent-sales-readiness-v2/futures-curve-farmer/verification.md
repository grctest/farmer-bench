# Verification

## Current verification (2026-12-31)

Commands run after implementing F-01..F-06:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-futures-curve.test.ts tests/unit/engine/enh-futures-roll.test.ts tests/unit/engine/enh-futures-mark.test.ts tests/unit/engine/enh-futures-settlement-integrity.test.ts tests/unit/engine/enh-futures-fees.test.ts` | **12 pass, 0 fail**, 641 expect() calls |
| `bun test tests/unit/engine/sales-readiness-futures-curve.test.ts` | **8 pass, 0 fail** (F-01..F-06 regressions) |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 16 pass, 2 fail (pre-existing unrelated failures in `grain lots ...` and `parked limit orders ...`; the new observation cases and budget test pass) |
| `bun prompt_results/agent-sales-readiness-v2/futures-curve-farmer/probes/probe-futures-curve-v2-short.seed1.ts` | **exit 0**; curve three rows, price echo, deferred fee 458 vs near 235, forward roll `spreadSettled:false`, observation `futuresCurve` + `marketPositions`, day-300 `deliveryYearIndex:1`, ledger balanced |
| `bun prompt_results/agent-sales-readiness-v2/futures-curve-farmer/probes/probe-futures-curve-yearwrap.seed1.ts` | **exit 0**; day-300 d30 row reports `deliveryYearIndex:1`, `daysToExpiry:95`, quote 468 matching the buy |
| `bunx biome check --write <13 touched ts files>` | passed; 2 files formatted, remaining warnings pre-existing |
| `lat check` | 300 pre-existing errors; no error in the edited `lat.md/events-markets.md` or `lat.md/marketing-channels.md`; the new test's @lat link was removed |
| `bunx tsc --noEmit` | timed out at 180 s (environment-limited) |

Original long probe limitation: `probe-futures-curve.seed1.ts` now halts at
`endPhase` with a partial system set (`tick systems must supply an expected
system set`) and then a supply-shock invariant during the fast 180-day advance,
both unrelated to futures pricing. The short probe drives the same public
dispatcher stages without that clock advance.

## Original verification (2026-12-28)

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus
fixed-seed dispatcher probes.

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | anchors, callers, schema generation, docs |
| `runtime-dispatcher-probed` | seed 1 tool calls, 365-day season, year wrap |
| `test-verified` | existing futures unit suite (12 pass / 0 fail) |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller chain / note |
|---|---|---|---|---|
| `src/farmbench/tools/registry/markets.ts#buy_futures` | yes | yes (tool name) | no (handler in tool entry) | registered in `marketsToolEntries` → `TOOL_REGISTRY` |
| `src/farmbench/engine/markets.ts#FuturesPosition` | yes | yes | yes | written in `buy_futures`/`roll_futures`, read in settlement |
| `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` | yes | yes | yes | forward-family callers only (not futures) |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes | yes | `close_position`, `settleExpiredFutures`, `enforceFuturesMaintenance`, `roll_futures` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatched by `get_observation` |
| `src/farmbench/engine/markets.ts#futuresQuoteCents` | yes | yes | yes | `get_futures_curve`, `buy_futures`, `roll_futures`, `futuresMarkPriceCents` |
| `src/farmbench/engine/markets.ts#futuresMarkPriceCents` | yes | yes | yes | `close_position`, `get_futures_positions`, `settleExpiredFutures`, `markFuturesOf` |
| `src/farmbench/tools/registry/quotes.ts#getFuturesCurve` | yes | yes | no (handler) | tool `get_futures_curve` in `quotesToolEntries` |
| `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` | yes | yes | no (handler) | tool `roll_futures` in `advancedSystemsToolEntries` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | used by `TOOL_REGISTRY` schema builder |

## Source files cited

- `src/farmbench/engine/markets.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-views-slices.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` (+ `.json`)
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/scoring.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/validity.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/events-markets.md` | yes |

## Runtime probes

| Probe | Seed | Result |
|---|---|---|
| `probes/probe-futures-curve.seed1.ts` | `1` | 365-day season, curve/quotes/buy/roll/close/expiry/observation, ledger balanced |
| `probes/probe-futures-curve-yearwrap.seed1.ts` | `1` | day-300 d30 quote 468, buy stores `expiryYearIndex: 1` |

Captured outputs live beside the probe sources
(`probe-futures-curve.seed1.out`, `probe-futures-curve-yearwrap.seed1.out`).

## Existing test suite

`bun test tests/unit/engine/enh-futures-curve.test.ts
tests/unit/engine/enh-futures-roll.test.ts
tests/unit/engine/enh-futures-mark.test.ts
tests/unit/engine/enh-futures-settlement-integrity.test.ts
tests/unit/engine/enh-futures-fees.test.ts`

Result: **12 pass, 0 fail, 637 expect() calls, 5 files.**

## Summary

- Anchors checked: 10
- Missing anchors: 0
- `CONTRACT_FEE_BANDS` futures callers: 0 (expected — forward-family only, see F-03)
- `FUTURES_CONVERGENCE_DAYS` live callers: 0 (documented compatibility constant, see F-07)
- Seed-1 probe: ledger balanced, curve present, expiry settlement reached
- No source, test, catalog, config or `lat.md` files modified

