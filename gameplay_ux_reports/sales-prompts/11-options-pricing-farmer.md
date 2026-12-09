# Options pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/11-options-pricing-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine exposes an option chain and open/settle tools, so a determined Manual-mode player can read the chain as Inbox text and open or settle a contract through generic forms, but there is no chain grid, ticket, payoff strip, position card, decay line or margin gauge.

## What the prompt asks for

- An option understandable before purchase: strike, expiry, premium, intrinsic value, time value and breakeven.
- Premium shown as market-derived, reflecting distance from the market and time left - not a flat sticker.
- Time decay made visible: every day costs something if the market does not move.
- Long versus short in consequences: "most you can lose" versus "you may have to post more".
- A margin gauge and call flow for short options that mirrors futures.
- Settlement or close with a receipt showing premium paid or received and final value.
- An Options tab in the Futures desk, an "insure this lot" suggestion, a payoff strip, a chain, open/settle forms, a position list and expiry reminders.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse the option chain | no | partial | no | `get_options` (`tools/registry/advanced-systems.ts`) and `get_option_contracts` (`tools/registry/quotes.ts`) return chain data as Inbox text. |
| Inspect a strike (intrinsic/time value/breakeven) | no | no | no | No computation or display in the UI; only whatever the tool payload contains. |
| Open an option | no | partial | partial | `open_option` generic form (`SchemaForm` / transcript). |
| Settle or close | no | partial | partial | `settle_option` generic form. |
| Position card with mark and days left | no | no | no | `HoldingsCard` has no options section (`components/play/holdings-card.tsx`). |
| Nightly decay line | no | no | no | Journal records only submitted calls (`islands/GameScreen.tsx#recordTurnResult`). |
| Short-option margin gauge and call | no | no | no | No margin view; `DeadlineList` only shows engine deadlines. |
| Payoff strip with text alternative | no | no | no | `components/ui/chart.tsx` exists but is unused in game screens. |
| Link option to a lot | no | no | no | No hedge-link model. |

## Gaps

- The chain is a raw tool payload; columns (strike, call/put, premium, days, moneyness) are never laid out as a grid.
- There is no strike inspector: intrinsic value, time value, breakeven and max loss are not computed or shown.
- The open form asks for engine fields without a payoff preview, margin requirement or "most you can lose" sentence.
- No position card means no mark, no premium paid/received, no days left, no time value remaining, no margin used.
- Expiry is not a deadline and no 14/7/1-day reminders exist.
- A short option's margin call has no dedicated flow, and the settlement receipt is a tool envelope.
- The "no mark today" state cannot be displayed because there is no mark display at all.

## Proposed UX

- **Futures desk → Options** tab in `MarketDeskDialog`: an option chain grid with strike down, call/put across, premium, days to expiry and a moneyness word (in/at/out of the money), fully keyboard selectable.
- **Strike inspector** on row selection: intrinsic value, time value, breakeven, max gain/loss, a two-part premium bar with numbers, and a payoff strip with a text alternative ("at $4.00 you lose the $0.18 premium; above $4.78 you profit").
- **Option ticket**: side, strike, expiry, premium, fees, cash after, margin if short, and a plain sentence "Long: the most you can lose is the premium" or "Short: you may have to post more margin".
- **Position card** in Holdings/Futures desk: mark, premium paid/received, days left, time value remaining, margin used, P&L and `Settle` / `Close` / `Add margin`.
- **Expiry calendar** with reminders at 14, 7 and 1 day in the Deadline tab.
- **Settlement receipt**: premium paid or received, final value, fees, net cash effect.
- **"Insure this lot"** suggestion on a grain lot card (only when a put exists for that crop/expiry) that opens the chain filtered to relevant strikes.

Primary flow: lot card suggests `Insure this lot` → chain opens → select strike → inspect intrinsic/time value/breakeven → ticket preview with cash after → confirm → position card with decay line → settle at expiry → receipt.

## Data and server needs

- Project an `OptionChainView` into `TurnContext`: commodity, expiries, strikes, call/put premiums, days left, moneyness, unit and quantity basis.
- Project open option positions: strike, expiry, side, quantity, premium, mark, time value remaining, margin, P&L, days left.
- Extend `PreviewResult` for option open/settle with `premiumCents`, `intrinsicCents`, `timeValueCents`, `breakevenCents`, `maxLossCents`, `marginRequiredCents`, `cashAfterCents`.
- Emit expiry deadlines and nightly decay/mark lines into the Inbox or journal.
- Add a payoff computation to the server or a shared client module anchored to the chain data; the UI must not guess a mark.
- Keep the premium model server-side; if premium is a flat catalog number, the UI must not claim a market-derived breakdown.

## Accessibility

- The payoff diagram has a full text description and a data table of prices versus profit.
- Time value is shown as a number and a sentence, not only a shrinking bar.
- "Long" and "short" are explained as "you paid" / "you received" on first use.
- Premium and strike always show the unit and quantity basis.
- The chain is a real table with row/column headers and full keyboard support.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The ticket shows premium, intrinsic value, time value, breakeven and max loss before opening.
- [ ] Days to expiry and time decay are visible while the position is open.
- [ ] A short option shows its margin and any call with amount and deadline.
- [ ] Settlement produces an inspectable receipt with the net cash effect.
- [ ] The same seed produces the same premiums, marks and expiry outcomes.

## Core dependencies (out of scope)

- The premium model (intrinsic plus time value), marks against the live close, and margin-call math.
- Whether premium is a flat catalog number; if so, the UI must not claim the breakdown is market-derived.
- The option settlement path and cash posting.
- Strike and expiry ladders from the catalog.
