# Verification

## Evidence classes

- **source-verified** — file and symbol inspected in the current tree with live-caller
  sweep (`rg` over `src/farmbench/`).
- **runtime-probed** — fixed-seed dispatcher invocation through
  `src/farmbench/runner/dispatcher.ts` (`createRun` + `createSession` + `invokeTool`).

## Source anchors checked

| Anchor | Result |
|---|---|
| `src/farmbench/engine/direct-channels.ts#directSalePriceCents` | live caller `sell_direct` |
| `src/farmbench/engine/direct-channels.ts#directPremiumPct` | live callers `directSalePriceCents`, `quotes.ts`, observation |
| `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | live callers `sell_direct`, `logistics.ts`, observation |
| `src/farmbench/engine/direct-channels.ts#directLabourCostCents` | two `sell_direct` callers |
| `src/farmbench/engine/direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` | `directLabourCostCents` default, `automation.ts`, `diversified-enterprises.ts` |
| `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` | one caller `sell_direct:1013` |
| `src/farmbench/engine/direct-channels.ts#directStandingDelta` | two `sell_direct` callers |
| `src/farmbench/engine/direct-channels.ts#clampStanding` | `sell_direct`, `markets-tool-sell-spot`, `buyer-standing`, `community` |
| `src/farmbench/engine/direct-channels.ts#channelPremiumPct` | `sell_direct`, `quotes.ts`, observation |
| `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade` | `sell_direct:713`, `observation.ts:984` |
| `src/farmbench/engine/direct-channels.ts#directSalesCounterKey` | `sell_direct:1001`, `quotes.ts:323`, observation |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | installed at `registry.ts:173`, routes `sell_direct` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | live settlement authority called by `sell_direct` |
| `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` | `sell_direct` ignored-arg gate |
| `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal` | **zero callers (F7)** |
| `src/farmbench/catalog/data/markets/markets.json` | `florist_direct` + `flower_cull` present, bunch units, grades |

## Fixed-seed probes

- Probe source: `probes/probe-florist-direct.seed1.ts`
- Seed 1 output: `probes/probe-florist-direct.seed1.output.jsonl`
- Seed 2 output: `probes/probe-florist-direct.seed2.output.jsonl`

Both seeds produce the same settlement direction; only the seeded florist demand cap
differs (`249` vs `211`), confirming seed sensitivity without changing the verdict.

## Not verified

- The full 365-day season loop (F8). The daily mechanics are proven; the season-level
  cash/NAV/standing trajectory was not run due to the probe time cap.
