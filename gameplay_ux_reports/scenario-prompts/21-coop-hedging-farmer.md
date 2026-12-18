# Co-op and price-hedging farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/21-coop-hedging-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Supported on the honesty-critical parts, partially supported overall. The Market desk already renders a contract book with status, delivery slot/day, delivered quantity, price, basis, HTA pricing, shortfall and default markers (`src/_astro/src/components/game/contract-book.tsx:116-235`, `:279-293`), a negotiation room that shows the accepted band and explicitly withholds the reservation price (`:563-617`, `:825-829`), and a PositionBook whose margin-call alert names margin, equity, maintenance floor, cure day and liquidation risk (`src/_astro/src/components/game/market-depth.tsx:1525-1563`). The Money desk shows co-op patronage, retained equity and capital calls (`src/_astro/src/components/game/finance-desk.tsx:1335-1379`). What is missing is the persona's single framing surface: no position ribbon, no co-op join/capital-call/failure action card, no hedge-ticket "what this protects"/worst-case line, and no unified settlement desk receipt.

## What the prompt asks for

- A Market desk with a position ribbon (patronage, contracts, options, futures, reputation), co-op card, contract book, hedge ticket, negotiation room and collections tray.
- Co-op membership: join, meet capital calls on time, split patronage honestly, and see failure/departure effects on equity and NAV.
- Sign forward/HTA contracts at engine-priced terms with delivery slot, unit requirement, fees and shortfall penalties visible.
- Open/settle options and futures with catalog premiums, strikes, margin and engine marks, and know what a margin call means.
- Negotiate within the market band, treating the engine's hidden reservation as a fact of the world.
- Protect reputation by honouring deliveries; see standing changes on later quotes.
- Close the books: patronage, contract receipts, hedge P&L, margins, fees and liabilities in both NAV bases.
- In-dialog receipts for signing and settling with "Do another"; cash before → after and margin after beside confirm.
- Warnings: capital call due, delivery window near, margin call, option expiry, shortfall risk, co-op failure.
- Accessibility: keyboard table for the option chain, text summary for charts, word-only gain/loss, 360 px contract cards, axe-clean, no hidden reservation ever rendered.

## Current UX support

Legend: yes = complete; partial = reachable but missing framing, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position ribbon (patronage, contracts, options, reputation) | partial | partial | partial | Market header chips count open contracts and positions (`market-desk.tsx:956-961`); co-op capital is a separate Money panel (`finance-desk.tsx:1335-1379`); no combined ribbon. |
| Co-op card: membership, calls, patronage, failure | partial | yes | partial | Patronage/retained equity/capital call/due day read by `coopCapital` (`finance-plan.ts:634-680`) and rendered (`:1335-1379`); no join/call/failure action card. |
| Contract book with slot, units, price, basis, fees, penalty | yes | yes | partial | Contract row and default/fee/appeal bands (`contract-book.tsx:116-235`, `:279-293`). |
| Forward/HTA terms and shortfall before signing | partial | yes | partial | Book shows terms after signing; no dedicated sign-preview line for fees/shortfall. |
| Option/futures ticket: premium, margin, worst case | partial | yes | partial | PositionBook shows premium, strike, mark, margin floor (`market-depth.tsx:1564-1686`); no "worst case" or "what this protects" line. |
| Margin call: amount, cure days, consequence | yes | yes | partial | Alert states margin, equity, floor, call amount, cure day and "add margin or reduce the position before liquidation" (`market-depth.tsx:1529-1562`). |
| Negotiation band shown, reservation hidden | yes | yes | partial | Band min/max and "Use nearest valid amount" (`contract-book.tsx:563-617`); hidden fields explicitly withheld (`:825-829`). |
| Reputation effect on next quote | partial | partial | partial | Buyer standing shown with price split (`market-desk.tsx:1289`, `:1116`); no line stating the multiplier on a specific quote. |
| Settlement receipt marks settled vs estimate | yes | yes | n/a | `MoneyValue state` and ticket waterfall (`game-ui.tsx:355-495`, `settlement-preview.ts`); settlement board at `market-desk.tsx:1310`. |
| Collections tray / default notice / appeal | partial | yes | partial | Receivables table and default haircut note (`contract-book.tsx:301-393`); no collections tray with "clears tonight". |
| NAV in both bases / co-op equity once | partial | partial | partial | NAV buckets deduped (`finance-plan.ts:443-478`); co-op equity read separately, no two-base view. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Accessibility: chain table, arrow-key rows, word gain/loss | partial | partial | n/a | Market lists use `react-window` with focus handling (`market-desk.tsx:963-968`, `:1174-1196`); no explicit worst-case text summary. |

## Gaps

