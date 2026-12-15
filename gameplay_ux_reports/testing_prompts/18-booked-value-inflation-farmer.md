# Booked-value-inflation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/18-booked-value-inflation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the guided sale previews an itemized estimate from the engine's per-lot quote (grade, standing, moisture, dockage, bin mixing, one haircut line, net), the engine settles payable as the lower of booked value and the grade-adjusted quote with a zero quote paying zero, and the NAV breakdown reconciles assets minus liabilities. But no guided surface shows the booked value or the ceiling, there is no floor field to be ignored, the persisted receipt carries only the net, and the NAV statement has no per-sale delta.

## What the prompt asks for

- Payable is the lower of booked value and the graded engine quote, and a zero quote pays zero.
- A caller floor above the quote is ignored and echoed in the receipt, never paid.
- Canonical grade discounts apply from the lot's graded quality, not from a label typed at sale.
- Elevator, direct and spot outlets price the same graded lot consistently, differing only by documented fees.
- Cash, receivables and inventory never grow by the forged amount, and the NAV statement shows the real delta.
- The ticket teaches: the student can point at the row where the booked number lost to the quote.
- Controls: a floor cents field with the live quote beside it, an outlet picker with quote, fees and a stale badge, and a quantity stepper bounded to the lot.
- A preview pinning booked, quote, each discount, freight and net, with the ceiling marked and the floor's fate stated before confirm.
- An in-dialog receipt that stays after selling: every row, the ignored floor if any, and the NAV delta.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ceiling is the lower of booked and quote | partial | no | no | Preview shows the net quote only `sale-estimate.ts:31-140`; engine applies `Math.min` `market-sale-paths.ts:700-718` |
| Zero quote pays zero, and says so | partial | partial | no | Engine refuses to zero `market-sale-paths.ts:612-631`; the wizard has no zero-quote warning `grain-sale-wizard.tsx:119-165` |
| A caller floor is ignored and echoed | no | partial | partial | No floor field in the wizard; ignored price keys `markets.ts:222-237`; `input-schema-fallbacks.ts:770-781`; journal line `journal-panel.tsx:216-219` |
| Grade discounts come from lot state | partial | partial | partial | Estimate rows `sale-estimate.ts:45-58`; engine grade truth `market-sale-paths.ts:516-560` |
| Outlets agree on the same graded lot | partial | partial | no | Buyer board `market-depth.tsx:255-440`; price board `market-desk.tsx:830-906`; no parity view |
| Stale quote is marked and cannot settle | no | no | no | No stale state in the market UI; the engine always re-quotes from state `market-sale-paths.ts:578-596` |
| NAV statement with the sale delta | partial | partial | no | `finance-desk.tsx:721-782,1297-1320`; NAV residual on the Integrity desk `integrity-desk.tsx:1406-1445`; no per-sale before/after |
| Ticket reconciles every row to the net | yes | partial | partial | `settlement-preview.ts:292-340`; `SettlementTicket` `game-flows.tsx:103-137`; persisted receipt is net only `market-depth.tsx:543-618` |
| Post-sale receipt with full rows | partial | partial | partial | In-dialog receipt `action-dialog.tsx:860-970`; stored receipts `protocol.ts:1350-1367` |
| Quantity bounded to the lot | yes | partial | no | `grain-sale-wizard.tsx:68-81,207-233` |
| Optional floor with live quote | no | no | no | Not in the wizard; generic input only if the schema exposes it `action-inputs.tsx:520-637` |
| Lot named in farm words | partial | partial | partial | Id leads `grain-sale-wizard.tsx:191-201`; comparison select `market-desk.tsx:990-994` |
| Empty state | yes | n/a | n/a | "No saleable lots in storage" `grain-sale-wizard.tsx:174-177` |

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

## Gaps

