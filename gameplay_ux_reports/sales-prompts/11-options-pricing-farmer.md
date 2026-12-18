# Options pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/11-options-pricing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the option engine is real (catalog contracts, engine-quoted premiums, intrinsic and time value, short-option margin, nightly marks and settlement), and the Market desk shows an option position card with premium, a computed break-even, the mark and the expiry. But there is no chain, no ticket with a payoff strip, no intrinsic/time split, no margin display, and no cure path for a short-option margin call: the engine publishes all of it through `get_options`, and the dashboard reads none of it.

## What the prompt asks for

- An option explained before purchase: strike, expiry, premium, intrinsic value, time value and breakeven.
- Premium shown as a price that depends on distance from the market and time left, not a flat sticker.
- Time decay made visible: every day costs something if the market does not move.
- Long versus short explained by consequence: "most you can lose" versus "you may have to post more".
- A short-option position with a margin gauge and a call flow that mirrors futures.
- Settlement or close with a receipt showing premium paid or received and the final value.
- Guided Farm: an Options tab in the Futures desk, an "insure this lot" suggestion on a grain lot card, and a payoff strip in the ticket.
- Manual: the option chain, open/settle forms, the position list and Records → Markets → Options.
- AI cockpit: a decision card comparing strikes, choosing a put or call, and the mark path afterwards.
- A chain grid with strikes down and call/put across, premiums, days to expiry and a moneyness word, fully keyboard selectable, with illiquid strikes disabled as "no quote".
- A bounded whole-number contract quantity, with premium total, fees and cash after updating live, and short margin bounded like a futures deposit.
- Nightly mark and "time value lost" lines; an expiry card at 14/7/1 days offering settle, close or expire worthless; assignment honesty if unsupported.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Option chain with strikes, premiums, days, moneyness | no | partial | no | `get_option_contracts` returns contract rows with strike, quoted premium, margin pct and expiry month/day (`quotes.ts:210-282`), but no desk renders a chain and the tool is not in the action catalog (`action-catalog.ts:870-881`). |
| Ticket with intrinsic/time value and breakeven | partial | partial | no | The position card computes break-even from strike and premium (`market-depth.tsx:1662-1668`); `get_options` already returns `intrinsicValueCents` and the mark (`advanced-systems.ts:240-262`), and the engine has intrinsic/time helpers (`options.ts:299-353`) the UI never calls. |
| Payoff strip with a text alternative | no | no | no | No payoff component exists anywhere under `components/game`. |
| Long/short explained as paid/received and max loss | partial | partial | no | The card prints `side kind` as a badge (`market-depth.tsx:1645-1648`) and the premium; the open form is schema-derived with no consequence copy (`input-schema-fallbacks.ts:127-137`). |
| Short-option margin and call flow | no | no | no | Margin is enforced (`options.ts:189-203`) and a call is auto-charged to cash (`financial-lifecycle.ts:159-210`); the card renders no margin, the position book checks only futures for call risk (`market-depth.tsx:1525`), and no option deposit tool exists (`market-system.ts:1248-1268`). |
| Position card with mark, premium, P&L, days left, time value | partial | partial | no | The card shows premium per unit, premium total, break-even, mark or `unmarked`, and expiry day (`market-depth.tsx:1638-1682`); `pnlCents` and `marginFloorCents` are projected (`protocol.ts:1222-1236`) but not shown, and days left is not computed. |
| Settlement or close with a receipt | partial | partial | no | `settle_option` posts realized cash, fee, margin release and cash delta (`advanced-systems.ts:1413-1422`); the shared receipt prints those money lines (`action-dialog.tsx:1006`), but premium paid and final value are never named. |
| Expiry reminder and expiry-day card | partial | partial | no | A `option_expiry` deadline with `settle_option` is published on the expiry day (`observe-alerts.ts:674-682`) and shown in the journal (`journal-panel.tsx:801-895`); no 14/7/1-day card, no close/expire-worthless choice, no assignment statement. |
| "Insure this lot" suggestion | no | no | no | No lot card suggests an option; the catalog lists `Open an option` generically (`action-catalog.ts:870-876`). |
| Link an option to a lot and see a combined floor | no | no | no | `OptionPositionView` has no lot reference (`protocol.ts:1222-1236`); no component joins an option to a lot. |
| Unmarked position says "no mark today" | partial | partial | no | The card prints `unmarked` (`market-depth.tsx:1670-1675`); no last known mark beside it. |
| Same seed, same premiums, marks and outcomes | yes | yes | yes | Premiums and marks are engine functions over the close and calendar (`options.ts:355-404`), persisted nightly (`market-system.ts:2099-2127`). |

## Gaps

