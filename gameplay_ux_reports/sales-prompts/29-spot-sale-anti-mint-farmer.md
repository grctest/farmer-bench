# Spot sale integrity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The spot sale runs through `sell_product`/`sell_spot` and the engine publishes live per-lot quotes, but the player never sees a bid, a fee line, a receipt or a ledger reconciliation.

## What the prompt asks for

- A spot board with a row per crop/grade showing the live bid, a change arrow, a day stamp and a sell button.
- A sale dialog with lot picker, quantity stepper, a read-only quote panel with a lock icon and a fee line.
- A receipt with gross, friction and net in large type, plus lot and quantity.
- A ledger view with cash before/after and inventory before/after, with the matching delta highlighted.
- No editable price field anywhere; a typed price is rejected or explained as ignored.
- Stale bids flagged and refreshable.
- A "market open" strip, and a redirect for a lot whose unit the buyer does not accept.
- A failed sale that leaves the lot intact with a clear reason.
- An AI cockpit with the quote, fees and posted cash side by side.
- A fairness seal on every quote explaining that the player cannot influence it.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spot board with bids and day stamp | no | no | no | No Market component; `sales.saleableLots` (`spotQuoteCentsPerUnit`, `spotQuoteSource`, `netQuoteCentsPerUnit`) in `src/farmbench/engine/observe.ts` is unrendered |
| Sale dialog with locked quote and fee line | partial | partial | no | Guided `Sell product` and Manual `sell_spot` render schema fields (`action-dialog.tsx`, `SchemaForm`); no locked quote panel |
| Receipt with gross/friction/net | no | no | no | Inbox text blob only (`InboxEntryView.text` from `describeData` in `manager.ts`) |
| Ledger reconciliation | no | no | no | Play header cash badge and Holdings totals are separate; no before/after view |
| No editable price field | partial | partial | no | Engine ignores caller prices for `sell_product` (`markets.ts:838`), but the form shows whatever price args the schema declares without explanation |
| Stale bid flag and refresh | no | partial | no | A `Refresh` would be a re-run of a read tool; no staleness marker exists |
| Market-open strip | no | no | no | `context.weather` has a weather strip (`WeatherCard`), but no market strip; `marketReport` is raw observation |
| Failed sale keeps the lot | yes | yes | no | Engine returns an error code and no state change; the UI shows a toast (`GameScreen.act`) and the lot remains in Holdings |
| AI quote/fees/cash comparison | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- No spot board, bid display or quote panel exists in `src/_astro/src`; the rich `saleableLots` quote data is not projected into `TurnContext`.
- `SchemaForm` will render a price input if a tool schema declares one, with no lock styling or "the market sets this" explanation.
- The receipt is prose in the inbox, not structured lines, and there is no ledger before/after view.
- Bid staleness has no day stamp in the UI, so the player cannot know whether a quote is fresh.
- The fairness seal and unit-redirect guidance are absent.

## Proposed UX

- **Market strip** (Guided Farm, above the action card): `Market open - report day 142, bids updated this morning` with a `Refresh quotes` button.
- **Spot board card**: rows per crop/grade with `Bid $5.12/bu`, a change arrow and words (`+$0.08`), `as of day 142`, unit and `Sell`.
- **Sale dialog**: lot picker, quantity stepper (`You have 1,200 bu`), and a quote panel with a lock icon and text `Price set by the market - you cannot change it`. Lines: `1,200 bu x $5.12`, `Friction -$0.02/bu`, `Net $6,120.00`. The price field, if present in the schema, is rendered disabled with the same explanation.
- **Receipt drawer**: `Gross $6,144.00`, `Friction -$24.00`, `Net $6,120.00`, `Lot G-12, 1,200 bu`, plus ledger rows `Cash $10,000 -> $16,120` and `Inventory 1,200 bu -> 0`.
- **Compare lots** table sorted by expected net, with a text summary.
- **Stale bid**: an amber `Bid may be stale` chip with `Refresh` when the day stamp is older than today.
- **Unit redirect**: `This lot is priced in kg; the elevator takes bu` with `Sell direct` as the next step.
- **Primary flow**: board -> lot -> quantity -> read locked quote -> Sell -> receipt -> ledger delta.

## Data and server needs

- Add a `market` projection to `TurnContext` from `sales.saleableLots`: lotId, crop, grade, quantity, unit, base price, grade discount, standing multiplier, net quote, spot quote source, day stamp, stale flag, `enablingTool`.
- Include the market-report state (`marketReport.enabled`, `appliedReports`) for the market strip.
- Return structured receipt and ledger deltas from `sell_spot`/`sell_product` into `InboxEntryView.details` (`cashBeforeCents`, `cashAfterCents`, `inventoryBefore`, `inventoryAfter`, `grossCents`, `frictionCents`, `netCents`).
- Expose the unit/channel redirect in the tool result so the UI can offer the valid next action.
- Redaction: keep bid formation and volatility internals hidden; show the applied quote and source label.

## Accessibility

- The lock icon on the price is paired with text: `Price set by the market`.
- Bid changes use arrows and words, not colour alone.
- All numbers are tabular with units; the receipt can be copied as text.
- The ticker has a static table alternative; reduced motion disables the ticker animation.
- Keyboard path: Market -> Spot -> lot -> quantity -> Sell.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spot sale form has no editable price field.
- [ ] The live bid, its day stamp and the unit are visible before the player sells.
- [ ] The preview shows gross, friction and net, and the receipt shows the same net.
- [ ] Cash increases by exactly the receipt net and inventory decreases by exactly the quantity sold.
- [ ] A stale bid is flagged and can be refreshed.
- [ ] A lot in an incompatible unit is redirected to a valid channel, not silently mispriced.

## Core dependencies (out of scope)

- How bids are formed, market report timing and price volatility are engine and market-system behavior.
- Friction rates and fee schedules are calibrated finance values.
- Which buyers accept which units is catalog truth.
