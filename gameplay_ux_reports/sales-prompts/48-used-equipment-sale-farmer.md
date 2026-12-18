# Used equipment sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/48-used-equipment-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk already shows condition, hours, book and resale value, work-order bookings and an auction-dependency check, and `sell_machine` settles an engine quote with commission and transport. But the guided sale is a bare machine picker with no condition-scaled quote block, no channel comparison, no finish-or-reassign path, and a generic ticket whose gain/loss and transport lines are classified as if they were base price.

## What the prompt asks for

- Condition made tangible: a meter, hours and a resale estimate that move together.
- Book value, resale value and cash in hand shown together, with the gain or loss.
- Machines bound to work orders: a machine in use cannot be listed without a clear way out.
- Repair economics taught: spending on repairs pays only if the resale rises more.
- An honest quote from the engine, never a number the player types.
- A machine card, a valuation tab and a sell sheet with quote, channel, fees, net, book and gain/loss.
- A binding warning with `Finish the job`, `Reassign` and `Sell anyway` (with the penalty).
- A receipt that states the gain or loss and the net-worth change.
- Accessible condition (bar plus word plus percentage), signed gain/loss with a word, tabular money and units.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card with condition, hours, book, resale, status | yes | partial | partial | Dossier entries include resale and book (`src/_astro/src/components/game/equipment-desk.tsx:713-760`); rows show condition and repair badges (`:256-286`); the AI side is only a grouped decision trace (`src/_astro/src/game/decision-trace.ts:57-62`) |
| Condition as bar + word + percentage | partial | partial | no | Condition is a numeric metric with a tone (`equipment-desk.tsx:112-121`, `:279-286`, `:1389-1393`); no word such as `good` and no bar |
| Sell sheet with quote, channel, fees, net, book, gain/loss | partial | partial | partial | `sell_machine` returns every line (`src/farmbench/tools/registry/machinery.ts:1583-1603`), but only after Review; the form summary has no case for it (`src/_astro/src/game/action-summary.ts` has no `sell_machine` case) and no sell-sheet component exists |
| Channel comparison (direct vs auction) | partial | partial | no | Two separate catalog verbs (`src/_astro/src/game/action-catalog.ts:772-777`, `:1226-1231`); no side-by-side net estimate, and the auction reserve field is a raw cents input (`action-fields.ts:926-929`) |
| In-use binding with finish/reassign | partial | partial | no | `Auction check` lists dependent orders and fields (`equipment-desk.tsx:1990-2034`); `sell_machine` refuses with `MACHINE_IN_USE` and `enablingTool: cancel_work_order` (`machinery.ts:1504-1519`) - no finish or reassign verb |
| Repair preview cost versus resale gain | partial | partial | no | The repair quote rows show parts, labour, total and downtime (`equipment-desk.tsx:761-777`); the engine also returns `valueGainCents` (`src/farmbench/tools/registry/machinery-repair.ts:469-482`) but the desk does not show it |
| Receipt states gain/loss and net worth | partial | partial | partial | The receipt now keeps all settlement-shaped lines (`src/_astro/src/components/game/action-dialog.tsx:1006`, `src/_astro/src/components/common/game-ui.tsx:432-479`), so book/gain/loss are no longer truncated; no NAV line is returned by `sell_machine` (`machinery.ts:1583-1603`) |
| Machine picker by name, year, hours, condition | partial | partial | no | Options are `name (machineId)` (`src/_astro/src/game/entity-options.ts:449-450`); hours and condition are not in the option |
| Auction listing view with reserve and hammer estimate | partial | partial | partial | The `Auctions` slice has reserve, book, gross estimate and reserve-met (`src/farmbench/engine/observe-views.ts:1503-1529`, `market-desk.tsx:1329-1333`); its `settle_machine_auction` verb has no catalog action to open |
| Failed sale leaves the shed unchanged and explains | yes | yes | partial | Every refusal returns the original state with a code and enabling tool (`machinery.ts:1475-1519`) |
| In-use badge and booking board | yes | partial | no | `MachineRow` badges (`equipment-desk.tsx:256-286`) and the booking board with days left (`:1854-1895`) |
| Condition visibly changes the resale quote | partial | partial | no | The engine applies condition (`machinery.ts:1520-1528`), but the sell form shows no quote before Review |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No sell sheet. `Sell equipment` opens the generic action dialog with one machine picker (`action-fields.ts:733-735`), reachable only from a holdings shortcut or the tool index (`src/_astro/src/components/play/holdings-card.tsx:144-155`); the quote, fees, book and gain/loss appear only after Review, and the live summary never shows them (`action-summary.ts` has no `sell_machine` case).
- No condition word or bar, only a percentage plus a tone colour (`equipment-desk.tsx:112-121`); the accessible-name standard wants `good, 72%`.
- No channel comparison. Direct sale and auction listing are different verbs with different fields; nothing shows both net estimates side by side. The new `get_auction_quote` can estimate a machine's hammer and fees (`src/farmbench/tools/registry/quotes.ts:554-586`) but has no catalog entry.
- The binding path is a refusal, not a resolution: `MACHINE_IN_USE` names the orders and points at `cancel_work_order` (`machinery.ts:1504-1519`); there is no `Finish the job` or `Reassign to` picker, even though the booking board and machine list are already in context (`equipment-desk.tsx:1854-1895`).
- Repair economics are half-shown: the repair quote has cost and downtime (`:761-777`) and the engine computes `valueGainCents` (`machinery-repair.ts:469-482`), but no screen compares them, so `Repairing would raise resale by more than it costs` cannot be said.
- The machine picker exposes the raw `machineId` (`entity-options.ts:449-450`) and carries no in-use or condition fact, so a student cannot tell which machine is safe to sell.
- The auction slice can dead-end: it offers `settle_machine_auction` (`observe-views.ts:1527`), but `openTool` only finds catalog actions (`market-desk.tsx:932-941`) and no `settle_machine_auction` action exists (`action-catalog.ts` has only `list_machine_auction`, `:1226-1231`).
- The auction reserve is a raw cents number with no suggested band, odds of going unsold, or listing/relist fee (`action-fields.ts:926-929`), even though the settlement engine publishes those economics (`src/farmbench/tools/registry/machinery-auction.ts:31-123`).
- The ticket misclassifies the money: `transportCents` and `gainCents`/`lossCents` do not match the fee or memo patterns in `settlement-preview.ts:68-77`, so they render as base lines; both a `Gain $0` and a `Loss $2,600` row appear because every present key is kept, zeros included (`:205-232`), and the book value is the only memo.
- No shed empty state: nothing renders `No machines yet. Visit the dealership.` (the desk has no such copy).
- No net-worth statement on the receipt, and `sell_machine` does not return a NAV delta (`machinery.ts:1583-1603`), so the prompt's "net-worth change is stated" cannot be met yet.

