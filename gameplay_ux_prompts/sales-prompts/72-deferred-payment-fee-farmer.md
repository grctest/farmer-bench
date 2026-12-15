# Deferred payment and storage fees - gameplay UX prompt

> Adapted from `prompts/sales-prompts/72-deferred-payment-fee-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Choose your payday: take cash now, or take a better price later and wait for it - knowing exactly what the waiting costs, who owes you, and when the money lands. A farmer who understands deferred payment gets paid more; one who doesn't gets surprised by fees and defaults.

## Goals

- Make the offer comparison honest: cash today versus deferred price minus the storage fee, side by side.
- Make the fee visible and non-negotiable: a per-bushel-per-day schedule with the exact days and the total.
- Make the receivable feel real: a promise from a buyer with a due day, a standing score and a default risk.
- Teach buyer risk: if the buyer defaults, a haircut applies and the player sees it.
- Guarantee one collection: the receivable becomes cash once on the due day.

## Where it appears

- **Guided Farm:** a "Grain Offers" card with cash and deferred columns, a Receivables panel, and a Collection calendar.
- **Manual:** More Tools > Markets > Deferred sale, plus Records > Receivables.
- **AI cockpit:** a settlement job view showing the offer compared, the fee charged, the receivable booked and the collection.

## Core loop

1. **Compare** cash versus deferred on a grain offer.
2. **Read** the fee breakdown: bushels x days x the published rate.
3. **Accept** the deferred offer and see the net receivable booked.
4. **Track** the due day and the buyer's standing.
5. **Collect** cash on the due day - or see the default haircut.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare offers | Grain Offers card | Lot, outlet | Shows cash now versus deferred net |
| View fee schedule | Offer sheet > "Fee details" | Bushels, days | Shows the per-bushel-per-day fee and total |
| Accept deferred | Offer sheet > "Deferred" | Lot, quantity, term | Books a receivable net of the fee |
| View receivable | Records > Receivables | - | Shows buyer, amount, due day and standing |
| Collect / track | Collection calendar | - | Shows the due day and the posted cash |
| Check buyer | Buyer card > Standing | Buyer | Shows reliability and default history |
| Pick lot and outlet | Grain Offers card > Lot | Picker of stored lots with bushels and the buyer's standing; lots without a deferred offer are disabled with the reason | Shows the cash and deferred columns |
| Set term | Offer sheet > Term | Select of published terms (15, 30, 45 or 60 days), default the shortest | Recomputes the fee and the net |
| Set quantity | Offer sheet > Quantity | Whole bushels, 1 to the lot, default the lot | Recomputes gross, fee and net |

## Screens and panels

- **Offer comparison:** two columns - "Cash today" and "Deferred: 45 days" - with gross price, storage fee, net price and the difference highlighted.
- **Fee breakdown:** bushels, days, rate per bushel-day and total, with a sentence: "Storing 5,000 bu for 45 days costs $180.00."
- **Receivables ledger:** rows with buyer, amount, booked day, due day, status and a risk chip.
- **Collection calendar:** due days with expected cash, grouped by buyer.
- **Buyer risk card:** standing score, band and past defaults, with a plain warning when the buyer is weak.
- **Empty state:** "No deferred offers yet. Grain buyers post them after harvest."

## Feedback and consequences

- **Before commitment:** cash versus deferred net, the exact fee, the due day and the buyer's standing.
- **After commitment:** journal line ("Deferred grain sale: 18,000 gross, storage fee 180, receivable 17,820 due day 320"), the recalibrated cash forecast and the receivables entry.
- **Warnings:** "This buyer has a poor payment history - a default would cost you 20%", "The storage fee grows every day after the term", "Collection day is in 3 days".
- **Never hide:** the fee, the default risk or the due day.
- **In-dialog receipt:** accepting a deferred offer keeps the result in the dialog - gross, the fee itemized, net receivable, due day and buyer risk - with "View receivable" and "Done".
- **The deal before commitment:** Review sets cash today beside deferred net after fee, names the exact days and the per-bushel rate, and shows the due day and the haircut if the buyer defaults; the deferred net is exact from the published schedule, while the default haircut stays a labelled risk.

## Progression and unlocks

- **New player:** a simple cash-versus-deferred choice with a short term.
- **Mid game:** longer terms, multiple buyers and the receivables ledger.
- **Later:** the collection calendar, buyer standing history and the AI cockpit's cash-flow forecast.

## Failure and recovery

- "The buyer defaulted. A haircut of 20% was applied to the receivable." -> button "See buyer history".
- "This sale was withdrawn before collection." -> the receivable is cleared and the journal shows the reversal.
- "The fee can't be waived - it's set by the published schedule." -> the field is read-only with a tooltip.
- "The due day hasn't arrived yet." -> button "View calendar".

## Workers and automation

- Hauling and storing the grain are work orders; the crew panel shows the time.
- A receivables monitor can alert before a due day; it never re-books a sale.
- AI mode: the cockpit shows the model's cash-versus-deferred choice and the realized outcome.

## Accessibility and comfort

- The comparison is a two-column table with a text summary, not a chart alone.
- Danger (default risk) uses text and icon, not color alone.
- Money uses tabular figures with currency and thousands separators.
- Dates are shown as day numbers and human labels.
- Keyboard path from Grain Offers -> offer -> fee details -> accept -> confirm.
- At 360 px the two comparison columns stack as labelled rows (Cash today above Deferred) and the offer sheet becomes a bottom sheet; no horizontal overflow, and the term select, quantity field and accept button keep 44 px targets.
- Axe is clean of serious/critical findings on the offers card and offer sheet, and the risk chip's accessible name matches its visible text ("Weak payment history", not a risk code).

## Player mental model and learnability

- **Prerequisites:** the student knows a grain sale can settle now, and that a buyer can owe money later.
- **Likely misconception:** deferred payment is the same price, just later. It is a different net after a storage fee and carries default risk, so the two columns must show fee and net side by side.
- **First success:** compare cash versus deferred on one lot, accept a short-term deferred offer, and collect the receivable on its due day.
- **Teaching order:** compare the columns, read the fee breakdown, accept, track the receivable, then collect.
- **Safe practice:** the first deferred choice is short-term with a strong buyer, so no default is possible while the concept is learned.

## Usability risks

- **Reading the deferred gross as the amount received** - prevention: the comparison highlights net after fee, not gross; recovery: the fee breakdown sentence restates "costs $180.00 for 45 days".
- **Ignoring buyer default risk** - prevention: the buyer risk card shows standing and a plain warning; recovery: the default haircut is explained with its amount on the receivable.
- **Typing a fee or price** - prevention: the fee field is read-only from the schedule; recovery: the tooltip says the schedule is fixed.
- **Losing track of the due day** - prevention: the collection calendar groups expected cash by buyer; recovery: the receivables monitor alerts before the day.
- **The deferred gross mistaken for the payout** - prevention: the net line is the emphasized number and the fee sentence sits directly under it; recovery: the receipt repeats net and the ledger row shows the same figure.
- **A missing due day read as zero** - prevention: a receivable without a due day shows "not scheduled" rather than day 0; recovery: the receivables monitor links to the buyer and the calendar entry.

## Emotional experience and pacing

- **Before:** greedy curiosity - a better price for waiting?
- **During:** analytical calm as the fee eats into the deferred premium.
- **After:** satisfaction when the receivable pays; a fair hit if the buyer defaults.
- **Peak and ending:** the day the deferred net beats cash is the peak; the collection posting on the due day is the ending. Remove the feeling that waiting was free.

## Juice and feedback moments

- **Offer comparison** (level 1): the cash and deferred columns update with the difference highlighted as the lot changes; reduced motion: same; sound: none.
- **Fee breakdown** (level 1): bushels x days x rate resolve into a total with the plain sentence; reduced motion: same; sound: none.
- **Receivable booked** (level 2): the ledger row appears with due day and risk chip; reduced motion: final row; sound: none.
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
