# Used equipment sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/48-used-equipment-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk already shows condition, hours, book and resale value, work-order bindings and an auction-dependency check, and `sell_machine` settles an engine quote with commission and transport, but the guided sale is a bare machine picker with no condition-scaled quote block, no channel comparison, no finish-or-reassign path, and a receipt that truncates before the gain or loss.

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
| Machine card with condition, hours, book, resale, status | yes | partial | partial | Dossier entries include resale and book (`equipment-desk.tsx:673-720`); rows show condition, down and repair badges (`:239-280`); the AI side is only a grouped decision trace (`decision-trace.ts:55-60`) |
| Condition as bar + word + percentage | partial | partial | no | Condition is a numeric metric with a tone (`equipment-desk.tsx:118-120`, `:271-278`, `:1202-1207`); no word such as `good` and no bar |
| Sell sheet with quote, channel, fees, net, book, gain/loss | partial | partial | partial | `sell_machine` returns every line (`machinery.ts:1605-1620`), but only after Review; the form summary has no case for it (`action-summary.ts:449-488`) and no sell sheet component exists |
| Channel comparison (direct vs auction) | partial | partial | no | Two separate catalog verbs (`action-catalog.ts:767-773`, `:1221-1227`); no side-by-side net estimate, and the auction reserve field is in the form (`action-fields.ts:890-893`) |
| In-use binding with finish/reassign | partial | partial | no | `Auction check` lists dependent orders and fields (`equipment-desk.tsx:1805-1846`, `machine-dossier.ts:691-748`); `sell_machine` refuses with `MACHINE_IN_USE` and `enablingTool: cancel_work_order` (`machinery.ts:1514-1528`) - no finish or reassign verb |
| Repair preview cost versus resale gain | partial | partial | no | Repair quote rows show parts, labour, total and downtime (`equipment-desk.tsx:721-737`); no resale gain or pay-off warning |
| Receipt states gain/loss and net worth | partial | partial | partial | The receipt keeps only four cents rows (`action-dialog.tsx:905-910`), so book value and gain/loss are cut; no NAV line is returned by `sell_machine` (`machinery.ts:1605-1620`) |
| Machine picker by name, year, hours, condition | partial | partial | no | Options are `name (machineId)` (`entity-options.ts:454-458`); hours and condition are not in the option |
| Auction listing view with reserve and hammer estimate | partial | partial | partial | The `Auctions` slice has reserve, book, gross estimate and reserve-met (`observe-views.ts:1479-1515`, `market-desk.tsx:1039-1043`); its `settle_machine_auction` verb has no catalog action to open |
| Failed sale leaves the shed unchanged and explains | yes | yes | partial | Every refusal returns the original state with a code and enabling tool (`machinery.ts:1490-1528`) |
| In-use badge and booking board | yes | partial | no | `MachineRow` badges (`equipment-desk.tsx:239-280`) and the booking board with days left (`:1669-1715`) |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No sell sheet. `Sell equipment` opens the generic action dialog with one machine picker (`action-fields.ts:697-699`); the quote, fees, book and gain/loss appear only after Review, and the live summary never shows them (`action-summary.ts:449-488`).
- The receipt truncates the story. `moneyLines` keeps the first four cents keys (`action-dialog.tsx:905-910`), so `bookValueCents`, `gainCents` and `lossCents` from `machinery.ts:1605-1620` are dropped exactly when they matter.
- No net-worth statement on the receipt, and `sell_machine` does not return a NAV delta (`machinery.ts:1605-1620`), so the prompt's "net-worth change is stated" cannot be met yet.
- No channel comparison. Direct sale and auction listing are different verbs with different fields; nothing shows both net estimates side by side.
- The binding path is a refusal, not a resolution: `MACHINE_IN_USE` names the orders and points at `cancel_work_order` (`machinery.ts:1514-1528`); there is no `Finish the job` or `Reassign to` picker, even though the booking board and machine list are already in context (`equipment-desk.tsx:1669-1715`).
- Repair economics are half-shown: the repair quote has cost and downtime (`:721-737`) but no post-repair resale, so `Repairing would raise resale by more than it costs` cannot be said.
- Condition has no word, only a percentage and a tone colour (`:118-120`); the accessible name standard wants `good, 72%`.
- The machine picker exposes the raw `machineId` (`entity-options.ts:454-458`).
- The auction slice can dead-end: it offers `settle_machine_auction` (`observe-views.ts:1514`), but `openTool` only finds catalog actions (`market-desk.tsx:693-702`) and no `settle_machine_auction` action exists (`action-catalog.ts`, none).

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

- `sell_machine` already returns `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents` and `lossCents` (`machinery.ts:1605-1620`); add `navDeltaCents` or a before/after NAV pair so the receipt can state the net-worth change.
- The auction listing result already carries `dealerQuote` (`machinery-auction.ts:118-123`); publish the hammer band and reserve odds as a typed slice so the reserve field is guided.
- Add catalog actions for `settle_machine_auction` and `relist_machine_auction` (`machinery-auction.ts:131`, `:359`), or drop the enabling button from the slice.
- A `reassign` path needs the eligible-machine list and work-order days left, both already in `TurnContext` (`context.workOrders`, `context.machines`).
- Keep price-like caller args ignored and echoed (`machinery.ts:1494-1497`); the UI shows only engine values.

## Accessibility

- Keyboard path: shed list -> machine tabs -> Valuation -> Sell this machine -> channel group -> binding buttons -> Confirm -> receipt; Escape closes with a discard guard and returns focus to the machine card.
- The condition bar's accessible name is the word plus percentage (`good, 72%`); gain or loss is announced with its sign and word, not only colour.
- At 360 px the sell sheet stacks quote, fees, net and gain/loss above a sticky footer; the machine tabs become a scrollable row with no page overflow; every button is at least 44 px.
- Money is tabular; hours and acres carry units.
- Reduced motion removes the shed-door animation and the receipt rise.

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

- Condition, hours, book value and resale formulas are engine values (`machinery.ts:1992-2020`); the UI displays them.
- Work-order binding and machine state come from the machinery/work-order system (`machinery.ts:1514-1528`).
- Gain/loss accounting and the machinery NAV bucket come from the finance/scoring engines.
- Auction versus direct channel pricing depends on the market engine (`machinery-auction.ts:27-130`).
