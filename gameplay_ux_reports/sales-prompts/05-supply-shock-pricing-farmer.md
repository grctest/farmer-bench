# Supply shock pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/05-supply-shock-pricing-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine applies seeded supply shocks, rationing and substitutes to input quotes and the dashboard can order inputs and read the input market, but the Shop shows no prices or shock badges and there is no quote drawer, rationing panel, margin card or shock history.

## What the prompt asks for

- Input-cost shocks visible where the player buys: Shop cards, quote card and enterprise margin card.
- A shock explained as a reason with a start, magnitude and expected end.
- Rationing shown honestly: available quantity, substitute cost and the plan shortfall.
- The sale side connected to the input side: which enterprises still make money, which to pause.
- A response choice: buy before the rise, wait, substitute, or change what is grown.
- Sourced, reproducible quotes so two players on the same seed see the same shock.
- Shop shock cards, a line-by-line quote drawer, a rationing panel, a margin card and a shock timeline.
- Explicit partial fills, re-quotes before confirmation, and a receipt that keeps the price actually paid.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse shocked inputs with badges | no | no | no | `ShopDialog` lists product name, category and id only (`components/game/shop-dialog.tsx`). |
| Inspect a quote line by line | no | partial | no | `get_input_market` returns quote data (`tools/registry/markets.ts`), shown as Inbox text via `sessions/manager.ts#describeData`. |
| Order inputs with a preview | partial | partial | partial | Guided `order-input` chore and `ActionDialog` preview; Manual `order_input` through `SchemaForm`; AI through transcript. |
| Rationing and substitutes before ordering | no | no | no | Engine has `supplyShockRationingPct`/`supplyShockSubstitutes` (`engine/input-market.ts`); nothing renders them. |
| Enterprise margin before/after shock | no | no | no | `Hud` shows cash, debt and NAV only (`components/game/farm-summary.tsx#Hud`). |
| Shock history | no | no | no | `RecordsDialog` lists entity ids; no input history view. |
| Receipt keeps the applied multiplier | no | partial | no | Preview/details are flat primitives (`protocol.ts#PreviewResult`); no receipt model. |
| Partial fill explained | no | partial | no | Tool data may mention it; UI has no partial-fill state. |

## Gaps

- `ShopDialog` has no price column at all, so even an unshocked input cannot be compared; the shock chip has nowhere to live.
- Quotes are delivered as a raw object; the text summary flattens nested shock, substitute and supplier fields into `key: value` lines.
- `TurnContext` has no enterprise margin projection, so the "which enterprise survives" decision cannot be shown.
- The `order-input` action dialog is generated from the tool schema; it shows the final unit price only if the engine returns it in the preview details.
- No shock timeline or affected-product list is exposed; `state.supplyShocks.records` is engine-side and only reachable through tool output.
- The Shop's product list is catalog-wide with no availability, stock cap or ETA, so out-of-stock and rationed states are invisible.

## Proposed UX

- **Shop shock card** (upgrade `ShopDialog`): product name, unit price, shock chip ("+12% supply shock"), availability bar with numbers, a one-line "why", and `Buy` / `Notify me`.
- **Quote drawer** opened from a card: catalog base, supply-shock multiplier, market-coupling adjustment, supplier standing, bulk discount, final unit price - each line with a source badge and as-of day. A `Why?` toggle expands plain sentences.
- **Rationing panel**: "Available 380 of 500 units. 120 short. A substitute covers 60 units at +$0.18/unit." Actions `Order partial` and `Choose substitute`, with an explicit partial-fill preview.
- **Margin card** on the Guided Farm HUD: one row per enterprise with revenue estimate, input cost now, input cost before the shock, margin now and break-even, plus a `Pause enterprise` action that adds a plan entry.
- **Order dialog**: quantity, unit price, shock line, delivery ETA, cash after; a re-quote line if the price changed before confirmation.
- **Shock history** tab: timeline of shock id, category, multiplier, start, expected end, affected products.
- Empty state: "No supply shocks right now. Input prices still move with markets."

Primary flow: Shop card shows shock → open quote drawer → read the build-up → compare substitute → choose quantity → preview partial fill → confirm → receipt with applied multiplier → margin card updates.

## Data and server needs

- Add an input-market projection to `TurnContext`: per product `basePriceCents`, `effectivePriceCents`, `shockMultiplier`, `activeShockIds`, `availability`, `rationedPct`, `substituteIds`, `expectedEndDay`, `sourceLabel`, `asOfDay`.
- Add an enterprise margin projection (enterprise id, revenue estimate, input cost now/before, margin, break-even yield) or expose the economics report as structured data.
- Extend `PreviewResult` with `unitPriceCents`, `shockLines`, `partialFill` and `cashAfterCents` so the order dialog and receipt can be itemized.
- Surface `get_input_market` output as a first-class view; keep the raw object available under a developer disclosure.
- Provide supplier standing and stock cap fields from state (already in `engine/input-market.ts`).
- Keep the shock roll itself server-side; the client shows only active, realized shocks.

## Accessibility

- Shock direction is text plus icon ("+12%"), never colour alone.
- Prices always show the unit and the effective quantity basis.
- The quote build-up can be collapsed but stays keyboard reachable.
- Delivery dates are day numbers and season names, not only "soon".
- Reduced motion disables the availability-bar animation; the bar always carries a numeric label.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every shocked input shows the multiplier, the affected category and an expected end.
- [ ] The quote drawer explains the final price line by line.
- [ ] Rationing and substitutes are shown before the order, including a partial-fill preview.
- [ ] The margin card shows how a shock changes enterprise profitability.
- [ ] The same seed produces the same shocks and quotes.

## Core dependencies (out of scope)

- The seeded supply-shock rolls, catalog shock definitions, duration and multipliers.
- Whether the shock catalog includes output-commodity shocks; if it is input-only, the UI must not imply sale prices spike from the same system.
- The supplier price-shock draw on the live quote path and input stock caps.
- Enterprise economics models that turn input costs into margins.