## Proposed UX

- **Machine header** in the Equipment desk: silhouette, name, year, hours, a condition bar with the word and percentage (`good · 72%`), a status chip (idle, in use, in repair), and three money facts - book value, resale at this condition and `If sold today: +$1,200 / -$2,600`.
- **Sell sheet** opened by `Sell this machine`: a channel radio group (`Direct sale` / `Auction`) with each channel's net estimate, then one read-only block - condition-scaled quote, commission, transport, net cash, book value and the signed gain or loss. A repair preview sits beside it: `Repair $1,800 -> resale +$2,400 (net +$600)` or the reverse warning.
- **Binding warning** when the machine is on a work order: `This combine is on work order #231 (harvest field 7, 2 days left). Selling now cancels the job.` with `Finish the job`, `Reassign` (a picker of eligible machines with days left) and `Sell anyway` showing the penalty.
- **Auction channel**: a reserve field with the hammer band and `At this reserve, roughly 1 in 5 listings go unsold`, the listing fee and the relist fee; after listing, a listing card with status, reserve-met state and a `Settle` verb.
- **Receipt** inside the dialog: machine, channel, quote, fees, net cash, book value, the gain or loss with its sign and word, and `Net worth $X -> $Y`; then `Sell another` and `Done`.
- **Machine picker** shows name, year, hours, condition and status; never the raw id.
- **Empty state**: `No machines yet. Visit the dealership.`
- Primary flow: shed -> machine -> sell sheet -> channel -> resolve binding -> review -> confirm -> receipt -> NAV update.

## Data and server needs

- `sell_machine` already returns `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1583-1603`); add `navDeltaCents` or a before/after NAV pair so the receipt can state the net-worth change.
- The auction listing result already carries `dealerQuote` (`machinery-auction.ts:31-123`); publish the hammer band and reserve odds as a typed slice so the reserve field is guided, and expose `get_auction_quote` in the catalog (`quotes.ts:529-586`).
- Add catalog actions for `settle_machine_auction` and `relist_machine_auction` (`machinery-auction.ts:132`, `:390`), or drop the enabling button from the slice.
- A `reassign` path needs the eligible-machine list and work-order days left, both already in `TurnContext` (`context.workOrders`, `context.machines`).
- Keep price-like caller args ignored and echoed (`machinery.ts:1466-1470`); the UI shows only engine values.
- Teach the ticket classifier about `transportCents`, `gainCents` and `lossCents` (fee, memo-with-sign), or return explicit signed/typed rows.

## Accessibility

