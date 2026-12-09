# Options pricing - gameplay UX prompt

> Adapted from `prompts/sales-prompts/11-options-pricing-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a farmer buying insurance: a put is a floor under the grain price, a call sold is premium in the pocket, and the clock always matters.

## Goals

- Make an option understandable before it is bought: strike, expiry, premium, intrinsic value, time value and breakeven.
- Show that premium is not a flat sticker: it reflects how far the strike is from the market and how much time is left.
- Make time decay visible: every day costs something if the market does not move.
- Explain long versus short in consequences, not jargon: "most you can lose" versus "you may have to post more".
- Give a short-option position a margin gauge and a call flow that mirrors futures.
- Let an option be settled or closed with a receipt that shows premium paid or received and the final value.

## Where it appears

- **Guided Farm:** an Options tab in the Futures desk, an "insure this lot" suggestion on a grain lot card, and a payoff strip in the option ticket.
- **Manual:** the option chain, the open/settle forms, the position list and Records → Markets → Options.
- **AI cockpit:** a decision card showing the model comparing strikes, choosing a put or call, and the mark path afterwards.

## Core loop

1. **Notice.** "A put could floor your corn at $4.60 for $0.18/bu" appears on a lot card or in the Options tab.
2. **Explore.** The player opens the chain: strikes around the current price, expiries, bid/ask premiums and the days left.
3. **Understand.** Selecting a strike shows intrinsic value, time value, breakeven, max loss and a simple payoff picture with a text description.
4. **Confirm.** The ticket previews premium, fees, cash after and margin if short, then commits.
5. **See.** The position card shows the mark, the premium paid or received, the margin for a short, and a decay line each night.
6. **Do next.** Close for a gain, let it expire, or settle against a lot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse the chain | Futures desk → Options | commodity, expiry | Strikes with premiums and days left |
| Inspect a strike | Chain row | strike, side | Intrinsic, time value, breakeven, max loss |
| Open an option | Ticket → Open | call/put, strike, expiry, long/short, quantity | Position and cash/margin entry |
| Settle or close | Position card → Settle | quantity | Receipt with final value and cash effect |
| Deposit margin | Position card → Add margin | amount | Margin ratio updates |
| Link to a lot | Position card → Link lot | lot | Hedged-lot view with combined floor |
| Read the guide | Options tab → Learn | none | Plain-language premium, time decay, expiry |

## Screens and panels

- **Option chain.** A grid: strike down, call/put across, premium, days to expiry, and a "moneyness" word (in, at, out of the money). Keyboard selectable.
- **Option ticket.** Side, strike, expiry, premium, intrinsic/time-value split as a two-part bar with numbers, breakeven line, max gain/loss, and margin if short.
- **Payoff strip.** A small diagram of profit versus price at expiry, with a text alternative ("at $4.00 you lose the $0.18 premium; above $4.78 you profit").
- **Position card.** Mark, premium paid/received, days left, time-value remaining, margin used, P&L and the settle action.
- **Expiry calendar.** Expiring positions with reminders at 14, 7 and 1 day.
- **Short-option call dialog.** Required amount, deadline and the same choices as futures margin.

## Feedback and consequences

- Before opening: premium, fees, breakeven, max loss (long) or margin and unlimited-risk wording (short call), and the days left.
- Nightly: a mark line and a "time value lost: $X" line so decay is felt.
- At expiry: a card says "expires in 3 days; settle, close or let it expire worthless" with the value estimate.
- After settlement: the receipt shows premium paid, final value, fees and net.
- For a short option, a call appears with the same urgency and clarity as a futures call, never a surprise debit.

## Progression and unlocks

- First option: a guided "buy a put to floor this lot" tutorial with one strike and one expiry.
- After the first put: the chain with multiple strikes and the payoff strip.
- After the first expiry: selling covered calls and the margin gauge.
- Later: spreads are out of scope until a clear need appears; do not fake them.

## Failure and recovery

- **Not enough cash for premium:** the ticket shows cash required and after, with a smaller quantity offer.
- **Short option without margin:** the dialog explains the margin requirement and offers to add cash or reduce size.
- **Expired worthless:** the position card closes with a neutral explanation, not a hidden loss.
- **Assignment or exercise:** if supported, a clear notice with the resulting position or delivery; if not, the UI must not imply it.
- **Stale or missing mark:** the card shows "no mark today" and cannot pretend a value.

## Workers and automation

- A broker duty can add a strategy hint or lower commission.
- An automation can "close at 50% profit" or "alert at 7 days to expiry", with a rule summary and a log.
- The plan queue shows margin deposits and settlements as chores.

## Accessibility and comfort

- The payoff diagram has a full text description and a data table of prices versus profit.
- Time value is shown as a number and a sentence, not only a shrinking bar.
- "Long" and "short" are always explained as "you paid" / "you received" in the first use.
- Premium and strike always show the unit and the quantity basis.
- The chain is a real table with row/column headers and full keyboard support.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The ticket shows premium, intrinsic value, time value, breakeven and max loss before opening.
- [ ] Days to expiry and time decay are visible while the position is open.
- [ ] A short option shows its margin and any call with amount and deadline.
- [ ] Settlement produces an inspectable receipt with the net cash effect.
- [ ] The same seed produces the same premiums, marks and expiry outcomes.

## Core dependencies (out of scope)

- The premium model (intrinsic plus time value), marks against the live close, and margin-call math.
- Whether premium is a flat catalog number; if so, the UI must not claim that the breakdown is market-derived.
- The option settlement path and the cash posting.
- Strike and expiry ladders from the catalog.
