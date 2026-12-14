# Options pricing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/11-options-pricing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine can list the option chain, open long and short calls and puts with catalog premium and short margin, mark them nightly and settle them with posted cash, and the Market desk lists open option positions, but there is no chain screen, no payoff or time-value teaching, no margin or expiry in the position projection, and no settle entry point.

## What the prompt asks for

- An option made understandable before purchase: strike, expiry, premium, intrinsic value, time value and breakeven.
- Premium as a price, not a sticker: it reflects distance from the market and time left.
- Time decay made visible: every day costs something if the market does not move.
- Long versus short in consequences: "most you can lose" versus "you may have to post more".
- A margin gauge and call flow for short options that mirrors futures.
- Settlement or close with a receipt showing premium paid or received and the final value.
- Guided Farm: an Options tab in the Futures desk, an "insure this lot" suggestion on a lot card and a payoff strip in the ticket.
- Manual: the option chain, open/settle forms, position list and Records → Markets → Options.
- AI cockpit: a decision card comparing strikes, choosing a put or call, and the mark path afterwards.
- A chain grid, a ticket with an intrinsic/time-value split, a payoff strip with text, a position card, an expiry calendar and a short-option call dialog.
- Pre-open feedback on premium, breakeven, max loss and margin; a nightly time-value line; expiry reminders; settlement receipt; failure recovery and accessibility.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse the option chain with strikes, expiries, premiums and days left | partial | partial | partial | `get_option_contracts` returns catalog rows with strike bounds, quoted premium, margin percent, expiry month/day and open positions (`quotes.ts:211-275`); it is a raw tool form with no chain grid. |
| Inspect a strike: intrinsic, time value, breakeven, max loss | no | no | no | `optionIntrinsicValueCents` exists in the engine (`options.ts:298`) but the tool row shows no split, breakeven or max loss, and no screen renders them. |
| Open an option with premium and margin preview | partial | partial | partial | `open_option` computes premium, margin, cash delta and fees (`advanced-systems.ts:842-1136`); `Open an option` is a Market quick action (`action-catalog.ts:618-623`) through the generic form. |
| Position card with mark, premium, days left, time value, margin and P&L | partial | partial | partial | `PositionBook` lists id, crop, side/kind, quantity @ strike, status, premium and mark (`market-depth.tsx:716-746`); `OptionPositionView` has no expiry, margin or mark price (`protocol.ts:694-704`). |
| Short-option margin gauge and call flow | no | no | no | The engine posts the shortfall and a call notice nightly (`financial-lifecycle.ts:155-208`); no UI shows margin or a call. |
| Settle or close with a receipt | no | partial | partial | `settle_option` exercises or expires at the engine mark and posts cash (`advanced-systems.ts:1139-1290`); there is no `settle-option` action-catalog entry, so it is a tool-index action, and the receipt is the generic turn receipt. |
| Payoff strip with a text alternative | no | no | no | No payoff diagram or text description exists. |
| Expiry calendar and reminders at 14, 7 and 1 day | no | no | no | Expiry is not in the position projection and options emit no deadline. |
| Link an option to a grain lot and show a combined floor | no | no | no | No lot link is stored on an option position or projected. |
| Plain-language guide to premium, decay and expiry | no | no | no | Glossary entries cover margin and hedging (`glossary.ts:288-314`) but no option ticket teaches them in place. |
| Same seed, same premiums, marks and outcomes | yes | yes | yes | Premium and settlement derive from the engine market price (`options.ts`, `advanced-systems.ts:1183-1205`). |

## Gaps

- No option chain screen: `get_option_contracts` is a tool form, so strike comparison is a JSON list rather than a grid.
- `OptionPositionView` (`protocol.ts:694-704`) drops expiry, margin and mark price even though the engine stores `expiresDay`, `marginCents` and `markPriceCents` (`options.ts:278-294`, `:382-402`); the card cannot show days left or margin.
- A short option's margin and call are invisible: the call is a notice that is not projected (`financial-lifecycle.ts:194-201`; `records.ts:17-30` skips notices).
- No time-value line: the nightly mark exists but the player only sees a mark value, not "time value lost: $X".
- No expiry reminder or calendar, so an option can expire without a decision.
- No settle action in the catalog and no option-specific receipt; settlement is buried in the tool index.
- No payoff strip or text alternative; breakeven and max loss are absent from the ticket.
- The `unmarked` state is rendered as the word "unmarked" (`market-depth.tsx:738-741`), which is honest, but there is no explanation of why or what to do.
- No lot link, so "insure this lot" cannot be expressed, and no combined floor is shown.
- The chain tool shows catalog premium and margin percentages but not the intrinsic/time-value split, so premium still reads as a sticker.

## Proposed UX

- **Options tab** in the Futures desk: a chain grid with strikes down and call/put across, each cell showing premium, days to expiry and a moneyness word (in/at/out). A `Learn` strip explains premium, time value and expiry in one sentence each.
- **Option ticket** after selecting a cell: side, strike, expiry, premium, an intrinsic/time-value two-part bar with both numbers, breakeven line, max gain/loss, and for a short option the margin required and an unlimited-risk sentence for a short call.
- **Payoff strip**: a small profit-versus-price diagram with a text alternative ("at $4.00 you lose the $0.18 premium; above $4.78 you profit").
- **Position card**: mark, premium paid or received, days left, time value remaining, margin used for a short, P&L, and `Settle` / `Close`.
- **Expiry calendar**: expiring positions with reminders at 14, 7 and 1 day and a `Settle`, `Close` or `Let expire` choice with the value estimate.
- **Short-option call card**: required amount, deadline and the same choices as a futures call, never a surprise debit.
- **Lot link** on a position: the insured lot, the floor, and the combined outcome if both are held to sale.
- Primary flow: notice the put suggestion on a lot → open the chain → select a strike → read the split and breakeven → confirm the ticket with premium and max loss → see the position with days left → read the nightly decay line → settle or expire → inspect the receipt.