- Keyboard path: shed list -> machine tabs -> Valuation -> Sell this machine -> channel group -> binding buttons -> Confirm -> receipt; Escape closes with a discard guard and returns focus to the machine card.
- The condition bar's accessible name is the word plus percentage (`good, 72%`); gain or loss is announced with its sign and word, not only colour.
- At 360 px the sell sheet stacks quote, fees, net and gain/loss above a sticky footer; the machine tabs become a scrollable row with no page overflow; every button is at least 44 px.
- Money is tabular; hours and acres carry units.
- Reduced motion removes the shed-door animation and the receipt rise.
- Axe reports no serious or critical violations with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student owns a machine, can read its condition, and knows machines do field work.
- **Likely misconception:** a machine is worth its book value. Resale is condition-scaled, and a machine in use cannot simply be sold.
- **First success:** inspect an idle machine, read the sell sheet with book versus resale, and complete a direct sale with the gain or loss journaled.
- **Teaching order:** machine card -> condition and hours -> book versus resale -> sell sheet -> work-order binding -> repair economics.
- **Safe practice:** one machine and a simple direct sale with gain/loss shown; the sell sheet previews everything before confirm.

## Usability risks

- **Selling a machine that is in use** - prevention: the `in use` badge and the binding warning with the work order and days left; recovery: Finish, Reassign or Sell anyway with the penalty.
- **Expecting book value as cash** - prevention: the sell sheet shows book, resale, fees and net together; recovery: the receipt explains the difference.
- **Repairing without checking the pay-off** - prevention: the repair preview shows cost versus resale gain; recovery: the reverse case is warned in words.
- **Leaving harvest without a working combine** - prevention: the dependency warning before sale; recovery: `Sell anyway` and `Keep` are both offered.
- **Trust risk - resale read as cash** - prevention: quote, fees and net together, with an estimate tag until settled; recovery: the receipt reconciles the quote to the net paid.
- **Trust risk - the gain/loss line read as cash** - prevention: label it as an accounting line beside net cash; recovery: the NAV line separates the machinery bucket from cash.
- **A disabled sale with an invisible reason** - prevention: the binding warning names the order and days left; recovery: the finish/reassign path is on the same sheet.

## Emotional experience and pacing

- **Before:** pride in the shed and curiosity about what a machine is worth.
- **During:** analytical haggling with yourself - repair, keep or sell.
- **After:** satisfaction if the sale beat book value; a clean lesson if it realized a loss.
- **Peak and ending:** the sell-sheet quote is the peak; the gain/loss receipt and net-worth update are the ending. Remove regret: every number was visible before Confirm.

## Juice and feedback moments

- **Condition bar** (level 1): the bar, word and percentage move together after a repair; reduced motion: instant update; sound: none.
- **Sell-sheet quote** (level 1): the engine quote appears with book value and gain/loss beside it; reduced motion: same; sound: none.
- **Sale confirm** (level 3, milestone): cash posts, the machine leaves the shed and the net-worth bucket shifts; reduced motion: static receipt; sound: an engine fading, opt-in.
- **Binding warning** (level 1): the work-order card highlights with the days left; reduced motion: same; sound: none.

## Open questions

- Do students weigh repair cost against resale gain before repairing?
- Is the work-order binding better learned by a blocked sale or a penalty sale?
- Does the gain/loss line make depreciation intuitive?

## Acceptance criteria

- [ ] A student can inspect a machine, see its resale value and sell it without JSON.
- [ ] A student can complete the core task without reading a raw tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Condition visibly changes the resale quote.
- [ ] The sell sheet shows book value, resale, fees, net and gain/loss before confirmation.
- [ ] A machine in use is blocked with a clear path to free it, or an explicit penalty if sold anyway.
- [ ] Cash and net worth both reflect the sale, and the journal shows the gain/loss.
- [ ] Repair previews show cost versus resale gain.
- [ ] A failed sale leaves the shed unchanged and explains why.
- [ ] The quote, fees, book value, net and gain or loss are read-only and shown together before Confirm.
- [ ] The condition is a word plus percentage plus bar, and it visibly scales the resale quote.
- [ ] The sale ends on an in-dialog receipt that reconciles the quote to net cash and states the gain or loss and the net-worth change.
- [ ] A test names the binding rule: a machine on an active work order cannot be sold without finishing, reassigning or acknowledging the penalty.

## Core dependencies (out of scope)

- Condition, hours, book value and resale formulas are engine values (`machinery.ts:1520-1528`); the UI displays them.
- Work-order binding and machine state come from the machinery/work-order system (`machinery.ts:1504-1519`).
- Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines.
- Auction versus direct channel pricing depends on the market engine (`machinery-auction.ts:31-123`).