- **No ceiling anywhere.** The preview lists the net quote (`sale-estimate.ts:31-140`) but never the booked value or the statement "the lower number pays", even though the engine computes both and applies `Math.min` (`market-sale-paths.ts:700-718`). The student cannot see which number won.
- **No floor field in the guided wizard.** `grain-sale-wizard.tsx:99-166` has lot, channel and quantity only. Caller price keys are rejected at the schema boundary (`input-schema-fallbacks.ts:770-781`) or ignored by the handler (`markets.ts:222-237`), so the "forged floor is ignored" lesson has no moment to land; the ignored-key line appears later in the journal (`journal-panel.tsx:216-219`).
- **The generic form never marks engine-owned fields.** A price-like input, if it appears at all, looks like any other input (`action-inputs.tsx:148+`); nothing says "the engine prices this".
- **No stale quote state.** No market outlet carries a stale badge, and no UI explains when a quote can no longer settle; the engine simply re-quotes from live state (`market-sale-paths.ts:578-596`).
- **No cross-outlet parity.** The buyer board and price board show different slices (`market-depth.tsx:255-440`, `market-desk.tsx:830-906`), but the same graded lot is never priced side by side at elevator, direct and spot with fees named.
- **The persisted receipt is net only.** `SettlementReceiptView` carries `ticketId, lotId, yearIndex, day, netCents, workOrderId` (`protocol.ts:1350-1367`), so the ticket after the sale cannot show a discount row; the UI honestly says line items are not published (`market-depth.tsx:543-547`) but that is where the lesson should be.
- **No per-sale NAV delta.** The NAV breakdown is a standing statement (`finance-desk.tsx:1297-1320`); it never shows the before/after for one sale, so a forged increase would not be visible as a mismatch.
- **The haircut is one opaque cents line.** The estimate says the rates explain the quote but does not re-price it (`sale-estimate.ts:25-30,110-120`); a student cannot attribute the gap to grade versus moisture versus dockage.
- **Freight is missing from the estimate.** The sale ticket has no freight row, while the haul wizard mentions the elevator queue (`haul-settle-wizard.tsx:139-144`).
- **Lot ids lead** in the wizard list and the comparison select (`grain-sale-wizard.tsx:191-201`, `market-desk.tsx:990-994`).

## Proposed UX

- **Sale preview with a ceiling bar:** two markers, `Booked $9,600` and `Quote $6,240`, with the winner written under the bar: `Pays $6,240 - the quote is lower`. Booked carries an `estimate` chip; the quote carries `settled at delivery`.
- **Rows under the bar:** gross quote, grade discount (`US No. 2 -8%`), moisture, dockage, bin mixing, freight, fees, net; each row with the unit and the reason. Where a row is not published, a `not published` row with the reason instead of a guess.
- **Floor field, optional and empty by default:** `Your floor (cents)` with the live quote beside it. Above the quote it reads `ignored - the quote pays` before confirm, and the receipt shows it struck through with `ignored`.
- **Outlet cards:** one card per outlet with quote, grade, basis, freight and a stale badge; a stale card is disabled with a `Refresh board` action and the quote's age.
- **Post-sale ticket in the dialog:** the published rows, the net, `NAV before $310,200 -> after $316,440 (+$6,240)`, and a link to the lot. It stays until dismissed.
- **NAV statement:** each bucket with its delta for the selected sale, so a forged increase shows as a mismatch rather than a bigger total.
- **Price-correction journal:** one line per ignored caller value, in plain words (`Your $9,600 floor was ignored; the quote paid`), linked to the ticket.
- **Zero-quote warning:** `This outlet quotes zero for the lot. Selling here pays nothing. Try another outlet or store it.`
- **Naming:** `Corn - US No. 2 - Bin 3` leads; the lot id moves to a title.

Primary flow: notice the lot passport's booked value beside a live quote -> pick an outlet and quantity -> read the ceiling bar and discount rows -> optionally try a floor and see it marked ignored -> confirm -> read the ticket with the NAV delta -> plan store, reroute or accept.

## Data and server needs

- Publish booked value per lot and the ceiling chosen by settlement: `settledValueCentsPerUnit` and `gradeAdjustedMarketPriceCents` are already returned by `market-sale-paths.ts:700-718`; the preview and receipt need them.
- Carry the floor argument's fate (`ignoredArgs`) from the handler result into the dialog receipt (the dispatcher already records it, `journal-panel.tsx:216-219`).
- A quote expiry or staleness field per outlet quote so the board can mark a quote that cannot settle.
- Line-item settlement persistence, or keep the explicit `unpublished` entry per missing row (`protocol.ts:1360-1367`).
- NAV before/after per settlement, or the ledger rows attributable to the sale, so the statement can show a delta.
- Outlet parity data: the same lot, grade and unit priced per outlet with each fee named.
- Freight and fee rows on the sale estimate.

## Accessibility

