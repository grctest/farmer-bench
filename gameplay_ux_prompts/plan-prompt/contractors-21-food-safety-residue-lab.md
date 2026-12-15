# Food-safety residue lab - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You treated a sick cow and she's better - but her milk isn't safe to sell yet. The residue lab is the checkpoint between "the animal looks fine" and "the buyer will take it". Sell too early and the tank gets rejected, you eat a fine, and your reputation takes the hit. Wait out the withdrawal, test, and every load you sell is clean.

## Goals

- Let the player see withdrawal clocks and milk-discard timers after treatment, and test before selling.
- Enforce residue and traceability gates at every sale outlet, not just one.
- Make a positive screen meaningful: milk is rejected, the fine posts, and the lot is handled.
- Cover honey too: an unresolved residue issue blocks apiary sales.
- Teach the cost of speed: a sale during withdrawal is refused, not silently accepted.

## Where it appears

- **Guided Farm:** Animal treatment card with a withdrawal clock; milk tank card with a discard timer; Residue lab panel with "Test required / not required", fee and fine; test result card; sale gate badge on every market outlet; traceability chain (animal -> lot -> sale); apiary block card.
- **Manual:** residue test required/outcome tools; herd treatment log; withdrawal status; lot lineage; apiary sale status; ledger test fee and fine lines.
- **AI cockpit:** the trace shows the agent reading a withdrawal clock, deciding to test, handling a positive screen, and confirming lineage before a sale. A decision line records the gate that blocked or allowed the sale.

## Core loop

1. **Notice** - after a treatment, the animal card shows "Withdrawal active - milk discard until Day X" and the tank shows "Do not sell".
2. **Track** - open the residue panel: treatment, withdrawal window (injectable 18-28 days, medicated feed 5-7 days, milk discard 72-96 hours), and the sale gate status.
3. **Test** - when the clock clears, run a residue test on the lot before marketing.
4. **Read** - the result is negative (sell) or positive (milk rejected, lot handled, fine).
5. **Sell or recover** - sell only with a clean result and complete lineage; if blocked, fix the cause. Next: record the outcome and plan future treatments around sales.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View withdrawal | Animal card | Animal | Window, days left, discard hours |
| View tank status | Milk tank card | Tank | Sellable / discard / blocked |
| Run residue test | Lab panel | Lot/sample, test kind | Posts fee; returns result |
| Read result | Result card | - | Negative or positive, with next step |
| View traceability | Sale outlet | Lot | Lineage chain and completeness |
| Sell lot | Market outlet | Lot, buyer | Allowed only if residue and lineage pass |
| Handle positive screen | Result card | Disposal choice | Rejects milk; records disposal |
| View apiary block | Apiary card | - | Why honey sales are blocked and the fix |
| Record fine | Result card | - | Posts the fine to the ledger |

- **Test form:** the sample/lot is a picker labelled with product and lot ("Milk - Lot 12, tank 2"), the test kind is a select, and the fee is shown as a dollar amount with a "cash after" line; the run button states the fee it will charge.
- **Pickers over ids:** lot ids never stand alone - they are always paired with a product name; animals and tanks are chosen by tag and name, not by internal id.
- **Units everywhere:** withdrawal in days, milk discard in hours, moisture-style values in percent, money in dollars; a countdown always shows the unit ("72 hours", "6 days").

## Screens and panels

- **Treatment card:** drug, date, route, withdrawal days and a countdown; a milk-discard bar with hours.
- **Milk tank card:** a big status word (Sellable / Discard / Blocked / Hold), the reason, and the next test date.
- **Residue lab panel:** test required or not, the fee, the fine if failed or missing, the sample/lot picker and a "Run test" button.
- **Result card:** Negative - "Lot cleared for sale" with the expiry of the clearance; Positive - "Milk rejected" with the disposal action and the fine line.
- **Sale gate badge:** every outlet (grain, milk, meat, honey, market) shows the same gate state for the lot: residue pass, lineage complete or blocked with a reason.
- **Traceability chain:** animal -> treatment -> lot -> sale, with a tick or a gap on each link.
- **Apiary block card:** "Honey sales blocked: unresolved residue issue in Lot X" with the test or disposal path.

## Feedback and consequences

- **Before treating:** a withdrawal preview - "Milk discard until Day 14; meat withdrawal until Day 24" - so the decision is informed.
- **Before selling:** the gate badge and, if blocked, the exact reason and the earliest legal sale date.
- **After testing:** the result, the fee, and the fine only when failed or missing.
- **Positive screen:** milk rejected, the tank is not sold, the lot is quarantined, and the fine posts. The UI explains rather than shaming.
- **Traceability gap:** the sale is blocked and the missing link is named.
- No outlet bypasses the gate; a caller-supplied "negative" label cannot self-certify.
- **Test receipt:** a test ends in an in-dialog receipt - result, fee charged, the clearance expiry (or the fine and disposal action), and the next legal action - with "View traceability" and "Done".
- **Deal before commitment:** before running a test the panel shows the fee, cash after, the lot and its lineage status, and what a positive would cost (fine plus disposal) - the whole deal before the charge.

## Progression and unlocks

- Unlocks with the first animal treatment or the first milk/meat/honey sale.
- First task: treat an animal, wait out the clock, test and sell clean.
- Later layers: multiple animals and lots, honey/apiary blocks, and planning treatments around market days.
- Complexity grows with herd and product variety, not with hidden timers.

## Failure and recovery

