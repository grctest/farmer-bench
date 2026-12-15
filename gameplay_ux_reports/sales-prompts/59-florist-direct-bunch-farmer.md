# Florist direct bunch sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/59-florist-direct-bunch-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Florist bench shows the grade mix, the bunch cap and the flower budget, and a florist settlement action exists, but there is no buyer card with standing or premium, no price breakdown before the sale, no capacity bound in the sale form, and no standing history or receipt reconciling to capacity.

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
| Florist buyer card with capacity and grades | partial | partial | no | The Florist bench shows grade mix, cap, headroom and cull share (`florist-bench.tsx:152-186`); it appears inside the Processing desk (`processing-desk.tsx:818`) with no standing or premium |
| Bunch lot row with grade and vase life | partial | partial | no | Lot rows show grade badge, quantity, vase life, temperature, price and stem/bloom/turgor/damage details (`florist-bench.tsx:209-274`) |
| Grade reasons expander | partial | no | no | The details line lists stems, blooms, turgor and damage (`florist-bench.tsx:213-274`); no expander and no per-grade reason |
| Sale dialog with full breakdown | no | no | no | `settle_florist_demand` takes only a flower crop and a quantity (`action-fields.ts:425`, `907-911`) |
| Quantity bounded by lot and capacity | no | no | no | `quantity` has `min 1` only (`action-fields.ts:909`); the engine bounds min 120 / max 480 and headroom (`flower-enterprise.ts:37-38`, `505-512`) |
| Lot picker by grade and stems left | no | no | no | The form asks for `cropId`, not a lot (`action-fields.ts:908`) |
| Capacity visible before and after sale | partial | partial | no | Text line "settled N of M bunch cap · headroom" (`florist-bench.tsx:183-186`); no bar and not in the dialog |
| Standing and premium | no | no | no | No florist standing surface; the grade ladder shows haircuts only (`florist-bench.tsx:419-456`) |
| Standing history with delivery outcomes | no | no | no | Nothing renders it |
| Off-grade block with next action | partial | partial | no | Sale gate warns for cull (`flower-plan.ts:76-82`); the bench states the buyer rule (`florist-bench.tsx:457-461`); the engine refuses with `QUALITY_REFUSED` and `enablingTool: sell_direct` (`flower-enterprise.ts:532-536`) |
| Price is read-only with a market note | no | no | no | The form has no price field and no note; the gate says the price is not projected (`flower-plan.ts:96-102`) |
| Delivery slot booking | no | no | no | No slot surface |
| Compare buyers | no | no | no | No comparison view |
| Receipt reconciling to capacity and standing | partial | partial | no | Generic receipt with up to four cents lines (`action-dialog.tsx:929-959`) |
| AI cockpit delivery view | no | no | no | The cockpit shows a job log and timeline only (`AIScreen.tsx:790-880`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- No florist buyer card: the bench has no buyer identity, no standing, no premium and no delivery slot; it reads as a generic panel inside Processing rather than a relationship.
- The sale form cannot see the lot: `settle_florist_demand` asks for `cropId` plus a quantity (`action-fields.ts:907-911`), so a player cannot choose a bunch lot by grade or stems left, and the form never shows vase life or grade.
- No capacity bound or meter in the sale dialog: the engine checks `headroomBunches` and refuses `CAPACITY_EXCEEDED` (`flower-enterprise.ts:505-512`), but the form accepts any positive number and shows no remaining capacity.
- No price breakdown before commitment: the base market quote, grade haircut, standing premium and labour are not shown together anywhere, and the bench explicitly marks the price ladder as not published (`florist-bench.tsx:462-465`).
- Standing has no surface: no stars, band, history or delivery outcomes, so a premium - or a penalty - cannot be explained.
- The off-grade block has no route: the bench states the rule and the gate warns, but there is no `Route to compost` or `See other buyers` verb beside the refusal.
- The daily cap is a sentence, not a meter with a reset day; the capacity strip per buyer does not exist.
- No delivery slot booking and no late/missed delivery record, so the prompt's pacing (slot -> delivery -> standing) is absent.
- No buyer comparison, so the player cannot see the florist against other outlets.
- The receipt does not reconcile to a capacity bar or a standing card because neither exists; the standing delta is not returned to the client.
- The bench returns `null` when there are no flower lots (`florist-bench.tsx:64-66`), so there is no empty state that teaches how flowers reach the florist.

## Proposed UX

- **Florist buyer card** in the Market desk: monogram and shop name, standing as stars plus band word, headline premium ("+18% at standing 72"), a capacity bar with the numeric label "1,240 / 2,400 bunches" and the reset day, accepted grade chips A/B/C, labour per bunch and the next delivery slot. One card per direct buyer, stacked as a capacity strip on the board.
- **Bunch lot list** beneath: crop, grade badge, stems left, vase life with a warning tone, storage condition, and a "grade reasons" expander listing stem length, blooms, turgor and damage each with a pass or fail word.
- **Sale dialog**: lot picker from named lots (disabled cull rows say "grade not accepted - A, B or C only"), quantity bounded by the smaller of lot and capacity with a `max` shortcut, and the breakdown as a receipt - base price, grade adjustment, standing premium, subtotal, bunching labour, net. The price is read-only with "The florist's price comes from the market"; the capacity after is shown live.
- **Confirm -> receipt**: seal, the same money lines, the standing delta with its reason and the capacity after, then `Sell another lot`.
- **Standing tab** on the card: a small line chart with a table alternative and a list of deliveries labelled on-time, late or missed.
- **Off-grade card**: "This lot is cull - the florist only accepts A, B or C" with `Route to compost` and `See other buyers`.
- **Delivery slot picker**: morning/afternoon options with dates, defaulted to the next open slot.
- **Empty state**: "No florist in town yet. Grow cut flowers and the florist will visit your market board."
- Primary flow: Market -> florist card -> lot -> sale dialog -> breakdown -> Confirm -> receipt -> capacity and standing update.

## Data and server needs

- Project a florist buyer view: buyer name and standing (score, band, premium multiplier), capacity limit, sold today, reset day, accepted grades, labour cents per bunch, next slot and the delivery log with outcomes.
- Publish per-grade settled prices or an explicit "not projected" note that the sale dialog repeats; today only haircut rungs are projected (`protocol.ts:3137-3142`).
- Return the full sale breakdown in the `settle_florist_demand` preview details: base quote, grade adjustment, standing premium, labour and net, plus standing delta and capacity after on settlement.
- Give the action a named bunch-lot option list (from storage flower lots) instead of `cropId` only, and a bounded quantity from the selected lot and headroom.
- Surface `demandCapBunches`, `settledBunches` and `headroomBunches` in the action dialog, not only the bench (`protocol.ts:3132-3134`).
- Add an off-grade route to the compost/waste action from the refusal.

## Accessibility

- Standing, capacity and grade use text plus icon (stars with a band word, "A" chip with a label), never colour alone.
- Capacity is a bar and a number ("1,240 / 2,400 bunches"); money and stems are tabular with units.
- The standing chart has a text summary and a table option.
- Keyboard: card -> lot -> dialog fields -> slot picker -> Confirm; Escape closes with a discard guard once a quantity is typed and returns focus to the lot row.
- At 360 px the breakdown and standing tab stack in one column; the stepper and Confirm keep 44 px targets.
- Reduced motion stops the bunch glyph and star band animations and leaves the final numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows a flower lot has a grade and that a florist is a buyer with a price per bunch.
- **Likely misconception:** the player can negotiate the price. The quote is engine-derived, so the sale form must say a typed price is ignored while still showing the breakdown.
- **First success:** bunch the first stems and deliver one accepted-grade lot inside the daily capacity.
- **Teaching order:** bunch, read the breakdown, check capacity and grade, sell, then read the standing change.
- **Safe practice:** the first delivery is guided, within capacity and at an accepted grade, so standing only goes up.

## Usability risks

- **Trying to sell an off-grade bunch** - prevention: the lot shows its grade badge and the card lists accepted grades; recovery: the block offers `Route to compost` or another buyer.
- **Blowing past the daily capacity** - prevention: the quantity is capped and the meter shows sold / limit with the reset day; recovery: `See other buyers` for the overflow.
- **Typing a price and expecting it to stick** - prevention: the price is read-only with the market note; recovery: the receipt shows the engine quote that settled.
- **Losing standing without knowing why (trust risk)** - prevention: the standing tab lists on-time, late and missed deliveries; recovery: the delta line links to the delivery history.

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
- [ ] The sale ends in an in-dialog receipt reconciling to the capacity bar and standing tab, with "Sell another lot".
- [ ] The flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The standing-to-premium formula, labour minutes per bunch and the daily capacity value are engine calibration (`flower-enterprise.ts:37-38`, `505-512`); the UI displays published values.
- Which grades each florist accepts and the florist's catalog entry are catalog truth.
- Standing derivation from persisted misses and bookings is an engine rule; the UX trusts and displays the outcome.
- Storage decay and vase life come from the postharvest systems; the UI shows remaining days and condition.
