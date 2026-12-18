# Florist direct bunch sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/59-florist-direct-bunch-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Florist bench shows the grade mix, the daily bunch cap with headroom, per-lot vase life and a sale gate, the direct-channel engine already enforces capacity, accepted grades, a standing-scaled premium and packing labour and returns the breakdown, and a generic buyer board renders standing once a buyer exists. But there is no florist buyer card, no breakdown before the sale, no capacity bound in the sale form, no lot picker, no standing history or delivery slots, and the florist settlement form is a bare crop-plus-quantity call whose hidden side effects (remainder culled, one settlement per crop per day, lots consumed in storage order) are never shown.

## What the prompt asks for

- A Florist buyer card in the Market board: standing stars with a band, headline premium, today's capacity (sold / limit), accepted grade chips, labour per bunch and the next delivery slot.
- A Bunch Lot screen: stems, bunches, grade badge, vase-life days left, storage condition and a "grade reasons" expander.
- A sale dialog with a receipt-style breakdown - base price, grade adjustment, standing premium, subtotal, bunching labour, net - and a quantity capped at the smaller of the lot and remaining capacity.
- A capacity strip per direct buyer on the Market board.
- A standing tab with a small chart and delivery outcomes (on-time, late, missed).
- A delivery-slot picker defaulted to the next slot, with the price read-only and the note "The florist's price comes from the market".
- An off-grade block with a named reason and a next action (`Route to compost`, `See other buyers`).
- Warnings for capacity left, late deliveries and a lot losing grade by tomorrow.
- An in-dialog receipt with base, grade, standing premium, labour, net, standing delta and capacity after, plus "Sell another lot".
- Guided Farm card, Manual More Tools > Markets > Direct sales, and an AI cockpit delivery view.
- Keyboard-complete, axe-clean, 360 px no-overflow, capacity as bar plus number, standing chart with a table option.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Florist buyer card with capacity, grades, premium | no | no | no | The florist surface is a bench, not a buyer card: grade mix, budget, cap text and headroom (`florist-bench.tsx:142-215`), inside Office > Processing (`processing-desk.tsx:821`) |
| Bunch lot row with grade and vase life | yes | yes | no | Lot rows show grade badge, quantity, `vase x of y d left`, holding temp/RH, per-product market price and stem/bloom/turgor/damage details (`florist-bench.tsx:217-313`) |
| Grade reasons expander | partial | no | no | Details are one muted line (`florist-bench.tsx:275-282`); no expander and no per-grade reason |
| Sale dialog with full breakdown | no | partial | no | `settle_florist_demand` takes only crop and quantity (`action-fields.ts:943-946`); the direct-channel tool returns a rich breakdown only after the fact (`market-channels.ts:1337-1375`) |
| Quantity bounded by lot and capacity | no | no | no | Quantity is `{ min: 1, step: 1, integer: true }` (`action-fields.ts:945`); the engine rejects over-capacity at `flower-enterprise.ts:508-510` |
| Lot picker by grade and stems left | no | no | no | The form asks for `cropId`, not a lot (`action-fields.ts:944`); `sell_direct` can take a lot but the picker is the whole inventory list (`entity-options.ts:352-372`) |
| Capacity visible before and after sale | partial | partial | no | Text line `settled N of M bunch cap · headroom` (`florist-bench.tsx:191-194`) and per-crop caps (`:195-209`); no bar and not in the dialog |
| Standing and premium | partial | partial | no | The generic buyer board shows standing/band/multiplier for counterparties that exist (`market-depth.tsx:523-691`, `observe-views.ts:1747-1788`); no standing is attached to the florist bench |
| Standing history with delivery outcomes | no | no | no | The buyer row lists facts but the engine has no per-delivery outcomes (`buyer-card.tsx:105-117`); no florist history surface |
| Off-grade block with next action | partial | partial | no | The sale gate warns "Cull flowers settle at the cull price" (`flower-plan.ts:77-83`) and the bench states the buyer rule (`florist-bench.tsx:527-531`); the refusal names `sell_direct` (`flower-enterprise.ts:532-537`) but no route button sits beside it |
| Price is read-only with a market note | partial | partial | no | The form has no price field, and the gate says the settled price is not projected (`flower-plan.ts:97-103`); no note in the dialog |
| Delivery slot booking | no | no | no | Delivery slots are projected only for the elevator (`observe-views.ts:1941-1971`); the florist channel's slots are catalog data (`markets.json:101-117`) with no UI |
| Compare buyers | no | partial | no | A generic compare exists for grain saleable lots (`market-desk.tsx:1271-1299`, `market-depth.tsx:543-557`); no flower lots and no florist row |
| Receipt reconciling to capacity and standing | partial | partial | no | Shared receipt with sections, basis and cash before -> after (`game-ui.tsx:489-579`); generic "Do another" (`action-dialog.tsx:1127-1131`), no capacity bar or standing tab to reconcile to |
| AI cockpit delivery view | no | no | no | `/ai` shows job configuration, live output and a timeline (`AIScreen.tsx:421-441`, `697`); the generic decision trace lives on run detail (`RunDetail.tsx:668`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No florist buyer card: the bench has no buyer identity, no standing, no premium and no delivery slot; it reads as a generic panel inside Processing (`processing-desk.tsx:821`).
- The sale form cannot see the lot: `settle_florist_demand` asks for `cropId` plus a quantity (`action-fields.ts:943-946`), so a player cannot choose a bunch lot by grade or stems left, and the form never shows vase life or grade.
- No capacity bound or meter in the sale dialog: the engine checks `headroomBunches` and refuses `CAPACITY_EXCEEDED` (`flower-enterprise.ts:508-510`), but the form accepts any positive integer and shows no remaining capacity.
- Hidden settlement side effects the dialog never states:
  - one settlement per crop per day (`flower-enterprise.ts:496-500`);
  - saleable lots are consumed in storage order, not the lot the player had in mind (`flower-enterprise.ts:511-517`, `552-574`);
  - the unsold remainder of a partially taken lot is stamped to cull (`flower-enterprise.ts:579-613`).
- No price breakdown before commitment: base market quote, grade haircut, standing premium and labour are not shown together, and the bench marks the settled price as not projected (`florist-bench.tsx:489-526`, `flower-plan.ts:97-103`).
- Standing has no florist surface: no stars, band, history or delivery outcomes, so a premium - or a penalty - cannot be explained on the bench. The generic board only lists buyers already present in reputation (`observe-views.ts:1747-1766`), which the direct channel is not until it has been paid once (`buyer-standing.ts:243-253`).
- The off-grade block has no route: the bench states the rule and the gate warns, but there is no `Route to compost` or `See other buyers` verb beside the refusal. A cull lot sent to a non-cull channel is disposed at 25c a bunch by `sell_direct` (`market-channels.ts:704-783`, `flower-enterprise.ts:49`).
- The daily cap is a sentence, not a meter with a reset day; the capacity strip per buyer does not exist.
- The direct-channel picker has no named options: `entity-options.ts:277-300` builds channel options from records of kind channel, and no channel records are published, so `channel` (`action-fields.ts:797`) falls back to free text. The player must know `florist_direct` or `flower_cull` by id (`markets.json:101-140`).
- No delivery slot booking and no late/missed delivery record, so the prompt's pacing (slot -> delivery -> standing) is absent; delivery outcome exists only inside settlement (`direct-channels.ts:162-195`).
- No buyer comparison for flowers, and the generic one is fed by grain saleable lots (`market-desk.tsx:883`, `1271-1299`).
- The receipt does not reconcile to a capacity bar or a standing card because neither exists; `remainingCapacity` and `nextStanding` are returned (`market-channels.ts:1341-1375`) but no surface pins them beside the sale.
- The bench returns `null` when there are no flower lots and no active enterprise (`florist-bench.tsx:74`), so there is no empty state that teaches how flowers reach the florist.
- Raw lot ids appear in the bench lot rows (`florist-bench.tsx:238`) and in the sale-gate summary (`:302`), against the prompt's "no lot id on the buyer card or sale dialog".
- The sale gate's `buyer-test` row admits "Florist acceptance and shelf-life checks happen at the buyer" (`flower-plan.ts:104-110`): the pre-sale surface cannot say whether this lot will be accepted.

## Proposed UX

- **Florist buyer card** in the Market desk: monogram and shop name, standing as stars plus band word, headline premium ("+18% at standing 72"), a capacity bar with the numeric label "1,240 / 2,400 bunches" and the reset day, accepted grade chips A/B/C, labour per bunch and the next delivery slot. One card per direct buyer, stacked as a capacity strip on the board.
- **Bunch lot list** beneath: crop, grade badge, stems left, vase life with a warning tone, storage condition, and a "grade reasons" expander listing stem length, blooms, turgor and damage each with a pass or fail word.
- **Sale dialog**: lot picker from named lots (disabled cull rows say "grade not accepted - A, B or C only"), quantity bounded by the smaller of lot and capacity with a `max` shortcut, and the breakdown as a receipt - base price, grade adjustment, standing premium, subtotal, bunching labour, net. The price is read-only with "The florist's price comes from the market"; the capacity after is shown live. A line states "one florist settlement per crop per day" and "the rest of a partly sold lot becomes cull" before Confirm.
- **Confirm -> receipt**: seal, the same money lines, the standing delta with its reason and the capacity after, then `Sell another lot`.
- **Standing tab** on the card: a small line chart with a table alternative and a list of deliveries labelled on-time, late or missed.
- **Off-grade card**: "This lot is cull - the florist only accepts A, B or C" with `Route to compost` and `See other buyers`.
- **Delivery slot picker**: morning/afternoon options with dates, defaulted to the next open slot.
- **Empty state**: "No florist in town yet. Grow cut flowers and the florist will visit your market board."
- Primary flow: Market -> florist card -> lot -> sale dialog -> breakdown -> Confirm -> receipt -> capacity and standing update.

## Data and server needs

- Project a florist buyer view per direct channel: name, standing (score, band, premium multiplier), capacity limit, sold today, reset day, accepted grades, labour cents per bunch, next slot and the delivery log with outcomes. The engine already has capacity and standing (`market-channels.ts:945-962`), the channel catalog already declares grades, slots and labour (`markets.json:101-140`), and `get_market_standing` already reads standing (`market-channels.ts:440-461`).
- Publish per-grade settled prices or an explicit "not projected" note that the sale dialog repeats; today only haircut rungs are projected (`protocol.ts:3568-3573`, `florist-bench.tsx:489-526`).
- Return the full sale breakdown in the `settle_florist_demand` preview details: base quote, grade adjustment, standing premium, labour and net, plus standing delta and capacity after on settlement (`flower-enterprise.ts:664-669` returns only sold, culled, revenue and headroom).
- Give the action a named bunch-lot option list (from storage flower lots) instead of `cropId` only, and a bounded quantity from the selected lot and headroom.
- Surface `demandCapBunches`, `settledBunches` and `headroomBunches` in the action dialog, not only the bench (`protocol.ts:3575-3595`).
- Project channel records (or add a `channel` option source) so the direct-channel field is a named list (`entity-options.ts:277-300`, `action-fields.ts:797`).
- Add an off-grade route to the compost/waste action from the refusal.
- Add the `ALREADY_SETTLED` and remainder-cull facts to the dialog copy and the journal line.

## Accessibility

- Standing, capacity and grade use text plus icon (stars with a band word, "A" chip with a label), never colour alone.
- Capacity is a bar and a number ("1,240 / 2,400 bunches"); money and stems are tabular with units.
- The standing chart has a text summary and a table option.
- Keyboard: card -> lot -> dialog fields -> slot picker -> Confirm; Escape closes with a discard guard once a quantity is typed (`action-dialog.tsx:262-271`) and returns focus to the lot row.
- At 360 px the breakdown and standing tab stack in one column; the stepper and Confirm keep 44 px targets (the shared `sm` button is 28 px, `button.tsx:25`, so the florist bench's small buttons need the larger size).
- Reduced motion stops the bunch glyph and star band animations and leaves the final numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows a flower lot has a grade and that a florist is a buyer with a price per bunch.
- **Likely misconception:** the player can negotiate the price. The quote is engine-derived, so the sale form must say a typed price is ignored while still showing the breakdown.
- **First success:** bunch the first stems and deliver one accepted-grade lot inside the daily capacity.
- **Teaching order:** bunch, read the breakdown, check capacity and grade, sell, then read the standing change.
- **Safe practice:** the first delivery is guided, within capacity and at an accepted grade, so standing only goes up.

## Usability risks

- **Trying to sell an off-grade bunch** - prevention: the lot shows its grade badge and the card lists accepted grades; recovery: the block offers `Route to compost` or another buyer, instead of the current silent paid disposal (`market-channels.ts:704-783`).
- **Blowing past the daily capacity** - prevention: the quantity is capped and the meter shows sold / limit with the reset day; recovery: `See other buyers` for the overflow.
- **Typing a price and expecting it to stick** - prevention: the price is read-only with the market note; recovery: the receipt shows the engine quote that settled.
- **Losing standing without knowing why (trust risk)** - prevention: the standing tab lists on-time, late and missed deliveries; recovery: the delta line links to the delivery history.
- **A second sale on the same day failing with no warning** - prevention: the card says "today's settlement is used" once it is; recovery: the error names the day and the next reset.
- **The remainder of a partial lot turning cull unseen** - prevention: the receipt line and a pre-sale note; recovery: the toast names the culled bunches and the cull outlet.
- **A lot consumed that was not the picked one** - prevention: the preview lists the lots the engine will consume in order; recovery: the receipt itemises per-lot takes.

## Emotional experience and pacing

- **Before:** pride in a fresh cut and a little performance anxiety.
- **During:** concentration on grade, capacity and labour as the breakdown fills in.
- **After:** satisfaction at a premium earned; a fair sting when a late delivery drops standing.
- **Peak and ending:** the standing premium rising on the receipt is the peak; the delivery log entry is the ending. Remove the feeling that the price was arbitrary.

## Juice and feedback moments

- **Sale confirm** (level 2): the bunch glyph leaves the lot and the capacity bar drops while net counts up; reduced motion: instant bar and final net; sound: snip, opt-in.
- **Standing change** (level 2): the star band animates up or down with the reason line; reduced motion: instant band and reason; sound: none.
- **Capacity strip** (level 1): remaining bunches update per buyer while comparing; reduced motion: same; sound: none.
- **Off-grade block** (level 1): the grade chip and the accepted-grade list highlight the mismatch; reduced motion: same; sound: none.

## Open questions

- Is a daily bunch cap legible to a new student, or does it need a "sold today / limit" sentence everywhere?
- Should standing losses ever feel recoverable - a warning before a miss - rather than only a post-hoc delta?
- Do players understand that bunching labour is charged separately from the flower price when the net is the number they watch?

## Acceptance criteria

- [ ] A student can bunch and sell flowers to the florist without reading JSON or a tool name.
- [ ] The price breakdown shows base, grade, standing and labour before the sale is confirmed.
- [ ] An off-grade bunch is blocked with a named reason and a next action.
- [ ] The daily capacity is visible before and after each sale.
- [ ] Standing changes are shown with the delivery outcome that caused them.
- [ ] A typed price has no effect and the UI says so.
- [ ] The result is visible in the journal/inbox and inspectable from the buyer card.
- [ ] A failed delivery leaves cash, inventory and standing unchanged and explains why.
- [ ] No lot id or buyer id appears on the card or dialog; lots come from a named list.
- [ ] The quantity is bounded by lot and capacity, unit-labelled in bunches, and the price is read-only.
- [ ] The full breakdown and remaining capacity are visible before Confirm.
- [ ] The dialog states, before Confirm, that the remainder of a partially taken lot becomes cull and that only one settlement per crop per day is allowed.
- [ ] The sale ends in an in-dialog receipt reconciling to the capacity bar and standing tab, with "Sell another lot".
- [ ] The flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The standing-to-premium formula, labour minutes per bunch and the daily capacity value are engine calibration (`flower-enterprise.ts:38-39`, `direct-channels.ts:197-207`); the UI displays published values.
- Which grades each florist accepts and the florist's catalog entry are catalog truth (`markets.json:101-140`).
- Standing derivation from persisted misses and bookings is an engine rule; the UX trusts and displays the outcome (`buyer-standing.ts:153-214`).
- Storage decay and vase life come from the postharvest systems; the UI shows remaining days and condition.
