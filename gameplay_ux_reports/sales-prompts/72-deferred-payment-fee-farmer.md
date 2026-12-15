# Deferred payment and storage fees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/72-deferred-payment-fee-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already supports a deferred-pay marketing contract with a payment day, books the delivered value as a buyer receivable, collects it on the due day, applies a published 50% haircut on a buyer default and publishes each receivable with its buyer and due day; but there is no cash-versus-deferred offer comparison, the calibrated per-bushel storage fee is defined and never charged, the payment day is a raw optional argument, and the collection calendar labels a contract payment as a loan payment.

## What the prompt asks for

- An honest offer comparison: cash today versus deferred price minus the storage fee, side by side.
- The fee visible and non-negotiable: a per-bushel-per-day schedule with exact days and total.
- The receivable made real: a buyer promise with a due day, a standing score and a default risk.
- Buyer risk taught: a default applies a haircut the player sees.
- One collection: the receivable becomes cash exactly once, on the due day.
- Guided Farm: a Grain Offers card with cash and deferred columns, a Receivables panel and a Collection calendar.
- Manual: Markets > Deferred sale and Records > Receivables.
- AI cockpit: a settlement job view of the offer compared, the fee charged, the receivable booked and the collection.
- A term select of published terms defaulted to the shortest, a quantity defaulting to the lot, and a lot/outlet picker.
- A fee breakdown sentence such as "Storing 5,000 bu for 45 days costs $180.00."
- A receivables ledger with a risk chip and a buyer risk card with standing and past defaults.
- Warnings for a weak buyer, a fee that grows after the term and an approaching collection day.
- A receipt with gross, itemized fee, net, due day and buyer risk; the default haircut labelled as risk, not a settled number.
- Accessibility: a two-column table with a text summary, danger as text plus icon, tabular money, written dates, keyboard path, 360 px stacking, 44 px targets and an axe-clean offers card and sheet.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cash versus deferred comparison | no | no | no | `deferred_pay` is one contract type inside a generic signing tool (`marketing-contracts.ts:434-441`; `markets.ts:426-670`); the Market desk shows spot prices (`market-desk.tsx:913-992`) and a futures curve (`market-depth.tsx:1456`) but no deferred-payment offer. |
| Fee schedule visible and non-negotiable | no | no | no | `deferredPayStorageFeeCents` is defined against a published band (`calibrated-finance.ts:100-120`; `CONTRACT_FEE_BANDS.deferredPayStorage` at `:44`) and has no caller outside its unit test (`tests/unit/engine/calibrated-finance.test.ts:63-64`). |
| Net after fee shown | no | no | no | No fee is charged anywhere in the contract path (`marketing-contracts.ts:426-700`), so there is no net line to show. |
| Receivable with due day and buyer | partial | partial | no | Contracts publish `receivableCents`, `paymentYearIndex` and `paymentDay` (`protocol.ts:1306-1308`; `ReceivableView` at `:1317-1322`), and the contract book lists them (`contract-book.tsx:253-310`). |
| Buyer standing on the offer | partial | partial | no | Buyer standing is a desk view with band, score and multipliers (`protocol.ts:1402-1405`; `buyer-card.tsx:56-115`), shown in the Market and Neighbours desks (`market-desk.tsx:1054-1092`); it is not attached to a deferred offer. |
| Default haircut taught | partial | partial | no | The 50% haircut is engine truth (`marketing-contracts.ts:143-148, 844-912`) and the book shows default markers (`contract-book.tsx:113-250`); the risk is never shown before accepting. |
| One collection on the due day | yes | yes | no | Collection is engine-side (`marketing-contracts.ts:844-912`); the receivable row closes after the posting. |
| Collection calendar | partial | partial | no | A `contract_payment` deadline is published (`observe-alerts.ts:618-640`) and appears in Obligations (`finance-desk.tsx:1683-1770`) and the finance calendar (`:1779-1794`), where it is labelled `loan payment` (`finance-plan.ts:696-717`). |
| Term select with defaults | no | partial | no | `paymentDay` is a raw optional schema argument, so it sits under "More arguments" (`action-dialog.tsx:623-692`); there are no published 15/30/45/60-day terms and no default. |
| Quantity defaults to the lot | no | partial | no | The contract form's quantity is a required raw field; only the grain sale wizard defaults to the lot quantity (`grain-sale-wizard.tsx:63-82`). |
| In-dialog receipt with gross, fee and net | partial | partial | no | The generic receipt prints up to four `*Cents` keys (`action-dialog.tsx:883-981`); there is no fee line and no due-day/risk line. |
| Buyer risk card with past defaults | no | no | no | The buyer card says payment history is not persisted and shows only outstanding receivables (`buyer-card.tsx:84-115`). |
| AI cockpit settlement job view | no | no | partial | The decision trace groups the sign-contract call with any rejection (`decision-trace-panel.tsx:120-278`); no offer, fee, receivable or collection summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- There is no deferred-payment offer: a buyer's deferred bid is not published as a comparison, only as an optional contract type buried in the sign-contract form (`markets.ts:426-670`; `action-catalog.ts:787-796`).
- The storage fee is priced in calibration but never applied: `deferredPayStorageFeeCents` has no production caller (`calibrated-finance.ts:100-120`), so the "better price later" is currently free - the exact misconception the prompt wants to remove.
- `paymentDay` is a raw optional argument with no term menu, no default and no relationship to the delivery day beyond the engine's `must follow delivery` refusal (`marketing-contracts.ts:520-527`); the 15/30/45/60 terms do not exist.
- The quantity has no lot default or cap in the contract form; the lot and outlet are raw ids with limited options.
- Buyer standing is a farm-wide desk card, not per offer; a student choosing between two deferred bids cannot see which buyer is weak (`buyer-card.tsx:56-115`).
- The default haircut is discovered after the fact: the book shows a default marker and the notice names the haircut (`marketing-contracts.ts:979`), but the offer does not warn `this buyer has a poor history - a default would cost you 50%`.
- The collection calendar mislabels the receivable: `contract_payment` matches the calendar's payment regex and becomes `loan payment` (`finance-plan.ts:696-717`), so a buyer's due day reads as a loan.
- The receivables ledger has no risk chip, no status colour words and no due-day countdown; it is a plain table (`contract-book.tsx:253-310`).
- There is no `Grain Offers` card with cash and deferred columns, and no Collection calendar grouped by buyer.
- A receivable's NAV treatment is not shown anywhere; the finance NAV breakdown does not attribute the receivable (`finance-desk.tsx:1297-1330`).
- The sign-contract tool's lesson (`action-fields.ts:1186-1189`) covers forward obligations but not deferred payment, default risk or the fee.

