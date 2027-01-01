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

- The full 365-day season loop (F8) was attempted and exceeds the environment's probe
  budget (365 days × ~0.15 s plus periodic ~15 s days > 300 s); the task instructions
  also forbid 365-day sweeps. A 30-day short-form season probe
  (`probes/probe-florist-season.seed1.ts 1 30`) completed and is recorded below.

## Post-implementation verification (2026-12-31)

Commands run and results:

| Command | Result |
|---|---|
| `bun run prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer/probes/probe-florist-direct.seed1.ts 1` | pass — sale 709 c, nextStanding 52, soldToday 100, cull refusal `cashDelta: 0` + `suggestedChannel`, `settle_florist_demand` 709 c/6000 labour, flower budget labour 15000 |
| `bun run prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer/probes/probe-florist-season.seed1.ts 1 30` | pass — 30/30 sales OK, standing 50→100, revenue 2,340,400 c, labour 180,000 c, cash +1,212,889 c |
| `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts tests/unit/agent-sales-readiness-v2-direct-channel.test.ts` | 13 pass / 0 fail |
| `bun test tests/flower-demand.test.ts` | 5 pass / 0 fail |
| `bun test --preload ./src/farmbench/engine/animal-enterprises.ts tests/flower-cooler.test.ts` | 11 pass / 0 fail |
| `bun test --preload ./src/farmbench/engine/animal-enterprises.ts tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` | 22 pass / 0 fail |
| `bun test --preload ./src/farmbench/engine/animal-enterprises.ts tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` | 30 pass / 0 fail |
| `bunx biome check <touched files>` | no errors (8 pre-existing shadowing warnings) |

Note: `tests/flower-cooler.test.ts` and several engine test files need the preload
because of a pre-existing import cycle in `animal-enterprises.ts` ↔
`livestock-processing.ts` / `livestock-husbandry.ts` present in the shared tree; it is
outside this report's scope and was not modified.