## Data and server needs

- Extend `OptionPositionView` (`protocol.ts:694-704`) with `expiresDay`, `expiresYearIndex`, `daysLeft`, `marginCents`, `markPriceCents`, `intrinsicCents`, `timeValueCents` and `premiumPaidCents` (or received).
- Project the chain rows from `get_option_contracts` into a typed `OptionChainView`: contract id, kind, underlying, strike range, premium, days left, margin percent and expiry.
- Add option margin and expiry to the deadline/inbox projection, and surface the `OPTION_MARGIN_CALL` notice (`financial-lifecycle.ts:194-201`).
- Extend the `open_option` preview with premium, intrinsic, time value, breakeven, max loss, margin and cash after; extend `settle_option` with a receipt payload (premium, final value, fees, net).
- Add a `Settle` entry to the action catalog so it is not a tool-index secret.
- A lot link needs an engine field relating an option position to an inventory lot; until then the UI can show the underlying crop but must not claim a link.

## Accessibility

- The payoff diagram has a full text description and a data table of price versus profit.
- Time value is a number and a sentence, not only a shrinking bar.
- "Long" and "short" are explained as "you paid" and "you received" on first use.
- Premium and strike always show the unit and quantity basis.
- The chain is a real table with row and column headers and full keyboard support; focus returns to the selected cell.
- Reduced motion disables the split-bar tween and any mark animation; numbers appear at their final values.

## Player mental model and learnability

- **Prerequisites:** the student has a grain lot and has seen a futures or forward price; otherwise a strike has no reference point.
- **Likely misconception:** a put guarantees a profit, or the premium is refunded. The payoff strip shows the premium as the cost of the floor and the max loss for a long option.
- **First success:** buy one put on a lot, read the intrinsic and time-value split, and see the breakeven line on the ticket.
- **Teaching order:** what a put floor is → premium and breakeven → time decay while open → selling a covered call and short margin.
- **Safe practice:** the guided first put uses one strike and one expiry, and the chain is read-only until the ticket is confirmed.

## Usability risks

- **Buying a strike without reading the breakeven** - prevention: breakeven and max loss sit on the ticket beside the premium; recovery: the position card keeps the breakeven line while open.
- **Confusing long and short risk** - prevention: "you paid" and "you received" appear on first use and a short call says unlimited risk in words; recovery: the call card mirrors futures with amount and deadline.
- **Ignoring time decay** - prevention: a nightly "time value lost" line; recovery: the position card shows the value estimate and the expiry countdown.
- **Trust risk - "unmarked" read as worthless** - prevention: an unmarked option says "no mark today" and shows the last known value with its day; recovery: the card explains the missing mark and offers settle only at the engine mark.

## Emotional experience and pacing

- **Before:** the comfort of insurance - a floor under the grain.
- **During:** understanding premium as the price of protection, not a fee to resent; decay should feel like a quiet clock, not a leak.
- **After:** either protection that paid or an honest "the premium bought peace of mind".
- **Peak and ending:** the payoff strip making the trade-off clear is the peak; the settlement receipt is the ending. Remove the feeling that options are a casino.

## Juice and feedback moments

- **Strike selected** (level 1): the intrinsic/time-value bar splits with both numbers; reduced motion: numbers only; sound: none.
- **Option opened** (level 2): the position card appears with the mark and the premium line; reduced motion: static card; sound: none.
- **Expiry day** (level 1): the card says settle, close or expire worthless with the value estimate; reduced motion: same; sound: none.
- **AI cockpit option decision** (level 0-1): the compared strikes, chosen put or call and the mark path appear as static rows tagged `AI`; no split-bar tween; sound: none.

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
- [ ] An unmarked option is labelled and never shown as zero.
- [ ] The same seed produces the same premiums, marks and expiry outcomes.

## Core dependencies (out of scope)

- The premium model (intrinsic plus time value), marks against the live close and margin-call math (`options.ts:188-402`).
- Whether premium is a flat catalog number; if so, the UI must not claim the breakdown is market-derived.
- The option settlement path and cash posting (`advanced-systems.ts:1139-1290`).
- Strike and expiry ladders from the catalog.
- A lot-link field and any assignment/exercise path beyond the current settlement, neither of which exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No option chain screen: `get_option_contracts` is a tool form, so strike comparison is a JSON list rather than a grid.
  - `OptionPositionView` (`protocol.ts:694-704`) drops expiry, margin and mark price even though the engine stores `expiresDay`, `marginCents` and `markPriceCents` (`options.ts:278-294`, `:382-402`); the card cannot show days left or margin.
  - A short option's margin and call are invisible: the call is a notice that is not projected (`financial-lifecycle.ts:194-201`; `records.ts:17-30` skips notices).
  - No time-value line: the nightly mark exists but the player only sees a mark value, not "time value lost: $X".
  - No expiry reminder or calendar, so an option can expire without a decision.
  - No settle action in the catalog and no option-specific receipt; settlement is buried in the tool index.
  - No payoff strip or text alternative; breakeven and max loss are absent from the ticket.
  - The `unmarked` state is rendered as the word "unmarked" (`market-depth.tsx:738-741`), which is honest, but there is no explanation of why or what to do.
  - No lot link, so "insure this lot" cannot be expressed, and no combined floor is shown.
  - The chain tool shows catalog premium and margin percentages but not the intrinsic/time-value split, so premium still reads as a sticker.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