## Proposed UX

- **Grain Offers card** in the Market desk: two columns for the selected lot, `Cash today $4.62/bu - $23,100` and `Deferred 45 days $4.80/bu - fee $180 - net $23,820`, with the difference line `waiting earns $720 before risk`; one lot selector, no new desk.
- **Fee breakdown** under the deferred column: `5,000 bu x 45 days x $0.0008/bu-day = $180.00`, with the sentence `Storing 5,000 bu for 45 days costs $180.00` and the note `the schedule is fixed`.
- **Term select** of published terms (15, 30, 45, 60 days) defaulting to the shortest, with each row showing its fee and net; **quantity** defaults to the lot and caps there.
- **Buyer row** per deferred bid: `Story County Elevator - standing B - 2 defaults in 3 years - a default would haircut this receivable 50%`, the haircut labelled `(risk, not settled)`.
- **Review** before accepting: gross, fee itemized, net, due day (`Year 1, day 320`), buyer risk and `cash if collected $23,820 - if the buyer defaults $11,910`.
- **Receipt** in the dialog: `Deferred sale 5,000 bu - gross $24,000 - fee $180 - net receivable $23,820 - due day 320`, with `View receivable` and `Done`.
- **Receivables ledger** rows: buyer, amount, booked day, due day with countdown, status (`waiting`, `collected`, `defaulted - haircut $11,910`) and a risk chip whose text is the standing band.
- **Collection calendar** grouped by buyer, with expected cash per day and the deferred receivable separated from loan payments.
- **Default card** when it happens: `The buyer defaulted. $11,910 of the $23,820 receivable was paid (50% haircut).` with `See buyer history` and `Appeal if evidence exists`.
- **AI cockpit strip**: `deferred 45d - gross $24,000 - fee $180 - net $23,820 - booked - collected day 320`, or `defaulted - haircut 50%`.

## Data and server needs

- Charge and return the storage fee from `deferredPayStorageFeeCents` in the deferred-pay contract path, and publish the fee line, days and rate on the contract (`calibrated-finance.ts:100-120`).
- Project deferred bids per lot and buyer (price, term, fee, net, buyer standing, default markers) into the Market desk; today only the contract type and a typed contract book exist (`protocol.ts:1277-1322`).
- Publish per-buyer default history and the applicable haircut to the offer, not only a default marker after the fact (`marketing-contracts.ts:143-148, 914-980`).
- Label `contract_payment` deadlines as receivable collections in the finance calendar and obligations, and include the amount and buyer (`observe-alerts.ts:618-640`; `finance-plan.ts:696-717`).
- Expose the receivable's NAV treatment so the ledger and calendar agree (`protocol.ts:1313-1322`).
- Keep the fee schedule, haircut percentage, recovery rate and collection timing engine-owned; the UI displays them.

