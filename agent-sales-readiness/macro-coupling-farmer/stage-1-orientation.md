# Stage 1 — Orientation

The agent needs the commodity signal and the beta-adjusted input quote **together, before** it commits to a sale; otherwise "sell only when net of coupled inputs is positive" is not actionable. Commodity prices are exposed through read tools, but the adjusted input quote is not: the `Observation` view carries no price fields, the `get_input_market` tool named in project checklists has no handler, and the pass-through numbers are only echoed after a purchase. Orientation is therefore **partial**.

## What works

- Commodity prices are readable: `get_market_prices` (`src/farmbench/tools/registry/observe.ts:743,745`) and `get_market_offers` (`:1321,1323`, which prices offers with `marketPrice` at `:1340`) expose the live market close to an agent before it acts. Buyer standing is readable through `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:184`) and through the `Observation.reputation` slice (`src/farmbench/engine/observe.ts:518-523`). [[lat.md/events-markets#Markets and prices]]
- Cash and near-term obligations are in the same view: `Observation.cashCents` and `Observation.cashFlow` (`observe.ts:450,479-486`) come from the same payable items as `get_upcoming_obligations`, and pending input orders appear as `Observation.pendingInputs` (`:488-493`). [[lat.md/finance#Obligations, tax, and bankruptcy]]
- The data needed to *compute* the quote exists in state: the evening corn close (`state.market.pricesCents['corn']`) and its profile base are read by `placeInputOrder` (`src/farmbench/engine/input-market.ts:616-623`).

## What is broken or missing for an AI agent

- **F-02 — no pre-purchase input-quote view.** `Observation` (`observe.ts:444-612`) has no `pricesCents`, `inputQuoteCents`, `commodityMovePct` or beta field. The only place the adjusted quote and move surface is the *result* of the mutating `order_input` call (`input-market.ts:824-851`, `unitPriceCents` at `:833`, `commodityMovePct` at `:837`). An agent cannot compare "commodity rally → next input cost" before spending cash.
- **F-02 — the named read tool is absent.** `scripts/checklist-audit.ts:128` pairs `order_input` with `get_input_market`, and `prompts/03-crops-only-farmer.md:28` tells the agent to call it, but there is no handler or registration with that name anywhere in `src/`. A provider following the checklist hits a missing tool.
- **F-04 — no macro alert or evidence channel.** `buildObservation` (`observe.ts:667`) has alert assembly for many domains but nothing for a commodity move or input-cost change; the `marketReport` slice (`:524-528`) only reports opt-in state. `commodityMovePct` never reaches NAV, notices, or observation.

## How to fix

1. Add a read-only `get_input_market` tool (register it beside `inputsToolEntries`, `src/farmbench/tools/registry.ts:47,170`) that calls a shared quote helper with state-derived `commodityMovePct`, the catalog `product.price_index`, and each supplier's base price; return `unitPriceCents`, `commodityMovePct`, `betaCommodity`, `betaEnergy` and `enablingTool: 'order_input'` without mutating state.
2. Populate `Observation` with a compact `market` slice (commodity closes + the corn move) and the last quoted input cost per `price_index`, so the orientation is available in every round, not only in a remembered tool result.
3. Emit a `macro_move` alert when `|commodityMovePct|` crosses a published band, with an enabling tool that leads to the quote preview.

## Evidence

`get_market_prices` / `get_market_offers` (`registry/observe.ts:743,1321,1340`); `Observation` interface with no price fields (`observe.ts:444-612`); `buildObservation` (`observe.ts:667`); missing `get_input_market` (referenced at `scripts/checklist-audit.ts:128` and `prompts/03-crops-only-farmer.md:28`, no `src/` definition); result-only macro fields (`input-market.ts:824-851`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]] [[lat.md/tools#Observations]]. Runtime seeded probe unavailable (environment EIO), see folder README.