- No option chain surface exists even though `get_option_contracts` returns the full catalog with strikes, premiums and expiry (`quotes.ts:210-282`); the player can only reach it through the generic tool browser.
- The open form is schema-derived: `contractId`, `positionId`, `strikeCentsPerUnit`, `side` and `quantity` are raw fields (`input-schema-fallbacks.ts:127-137`, `advanced-systems.ts:975-978`), with no row to select, no moneyness word and no "no quote" disabled state.
- Intrinsic and time value exist in the engine (`options.ts:299-353`) and are already published by `get_options` (`advanced-systems.ts:248-262`) but never shown; the card shows only the flat premium.
- No payoff picture and no text alternative, so the "premium is the cost of the floor" lesson has nowhere to land.
- `pnlCents` and `marginFloorCents` are projected (`protocol.ts:1234-1235`) but the card renders neither (`market-depth.tsx:1638-1682`), so a short option's risk is invisible until the call.
- A short option's margin call is charged straight out of cash with a notice and no dialog, deadline or deposit action (`financial-lifecycle.ts:159-210`); `deposit_futures_margin` only searches futures positions (`market-system.ts:1264-1269`), so the player has no cure path and the charge can arrive as a surprise debit.
- The card's `expiresDay` prints only `day N`; days left and the expiry-year index are not shown (`market-depth.tsx:1676-1682`), even though `expiresYearIndex` is projected.
- No time-decay line: the mark is shown, but not the daily change or the "time value lost" amount, despite a persisted nightly mark (`options.ts:383-404`).
- No option margin gauge, no call dialog, no deadline and no deposit action; the position book only lists futures margin risk (`market-depth.tsx:1525`).
- Settlement receipt does not name premium paid, final value or fees; the generic receipt reads whatever cents keys happen to be in the result (`action-dialog.tsx:1006`, `advanced-systems.ts:1413-1422`).
- No expiry calendar and no settle/close/expire-worthless choice card; assignment is neither supported nor explicitly declared unsupported.
- No lot linkage or combined floor, though the put-as-insurance fantasy depends on it.
- The `get_options` and `get_option_contracts` read tools are not in the guided catalog, and `get_option_contracts` maps to the `other` trace group (`decision-trace.ts:7-90`).
- The AI trace names the tool and error only, never the strike compared or the choice (`decision-trace.ts:92-108`).

## Proposed UX

- **Options tab** inside the Market desk, beside positions: a chain table with strikes down the rows and call/put across, premium with unit, days left and a moneyness word in each cell; a disabled cell says `no quote` in place of a blank.
- **Chain row selection:** selecting a strike opens an inline ticket under the row rather than a new screen; the row stays highlighted.
- **Option ticket:** `Corn $4.60 put · 46 days · premium $0.18/bu`; a two-part bar splitting intrinsic and time value with both dollar amounts; breakeven line; max loss for a long, or margin required and the words `unlimited risk` for a short call; `You paid` / `You received` on first use.
- **Payoff strip:** a small profit-versus-price diagram with the text line `At $4.00 you lose the $0.18 premium; above $4.78 you profit`, and a data-table toggle.
- **Quantity and cash:** a bounded whole-number stepper, premium total, fees and cash after updating live; short options add a bounded margin field defaulted to the required amount.
- **Position card:** `Corn $4.60 put · long 2 · expires day 349 (12 days)`; premium paid, mark, days left, time value remaining, margin used for a short, P&L with sign and word, and `Settle` / `Close`.
- **Margin call card:** `Margin call $420 · cure by day 352` with `Add margin` and `Reduce position`, using the same urgency as the futures call rather than a silent ledger debit.
- **Decay line:** each night's mark line includes `Time value lost: $0.02/bu` so decay is felt rather than inferred.
- **Expiry card** at 14/7/1 days: `Expires in 3 days - settle, close or let it expire worthless`, with the value estimate; assignment is stated as supported or explicitly not supported.
- **"Insure this lot"** chip on a grain lot card opening the put ticket prefilled with that lot's crop.
- **Primary flow:** notice the insurance chip → browse the chain → select a strike → read intrinsic/time/breakeven/max loss → set quantity → preview cash and margin → open → watch the decay line → settle at expiry → read the receipt.

## Data and server needs

- A typed option-chain projection into the Market desk from `get_option_contracts` (`quotes.ts:210-282`), including strike, premium, margin percent, expiry and moneyness inputs.
- Intrinsic and time value per position from `get_options` (`advanced-systems.ts:240-262`) or the engine helpers (`options.ts:299-353`) projected into `OptionPositionView` (`protocol.ts:1222-1236`).
- `pnlCents` and `marginFloorCents` surfaced on the card; both already exist in the protocol.
- Time-decay delta per night persisted with the mark (`optionNightMark`, `options.ts:383-404`).
- A short-option call record with amount, deadline and default, plus a deposit/reduce tool that accepts option positions (`market-system.ts:1248-1268` is futures-only).
- A lot link on the option position and the lot's mark for a combined floor.
- Settlement result fields named for the receipt: premium paid or received, final value, fees and net cash.