- **No position ribbon.** Patronage, contracts, options, futures and reputation live in three different panels; the player cannot read standing at a glance.
- **No co-op membership card.** Join/capital call/failure/departure are engine tools (`src/farmbench/tools/registry/finance.ts:2128` `join_coop`) with no Guided Farm card; the Money panel is read-only.
- **No hedge-ticket decision surface.** `open_option`/`buy_futures` are curated actions (`action-catalog.ts:860`, `:874`) but there is no "what this protects", worst case, or liquidation line on a single ticket.
- **Worst case is implied, not stated.** PositionBook shows break-even and margin cover (`market-depth.tsx:1662-1686`) but never a worst-case loss figure.
- **No collections tray.** Receivables and defaults are on a tab (`contract-book.tsx:301-393`), not a Night clearing tray.
- **No two-base NAV view.** Buckets are one basis (`finance-plan.ts:443-478`).
- **Raw ids on cards.** Contract, position and session ids are `font-mono` primary labels (`contract-book.tsx:147`, `market-depth.tsx:1569`, `:1643`).
- **Offer composer uses a free number input** with only `$` label and a band note (`contract-book.tsx:564-615`); it lacks a bounded stepper and explicit unit chip on the value.
- **Disabled accept reason not on the button.** `canSettle` depends on status and agreed price (`contract-book.tsx:639-644`) but the reason is not printed on the control itself.
- **AI cockpit generic.** No call/margin-event view with rejection codes (`AIScreen.tsx:633-645`).

## Proposed UX

- **Position ribbon** across the top of the Market desk: patronage estimate (labelled estimate), open contracts, option/futures positions, margin posted, and reputation with its effect on the next quote as a line. Reuse existing chips at `market-desk.tsx:956-961`.
- **Co-op card:** equity, shares, capital calls with dates, patronage split, failure-risk note and member actions driven by the existing tool views; read from `coopCapital` (`finance-plan.ts:634-680`) so no number is invented.
- **Contract book** keeps its existing rows but gains a pre-sign preview with engine price, fees, delivery units and shortfall penalty, ending on the shared receipt with "Sign another" (`action-dialog.tsx:1129`).
- **Hedge ticket:** one card per instrument showing cash before → after, margin after, premium, strike, "what this protects" and an explicit worst-case line including forced liquidation. Mark unrealized values `state="estimate"` until the Night mark, reusing `MoneyValue` (`game-ui.tsx:483-495`).
- **Negotiation room:** keep the band indicator and rounds/expiry; keep the reservation hidden with the current copy (`contract-book.tsx:825-829`), and add a visible reason on any disabled Accept button.
- **Collections tray:** receivables, contract receipts, default notices with haircut/appeal and a "clears tonight" marker from the Night slice.
- **Settlement receipt:** reuse the ticket waterfall and line labels (`settlement-preview.ts`, `game-ui.tsx:355-495`) with every line marked settled or estimate, and add the two NAV bases below.
- **Empty state:** "No contracts yet. The co-op card starts your membership; the contract book shows today's offers."
- Progressive disclosure: ribbon always; book/ticket one layer; raw tool forms in More tools. No new desk is required.

## Data and server needs

- Type `desks.community.coop` (`protocol.ts:2746` is `unknown`) to publish membership, shares, equity, capital calls with due days, patronage split and failure state; keep reputation/`regulatorStanding` typed too.
- Publish the position ribbon from the existing `sales.marketPositions` and `marketing` projections (`observation.ts:967-991`), adding worst-case and protection-purpose text derived from published premium/margin values only.
- Publish negotiation band min/max, rounds, expiry and status while keeping reservation and walk-away withheld server-side (`protocol.ts:2808-2809`, `observation.ts:772-859`).
- Publish delivery slots, unit requirements, fees and shortfall penalties on contract rows; publish settlement lines with settled/estimate basis (`basis` disclosure at `protocol.ts:4778-4779`).
- Add a Night collections slice: what clears tonight, what waits on a buyer, default haircuts and appeal evidence.
- Redaction: only RNG-seed keys are dropped (`observation.ts:255-268`); the hidden reservation is withheld by design, not by seed redaction, and must never appear in a projected field.

## Accessibility

- Option chain is a keyboard-reachable table with arrow-key rows (`market-desk.tsx:963-968` demonstrates the list focus pattern); charts get text summaries and a table toggle.
- No colour-only gain/loss: sign, arrow and word ("+$2,400", "Loss") matching the visible text.
- Units everywhere: bushels, contracts, cents/bu, $ margin, written dates; tabular figures.
- Reduced motion turns off tickers and count-ups; the final mark is shown.
- 8th-grade copy; add handbook entries for basis, HTA, margin call, patronage and reservation ("the lowest price the buyer will take, which you cannot see").
- 360 px: one contract per card, option chain scrolls inside its own table container, 44 px strike/accept targets, axe-clean, and Escape returns focus to the originating position (`action-dialog.tsx:264-285`).

