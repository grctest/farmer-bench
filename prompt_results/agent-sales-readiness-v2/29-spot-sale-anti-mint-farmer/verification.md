# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree for
`prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live `src/` callers |
|---|---|---|---|---|
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes | yes | 12 call sites |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | yes | yes | yes | quote + settle paths |
| `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` | yes | yes | yes | `sell_spot`, fallbacks |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes | tool entry (`name: 'sell_spot'`), not an exported symbol | n/a | registered via `sellSpotToolEntries` → `marketsToolEntries` → `registry.ts` |
| `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` | yes | yes | yes | **0** (unit test only: `tests/unit/engine/p2-observation-market-paths.test.ts:11,52,68,70`) |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS` | yes | yes | yes | `sellLivestockProduct` (line 529) |
| `src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents` | yes | yes | yes | 3 (`sell_spot`, product sale, limit fill) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation tool |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | yes | `buildObservation` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | yes | yes | dispatcher validation |

## lat.md references

Read and resolved:

- `lat.md/events-markets.md#Markets and prices`
- `lat.md/marketing-channels.md` (spot/direct/advice spot sections)
- `lat.md/compliance-trade.md`
- Supporting: `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/state-model.md`, `lat.md/invariants.md`

## Runtime probes (`--seed 1`)

All probes drive the real public dispatcher
(`createRun` → `createSession` → `invokeTool`) with synchronous phase ticks.

| Probe | Command | Key observations |
|---|---|---|
| `run/probe-anti-mint-loop.ts` | `bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-anti-mint-loop.ts` | tool registered; priceCents/price/priceCentsPerUnit rejected; unitPriceCents accepted; clean sale cashDelta 1,131,898; sellSpotLot clamp 9,999→460; livestock price alias rejected |
| `run/probe-orientation.ts` | `bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-orientation.ts` | fresh sales slice has 1 saleableLots row; corn-only shows 460c quote/grade/enablingTool; two-lot state hides corn |
| `run/probe-season.ts` | `bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-season.ts` | 365-day seed-1 season from day 110 (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md)) |

Outputs are saved beside each probe as `*.output.txt`.

## Summary

- Anchors checked: 6 focus anchors + supporting files; 0 missing.
- Zero-caller anchors: 1 (`counterpartySalePriceCents`).
- Unexported anchor: 1 (`sell_spot` is a tool-name entry, not an export).
- lat.md references unresolved: 0.
- Runtime probes executed: 3 (all fixed seed 1).


## Implementation verification (2026-12-31)

Re-checked against the live tree after the later 2026-12-30 changes.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-spot-anti-mint.test.ts` | PASS — 7 tests, 0 fail |
| `bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-orientation.ts` | PASS — `TWO_LOTS` returns 4 lots, `cornVisible: true`, `salesChars: 9894`; `buyerStanding` and `get_market_standing.buyers` present |
| `bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-anti-mint-loop.ts` | PASS — `PRICE_REJECTION` rejects `priceCents`/`price`/`priceCentsPerUnit` with `CALLER_PRICING_IGNORED` + `enablingTool`; `ENGINE_QUOTE_SALE` reconciles; `SELL_SPOT_LOT_CLAMP` 9,999 → 460; `COUNTERPARTY_HELPER` 461 === quote 461 |
| `bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-season-early.ts` | ENVIRONMENT-LIMITED — killed per operator instruction (slow full-season tick loop). Partial: `plant:OK@100`, `mature@206:gdd=1193/1250`; activation then returned `MACHINE_OUT_OF_SERVICE` (combine grounded < 40%) |
| `bunx biome check src/farmbench/tools/registry/markets-tool-sell-spot.ts` | PASS — 0 errors for the touched file (one pre-existing warning at line 1159) |

### Current-tree facts that moved since the 2026-12-29 audit

- **F-01:** `counterpartySalePriceCents` now has a live caller
  (`markets-tool-sell-spot.ts` `standingQuote`).
- **F-02:** `SALES_SLICE_CHAR_BUDGET` is 10,000; `saleableLotsDropped` and
  `inventoryLookupTool` are published; the harvested corn lot sorts first and is
  visible.
- **F-03 / F-07:** the sell_spot schema is 429 properties with no price aliases;
  all price aliases are refused at validation or by the handler.
- **F-05:** `sales.buyerStanding` is seeded with the counterparty table and
  `get_market_standing` publishes a per-buyer `buyers` map.
- **F-08:** the 2026-12-30 `field-microclimate-farmer` fix gives seed-1 `F-001`
  the `low-frost-pocket` profile, so full-season `corn` peaks at 1345 GDD vs the
  1353.75 maturity threshold; `corn_early` matures at day 206. The harvest work
  order itself completes in one tick once the stand is mature and the combine is
  not grounded (the combine also needs `repair_machine` once condition < 40%).