## Accessibility

- The payoff diagram has a full text description and a data table of prices versus profit.
- Time value is a number and a sentence, not only a shrinking bar.
- `Long` and `short` are always explained as `you paid` / `you received` on first use.
- Premium and strike always show the unit and the quantity basis.
- The chain is a real table with row and column headers and full keyboard support (arrows move across strikes and expiries, Enter opens the ticket, Escape returns focus to the row).
- At 360 px the chain becomes a per-strike list and the payoff falls back to its text alternative with no horizontal overflow; the intrinsic/time bar's name states both dollar amounts; steppers keep 44 px targets; axe must be clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot and has seen a futures or forward price.
- **Likely misconception:** a put guarantees a profit, or the premium is refunded. The payoff strip must show the premium as the cost of the floor and the max loss of a long option.
- **First success:** buy one put on a lot, read the intrinsic and time-value split, and see the breakeven line on the ticket.
- **Teaching order:** what a put floor is, premium and breakeven, time decay while open, then selling a covered call and short margin.
- **Safe practice:** the guided first put uses one strike and one expiry, and the chain is read-only until the ticket is confirmed.

## Usability risks

- **Buying a strike without reading the breakeven** - prevention: breakeven and max loss sit on the ticket beside the premium; recovery: the position card keeps the breakeven line while open.
- **Confusing long and short risk** - prevention: `you paid` / `you received` on first use and `unlimited risk` in words for a short call; recovery: the call dialog mirrors futures with amount and deadline.
- **Ignoring time decay** - prevention: a nightly "time value lost" line; recovery: the position card shows the value estimate and the expiry countdown.
- **Trust risk - a short option whose margin is hidden until the call** - prevention: the ticket states margin required before opening and the card keeps the ratio visible; recovery: the call dialog mirrors futures with amount, deadline and choices.
- **Trust risk - a margin call that silently debits cash** - prevention: the call card precedes or accompanies the ledger entry and names the amount and deadline; recovery: a deposit or reduce action on the same card (`financial-lifecycle.ts:159-210`).
- **An unmarked option shown as worthless** - prevention: `no mark today` beside the last known mark, and no settlement on a guessed value; recovery: the expiry-day card offers close or let-expire only when a value exists.

## Emotional experience and pacing

- **Before:** the comfort of insurance - a floor under the grain.
- **During:** premium understood as the price of protection, not a fee to resent.
- **After:** either protection that paid, or an honest "the premium bought peace of mind".
- **Peak and ending:** the payoff strip making the trade-off clear is the peak; the settlement receipt is the ending.

## Juice and feedback moments

- **Strike selected** (level 1): the intrinsic/time bar splits with both numbers; reduced motion: numbers only; sound: none.
- **Option opened** (level 2): the position card appears with the mark, premium line and days left; reduced motion: static card; sound: none.
- **Expiry day** (level 1): the card says settle, close or expire worthless with the value estimate; reduced motion: same; sound: none.

## Open questions

- Is a put understood as insurance, or do students treat it as a bet?
- Does the time-value bar teach decay better than a nightly dollar line?
- Should selling a covered call unlock only after an expiry, or earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The ticket shows premium, intrinsic value, time value, breakeven and max loss before opening.
- [ ] Days to expiry and time decay are visible while the position is open.
- [ ] A short option shows its margin and any call with amount and deadline.
- [ ] Settlement produces an inspectable receipt with the net cash effect.
- [ ] The same seed produces the same premiums, marks and expiry outcomes.
- [ ] No raw tool name, JSON or option id appears on the chain or ticket; each option reads by commodity, strike, expiry and side.
- [ ] The ticket shows premium, breakeven, max loss or margin and cash after together before opening, and the expiry-day numbers match them.
- [ ] Contract quantity is bounded and whole-number, and a short option's margin field is bounded and unit-labelled.
- [ ] Opening or settling ends in an in-dialog receipt with the cash or margin effect, and an unmarked position says "no mark today", never zero.
- [ ] At 360 px the chain and ticket have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The premium model (intrinsic plus time value), marks against the live close, and margin-call math (`options.ts:299-404`, `financial-lifecycle.ts:159-210`).
- Whether premium is a flat catalog number; if so, the UI must not claim that the breakdown is market-derived (`quotes.ts:236-249`).
- The option settlement path and the cash posting (`advanced-systems.ts:1265-1412`).
- Strike and expiry ladders from the catalog (`src/farmbench/catalog/options.ts`).