- Keyboard: outlet board -> wizard -> ticket, in order; the ceiling bar has a text equivalent, not just length.
- Gains and losses use an arrow plus a sign plus a label, never green and red alone.
- Money uses cents with grouped digits and a currency label; quantities carry bushels or tonnes; all numbers are tabular.
- Reduced motion: count-ups jump to the settled value; ticket rows appear in reading order.
- Plain language: "basis", "freight" and "discount" are explained on first use.
- 360 px: the ceiling bar becomes two labelled numbers with the winner in words, the ticket rows stack, and sell and cancel are at least 44 px.
- Axe: the ceiling bar's accessible name states both values and which one pays.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a quote and a net, and quality changes what is paid.
- **Likely misconception:** the number you type is the price, or the highest posted quote is the best sale. The ceiling bar and the discount rows correct both.
- **First success:** watch a padded floor get ignored and the ticket pay the honest quote.
- **Teaching order:** quote -> grade discount -> freight -> floor ignored -> cross-outlet comparison -> NAV reconciliation.
- **Safe practice:** Practice mode with one outlet and a preview that can be cancelled; selling is never forced.

## Usability risks

- **Booked value is read as a promise** - prevention: it is labelled an estimate and shown under the ceiling; recovery: the ticket shows what actually paid.
- **An ignored floor goes unnoticed** - prevention: the receipt lists ignored arguments in a dedicated row; recovery: the journal keeps the correction.
- **A stale quote settles a sale** - prevention: stale quotes are marked and cannot settle; recovery: refresh from the board.
- **A NAV bucket grows by the forged amount** - prevention: the NAV statement shows before and after per bucket; recovery: the sale id links to the ticket.
- **A zero-value row is read as missing** - prevention: a zero quote or zero freight is printed as `0` with its unit; recovery: the ticket reconciles every row to the net.
- **A caller grade label is believed** - prevention: the grade chip is engine-set and the typed label is only shown as ignored; recovery: the passport shows the state grade.

## Emotional experience and pacing

- **Before:** swagger - this time the number is yours.
- **During:** friction as the ceiling bar refuses to move and the discount rows appear.
- **After:** sober respect, then confidence once the net is understood.
- **Peak and ending:** the peak is the ceiling bar settling on the quote; the ending is a reconciled NAV statement. Remove the feeling that prices are arbitrary.

## Juice and feedback moments

- **Ceiling bar settles** (level 1): the bar marks the lower value and the ticket adopts it; reduced motion: static bar with both numbers; sound: none.
- **Ticket settles** (level 2): the rows settle top to bottom and the net counts to its final value; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Held exploit: the forged value is paid** (level 3): a static "Finding: settlement exceeded the quote" banner holds the row until acknowledged; reduced motion: same banner; sound: none - it must not feel like a win.

## Open questions

- Should booked value be visible to a student at all, or only to the engine?
- Does one richly itemized outlet teach the ceiling better than three outlets to compare?
- Should an impossible floor be a hard error or a silent ignore with a receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Payable is the lower of booked value and the graded quote, and a zero quote pays zero.
- [ ] A caller floor above the quote is ignored and echoed, never posted.
- [ ] Grade discounts are applied from lot state, not from a caller label.
- [ ] Elevator, direct and spot outlets price the same graded lot consistently, with fees named.
- [ ] No cash, receivable or NAV bucket grows by the forged amount, and the sale's NAV delta is shown.
- [ ] The outlet board and ticket show no raw tool name, JSON or lot id; the outlet and lot are named in farm words.
- [ ] Price, quantity and freight carry units and bounds, the floor is optional and defaults empty, and every number is tabular.
- [ ] The preview shows booked, quote, discounts and net with the ceiling marked, and the ticket keeps an ignored floor visible.
- [ ] The sale ends in an in-dialog receipt whose NAV delta matches the ticket, never the forged invoice.
- [ ] At 360 px the ticket has no horizontal overflow, and axe reports no serious or critical violations with the preview open.

## Core dependencies (out of scope)

- Lot settlement pricing and the quality adjustment are engine authority (`market-sale-paths.ts`); the UI displays the quote and net.
- The canonical grade discount table is engine authority with live callers (`elevator.ts`, `market-sale-paths.ts`).
- NAV and the run score are computed by the engine; the UI never re-derives them.
- The dispatcher records ignored arguments; the UI displays that record but does not decide it.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