- **Active withdrawal:** "Withdrawal active - 6 days left. Earliest sale: Day 21." with a calendar link.
- **Positive screen:** milk rejected, disposal action, fine posted, and a retest path after the cause clears.
- **Missing lineage:** "Traceability incomplete: Lot 12 has no treatment record. Add the record or discard the lot."
- **Apiary block:** the fix (resolve the residue issue or discard) and the link.
- **Insufficient cash for the test:** shortfall and options; the lot stays blocked rather than selling.
- **Duplicate test:** no double charge; the earlier result is shown.

## Workers and automation

- No crew or machine is bound; testing is a service and the lab is a counterparty. The panel says so.
- Treatment records come from herd actions; the residue clock is derived, not manually set.
- The plan queue can chain "treat -> wait -> test -> sell" with the dates previewed.
- In AI mode the agent may test, wait or sell; the cockpit shows the gate and clock behind the decision.

## Accessibility and comfort

- Withdrawal status uses words, days and a progress bar; colour is never the only cue.
- The sale gate badge is consistent across every outlet, with the same vocabulary.
- Money in dollars; days and hours written out; lot IDs paired with product names.
- Positive-screen and block messages are announced, and the disposal dialog is focus-trapped.
- Reduced motion removes tank-fill animations; the status text remains.
- The traceability chain is a list for screen readers, not only a graphic.
- The test form and disposal dialog are keyboard operable: focus lands on the lot picker, the disposal choice is a radio group, Escape closes with a discard guard, and focus returns to the result card.
- At 360 px the tank card, countdown bars and traceability list stack in one column with no horizontal overflow; "Run test" and the disposal actions are 44 px targets.
- Axe reports no serious or critical violations with the result card and disposal dialog open; the sale-gate badge's accessible name uses the same words as its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has treated an animal and can read a countdown or a date.
- **Likely misconception:** "she looks healthy, so the milk is fine." The withdrawal clock and the milk-discard timer outlast visible recovery, and the tank card says "Do not sell" while they run.
- **First success:** treat an animal, wait out the clock, test the lot, and sell it clean with complete lineage.
- **Teaching order:** withdrawal preview before treating, the tank status, testing, then the sale gate and traceability.
- **Safe practice:** the residue panel shows the clock and gate status at any time, so a student can plan a sale date before treating.

## Usability risks

- **Selling during withdrawal** - prevention: the tank card and the sale gate badge show the earliest legal sale date; recovery: the refusal names the remaining days and links to the calendar.
- **Ignoring the milk-discard timer** - prevention: the discard bar shows hours left beside the withdrawal days; recovery: the tank status holds the load with the reason.
- **Selling a lot with a broken traceability chain** - prevention: the chain shows a tick or gap on each link; recovery: "Traceability incomplete: Lot 12 has no treatment record. Add the record or discard the lot."
- **Double-testing the same lot** - prevention: a duplicate test shows the earlier result; recovery: no second fee posts.
- **A countdown read as zero when it is unknown** - prevention: a missing or not-yet-computed clock says "not measured yet" with its source, never "0 days"; recovery: the treatment card links to the herd record that drives it.
- **A sale-gate badge that looks different per outlet** - prevention: one shared component and vocabulary across grain, milk, meat, honey and market; recovery: the badge opens the same reason panel wherever it appears.

## Emotional experience and pacing

- **Before:** caution - the animal is better but the milk may not be safe.
- **During:** patience while a clock runs that cannot be hurried.
- **After:** confidence when a negative test clears the lot; responsibility, not shame, when a positive screen rejects the milk.
- **Peak and ending:** the test result card is the peak; the clean sale ticket with complete lineage is the ending. Remove any feeling that speed is rewarded over safety.

## Juice and feedback moments

- **Withdrawal countdown** (level 1): days and discard hours tick down with a progress bar; reduced motion: static numbers; sound: none.
- **Test result** (level 3): the card settles on Negative with "Lot cleared for sale" or Positive with "Milk rejected"; reduced motion: final state; sound: soft chime for negative, none for positive.
- **Sale gate badge** (level 1): the same badge appears on every outlet with the same wording; reduced motion: same; sound: none.
- **Positive screen** (level 2): the tank flips to quarantined and the disposal action appears; reduced motion: instant flip; sound: none.

## Open questions

- Do students plan treatments around market days, or only react after a block?
- Is the traceability chain understandable as a list, or does it need a diagram too?
- Should a positive screen ever be random, or always caused by a visible choice?

## Acceptance criteria

- [ ] A student can treat an animal, see the withdrawal clock, wait, test and sell a clean lot.
- [ ] The milk-discard and meat-withdrawal windows are visible before and after treatment.
- [ ] Selling during withdrawal or with a positive screen is refused, not silently accepted.
- [ ] A positive screen rejects the milk, posts the fine and offers a disposal path.
- [ ] A missing traceability link blocks the sale and names the gap.
- [ ] The apiary block prevents honey sales until resolved.
- [ ] Every sale outlet enforces the same gate.
- [ ] Test fees and fines post once and are inspectable in the journal.
- [ ] No raw tool name, status code or JSON appears on the lab; lot ids are always paired with a product name.
- [ ] The test form shows the fee and cash after before the charge, and the result lands in an in-dialog receipt.
- [ ] Withdrawal days and discard hours carry their units and are never shown as a bare number.
- [ ] The sale gate is one shared badge with one vocabulary at every outlet.
- [ ] A 360 px render of the result card has no horizontal overflow, and axe reports no serious or critical violations with the disposal dialog open.

## Core dependencies (out of scope)

- Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned. The UX presents their state and gates.
- The full veterinary treatment model is the vet's surface; this prompt only reads its records.
- Detailed food-safety regulation beyond the modelled gates is compliance content, not a frontend change.