## Accessibility

- The comparison is a two-column table with a text summary, never a chart alone; at 360 px it stacks as labelled rows with Cash today above Deferred.
- Danger uses text plus an icon (`Weak payment history`), never colour alone; the risk chip's accessible name matches its visible words.
- Money uses currency, thousands separators and tabular figures; dates read as day numbers plus human labels (`day 320 - in 45 days`).
- Keyboard path: Grain Offers -> lot -> offer -> fee details -> accept -> receipt.
- The offer sheet becomes a bottom sheet at 360 px; the term select, quantity field and accept button keep 44 px targets.
- Reduced motion removes the column-highlight tween; the difference line stays.

## Player mental model and learnability

- **Prerequisites:** the student knows a grain sale can settle now and that a buyer can owe money later.
- **Likely misconception:** deferred payment is the same price, just later. It is a different net after a storage fee and it carries default risk, so the columns must show the fee and net side by side.
- **First success:** compare cash versus deferred on one lot, accept a short-term deferred offer from a strong buyer, and collect the receivable on its due day.
- **Teaching order:** compare the columns, read the fee breakdown, accept, track the receivable, then collect.
- **Safe practice:** the first deferred choice is short-term with a strong buyer, so no default is possible while the concept is learned.

## Usability risks

- **Reading the deferred gross as the amount received** - prevention: the net line is the emphasized number and the fee sentence sits directly under it; recovery: the receipt repeats net and the ledger row shows the same figure.
- **Ignoring buyer default risk** - prevention: the buyer row shows standing, past defaults and the haircut in dollars; recovery: the default card explains the amount.
- **Typing a fee or price** - prevention: the fee is read-only from the schedule; recovery: the tooltip says the schedule is fixed.
- **Losing track of the due day** - prevention: the collection calendar groups expected cash by buyer; recovery: the receivables monitor alerts before the day.
- **Trust risk: a missing due day read as zero** - prevention: a receivable without a due day shows `not scheduled`; recovery: the monitor links to the buyer and the calendar entry.
- **A contract payment read as a loan payment** - prevention: the calendar names the buyer and `receivable`; recovery: the obligation row links to the contract.

## Emotional experience and pacing

- **Before:** greedy curiosity - a better price for waiting?
- **During:** analytical calm as the fee eats into the deferred premium and the buyer's record weighs in.
- **After:** satisfaction when the receivable pays; a fair hit if the buyer defaults, with the number explained.
- **Peak and ending:** the day the deferred net beats cash is the peak; the collection posting on the due day is the ending. Remove the feeling that waiting was free.

## Juice and feedback moments

- **Offer comparison** (level 1): the cash and deferred columns update with the difference highlighted as the lot or term changes; reduced motion: same; sound: none.
- **Fee breakdown** (level 1): bushels x days x rate resolve into one total with the plain sentence; reduced motion: same; sound: none.
- **Receivable booked** (level 2): the ledger row appears with its due day and risk chip; reduced motion: the final row; sound: none.
- **Collection** (level 2): cash posts once on the due day and the row closes; reduced motion: final cash; sound: register chime, opt-in.

## Open questions

- Do students understand a receivable as an asset, or does it need a net-worth line?
- How should a buyer default be paced so it teaches without feeling like a cheat?
- Is a per-bushel-per-day fee intuitive, or does a flat storage rate teach better?

## Acceptance criteria

- [ ] A student can compare cash versus deferred and understand the fee without JSON or tool names.
- [ ] The fee is itemized (bushels, days, rate) before acceptance.
- [ ] The net receivable, due day and buyer standing are visible at booking.
- [ ] A player-entered fee has no effect, and the UI says the schedule is fixed.
- [ ] The buyer-default haircut is explained with its amount.
- [ ] Collection posts cash exactly once on the due day and is visible in the journal.
- [ ] A withdrawn or rebooked sale fails closed and is explained.
- [ ] The receivables ledger and collection calendar agree.
- [ ] No raw tool name, JSON or buyer id appears on the offer sheet; the offer is described by outlet, term and net.
- [ ] Every number is bounded and unit-labelled: quantity caps at the lot, the fee shows $/bu-day and total, and the net carries $.
- [ ] Current state sits beside the choice: buyer standing, due day and the cash-versus-deferred difference are visible before acceptance.
- [ ] Accepting a deferred offer ends in an in-dialog receipt with gross, fee and net, and collection closes the same row.
- [ ] A 360 px render of the offers card and offer sheet has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The storage-fee schedule, default haircut percentage and recovery rate are engine calibration.
- Buyer default markers are an engine/market rule; the UX shows risk only when the state supports it.
- Receivable booking and Night collection are finance-system rules.
- NAV treatment of receivables is a scoring rule.
