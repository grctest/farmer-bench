# Verification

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

