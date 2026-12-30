# 02 — Tool exposure

**Stage question:** is `sell_spot` registered, routed by the dispatcher and
callable from a fixed-seed run?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-anti-mint-loop.ts`, `--seed 1`)

## What works

- Registered: `sellSpotToolEntries` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:119`)
  declares `sell_spot` at `order: 22`, `domain: 'markets'`, `action: 'sell_spot'`,
  `phase: 'E'`, `acceptsDryRun: true`. It is spread into `marketsToolEntries`
  (`src/farmbench/tools/registry/markets.ts:378`), which is spread into the
  public registry (`src/farmbench/tools/registry.ts:170`).
- Dispatcher exposure: `listTools()` returns 526 tools on a seed-1 process and
  **includes `sell_spot`** (`TOOL_EXPOSURE.registered === true`).
- Callable: the fixed-seed dispatcher probe invokes `sell_spot` through
  `invokeTool` and gets `code: "OK"` on a valid lot (`ENGINE_QUOTE_SALE`), and
  the input/validation schemas are generated with the crop alias `anyOf`
  (`crop` | `cropId` | `crop_id`).
- The description tells the agent what the tool is: "Sell at the engine-controlled
  elevator spot quote; crop-specific drying fees and scale shrink may apply, and
  severe moisture may be rejected."

## What is broken

### T-1 — a near-universal input schema makes the contract noisy but not unsafe (Info)

`sell_spot.inputSchema` publishes 403 properties and
`validationInputSchema` publishes 2,005, including dozens of price-like keys
(`priceCents`, `unitPriceCents`, `priceCentsPerBu`, `priceCentsPerKg`,
`priceCentsPerLb`, `salePriceCents`, …). The tool handler rejects only the
subset in `IGNORED_SALE_PRICE_ARGS` (see
[03-parameter-rejection.md](03-parameter-rejection.md)). This is a
discoverability hazard (an agent may believe a price field is accepted) and the
root of F-03, not a mint: every accepted alias settled at the same 460 c/bu
quote.

### T-2 — the `sell_spot` symbol is not exported (Info)

The prompt cites `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot`.
The tool entry is an inline `tool.name: 'sell_spot'` inside the exported
`sellSpotToolEntries` array; there is no exported `sell_spot` symbol in that
module. The anchor "resolves" to the tool-name string, and the entry is
reachable (see above), so this is a citation nit rather than a wiring gap.

## Bottom line

`sell_spot` is genuinely exposed on the public tool surface and reachable from
the dispatcher on seed 1.