## Player mental model and learnability

- **Prerequisites:** a sale has quantity, price and buyer; a contract commits you; a price can move before delivery.
- **Likely misconception:** locking a futures price locks everything, or a hedge cannot lose. The ticket must separate futures price, basis and fees and show the worst case; the settlement receipt is the correction.
- **First success:** joining the co-op and signing one forward contract, then seeing it in the book with its delivery slot.
- **Teaching order:** membership → forward → delivery/collection → basis/HTA → option → margin → negotiation → reputation.
- **Safe practice:** practice mode; every contract/hedge has a preview and a position can be inspected before settling.

## Usability risks

- **Premium mistaken for maximum loss** - prevention: worst case including margin and liquidation on the ticket; recovery: realized P&L stays on the position row.
- **Forward thought to lock final price** - prevention: row separates futures, basis and fees (`contract-book.tsx:175-185`); recovery: settlement receipt.
- **Reputation assumed cosmetic** - prevention: next-quote line names standing effect; recovery: collections tray explains the change.
- **Negotiation gamed against a hidden number** - prevention: band shown, reservation never displayed (`contract-book.tsx:825-829`); recovery: rounds and expiry bound the attempt.
- **Trust risk - margin requirement read as settled** - prevention: label "at today's mark", never a final figure before Night (`market-depth.tsx:1581-1587`); recovery: settlement receipt restates it.
- **Disabled Accept with invisible reason** - prevention: button says "locked", "expiring" or "awaiting mark" on its face; recovery: row links to mark or expiry.

## Emotional experience and pacing

- **Before:** market anticipation with a hint of nerves - prices move and there is something at stake.
- **During:** sharp focus comparing offers, reading the ticket, deciding whether to lock.
- **After:** satisfaction at a priced contract or settled hedge; sober check of a margin call.
- **Peak and ending:** first fully understood settlement - price, basis, fees, net; ending is the season reconciliation in both NAV bases. Remove casino randomness: every position has a stated purpose and worst case.

## Juice and feedback moments

- **Contract signed** (level 2): row locks with a seal chip and terms fold into a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report-day price step** (level 1): board ticks with a neutral tone, colour never alone; reduced motion: static value with arrow; sound: none.
- **Hedge settled** (level 2): position closes and P&L settles into the margin row; reduced motion: final values; sound: soft ledger click, opt-in.
- **Delivery collected** (level 3): receivable clears and row turns "Settled"; reduced motion: static settled row; sound: quiet coin, opt-in.
- **Margin call** (level 2): calm red card with amount, cure days and liquidation risk; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Can a student distinguish basis from futures price before the first contract, or does it need its own lesson? The book prints both without teaching the difference.
- Should the hidden reservation be revealed after a negotiation ends, to teach? The current build never reveals it.
- Is a co-op failure too harsh a first-season lesson, or the memorable one?

## Acceptance criteria

- [ ] No JSON/tool names or contract/position ids on player surfaces; ids only in the book disclosure.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Contract row separates futures price, basis, fees and penalty with slot and unit requirement (`contract-book.tsx:175-195`).
- [ ] Ticket shows premium/margin, worst case and liquidation rule before confirm.
- [ ] Margin call names amount, cure days and consequence (`market-depth.tsx:1547-1558`).
- [ ] Negotiation shows rounds, expiry and band but never the reservation (`contract-book.tsx:825-829`).
- [ ] Buyer default shows haircut, appeal path and standing effect (`contract-book.tsx:279-293`).
- [ ] Co-op equity, calls and patronage appear in NAV once, in the correct bucket.
- [ ] Receipt marks each line settled or estimate and matches the ledger.
- [ ] Every hedge number bounded, unit-labelled and defaulted from the engine mark where safe.
- [ ] Ticket shows cash before → after and margin after; ends in a receipt with repeat.
- [ ] Market desk axe-clean, no page-level overflow at 360 px, Escape returns focus to the position.
- [ ] A test names the behaviour: the band indicator never renders the reservation, at any round.

## Core dependencies (out of scope)

- Co-op equity/calls/patronage/failure write-downs, forward pricing, basis bands, fees, shortfall/default haircuts, option premiums/marks/exercise/expiry/liquidation, negotiation bands and reservation, reputation multipliers, and NAV are engine, catalog and scoring authority (`src/farmbench/...`). The UI displays published results only.
- Typing `desks.community.coop` (`protocol.ts:2746`) is a server projection need, listed above; it does not require revealing any hidden engine value.
