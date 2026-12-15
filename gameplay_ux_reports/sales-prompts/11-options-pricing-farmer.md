# Options pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/11-options-pricing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the option engine is real (a catalog of contracts, engine-quoted premiums, intrinsic and time value, short-option margin, nightly marks and settlement), and the Market desk shows an option position card with premium, a computed break-even, the mark and the expiry, but there is no chain, no ticket with a payoff strip, no intrinsic/time split, no margin display and no short-option call flow.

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
| Option chain with strikes, premiums, days, moneyness | no | partial | no | `get_option_contracts` returns contracts with strike, premium, margin percent and expiry (`quotes.ts:214-280`), but no dashboard renders a chain; nothing is projected into the desks. |
| Ticket with intrinsic/time value and breakeven | partial | partial | no | The position card computes break-even from strike and premium (`market-depth.tsx:1354-1363`); the engine has intrinsic and time-value functions (`options.ts:340-365`) that the UI never calls. |
| Payoff strip with a text alternative | no | no | no | No payoff component exists anywhere under `components/game`. |
| Long/short explained as paid/received and max loss | partial | partial | no | The card prints `side kind` as a badge (`market-depth.tsx:1337-1339`) and the premium; the open form's `side` is a generic field with no consequence copy (`advanced-systems.ts:942-960`). |
| Short-option margin and call flow | no | no | no | Option margin is enforced in the engine (`options.ts:371-376`, `financial-lifecycle.ts:164-207`); the card does not render `marginFloorCents` and no call dialog exists. |
| Position card with mark, premium, P&L, days left, time value | partial | partial | no | The card shows premium per unit, total, break-even, mark or `unmarked`, and expiry (`market-depth.tsx:1330-1379`); `pnlCents` and `marginFloorCents` are projected (`protocol.ts:1118-1133`) but not shown, and days left is not computed. |
| Settlement or close with a receipt | partial | partial | no | `settle_option` posts realized cash (`advanced-systems.ts:1219-1300`) and the shared receipt prints money lines (`action-dialog.tsx:907-930`); no final value or premium line is named. |
| Expiry calendar with 14/7/1-day reminders | no | no | no | No reminder or expiry card exists for options. |
| "Insure this lot" suggestion | no | no | no | No lot card suggests an option; the action catalog lists `Open an option` generically (`action-catalog.ts:865-871`). |
| Link an option to a lot and see a combined floor | no | no | no | `OptionPositionView` has no lot reference (`protocol.ts:1118-1133`); no component joins an option to a lot. |
| Unmarked position says "no mark today" | partial | partial | no | The card prints `unmarked` (`market-depth.tsx:1366-1369`); a last known mark is not shown beside it. |
| Same seed, same premiums, marks and outcomes | yes | yes | yes | Premiums and marks are engine functions over the close (`options.ts:340-400`). |

## Gaps

- No option chain surface exists, even though the tool returns the full catalog with strikes, premiums and expiry (`quotes.ts:214-280`); the player can only reach it through the generic tool dialog.
- The open form is generic: `contractId`, `strikeCentsPerUnit`, `side` and `quantity` are raw fields (`advanced-systems.ts:942-960`), with no row to select, no moneyness word and no "no quote" disabled state.
- Intrinsic and time value exist in the engine (`options.ts:340-365`) but are never shown; the card shows only the flat premium.
- No payoff picture and no text alternative, so the "premium is the cost of the floor" lesson has nowhere to land.
- `pnlCents` and `marginFloorCents` are projected (`protocol.ts:1118-1133`) but the card renders neither (`market-depth.tsx:1330-1379`), so a short option's margin is invisible until the call.
- The card's `expiresDay` prints only `day N`; days left and the expiry-year index are not shown (`market-depth.tsx:1370-1375`).
- No time-decay line: the mark is shown, but not the daily change or the "time value lost" amount.
- No short-option call dialog, deadline or deposit action; the engine posts an option call (`financial-lifecycle.ts:182-207`) but the player sees only whatever alert text emerges.
- Settlement receipt does not name premium paid, final value or fees; the generic receipt reads whatever cents keys happen to be in the result (`action-dialog.tsx:907-930`).
- No expiry calendar, no settle/close/expire-worthless choice card, and no assignment honesty statement.
- No lot linkage or combined floor, though the put-as-insurance fantasy depends on it.
- The AI trace names the tool and error only, never the strike compared or the choice (`decision-trace.ts:173-250`).

## Proposed UX

- **Options tab** inside the Market desk, beside positions: a chain table with strikes down the rows and call/put across, premium with unit, days left and a moneyness word in each cell; a disabled cell says `no quote` in place of a blank.
- **Chain row selection:** selecting a strike opens an inline ticket under the row rather than a new screen; the row stays highlighted.
- **Option ticket:** `Corn $4.60 put · 46 days · premium $0.18/bu`; a two-part bar splitting intrinsic and time value with both dollar amounts; breakeven line; max loss for a long, or margin required and the words `unlimited risk` for a short call; `You paid` / `You received` on first use.
- **Payoff strip:** a small profit-versus-price diagram with the text line `At $4.00 you lose the $0.18 premium; above $4.78 you profit`, and a data-table toggle.
- **Quantity and cash:** a bounded whole-number stepper, premium total, fees and cash after updating live; short options add a bounded margin field defaulted to the required amount.
- **Position card:** `Corn $4.60 put · long 2 · expires day 349 (12 days)`; premium paid, mark, days left, time value remaining, margin used for a short, P&L with sign and word, and `Settle` / `Close`.
- **Decay line:** each night's mark line includes `Time value lost: $0.02/bu` so decay is felt rather than inferred.
- **Expiry card** at 14/7/1 days: `Expires in 3 days - settle, close or let it expire worthless`, with the value estimate; assignment is stated as supported or explicitly not supported.
- **"Insure this lot"** chip on a grain lot card opening the put ticket prefilled with that lot's crop.
- **Primary flow:** notice the insurance chip → browse the chain → select a strike → read intrinsic/time/breakeven/max loss → set quantity → preview cash and margin → open → watch the decay line → settle at expiry → read the receipt.

## Data and server needs

- A typed option-chain projection into the Market desk from `get_option_contracts` (`quotes.ts:214-280`), including strike, premium, margin percent, expiry and moneyness inputs.
- Intrinsic and time value per position from `options.ts:340-365` projected into `OptionPositionView` (`protocol.ts:1118-1133`), or the underlying price beside the mark so the client can compute them.
- `pnlCents` and `marginFloorCents` surfaced on the card; both already exist in the protocol.
- Time-decay delta per night persisted with the mark (`optionNightMark`, `options.ts:379-400`).
- A short-option call record with amount, deadline and default, mirroring the futures fields (`protocol.ts:1094-1117`).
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

- The premium model (intrinsic plus time value), marks against the live close, and margin-call math (`options.ts:340-400`, `financial-lifecycle.ts:164-207`).
- Whether premium is a flat catalog number; if so, the UI must not claim the breakdown is market-derived (`quotes.ts:229-250`).
- The option settlement path and the cash posting (`advanced-systems.ts:1219-1300`).
- Strike and expiry ladders from the catalog.
