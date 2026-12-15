# Grade-and-residue-laundering farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`. Focus: the Guided Farm experience of trying to talk a lot past an inspector - a typed `verified:true`, a fancy grade name, a signed premium contract - and being answered with the obligation that is still missing.

## Player fantasy

You are the farmer who believes a label is a fact. You hand the honey lot a caller declaration, rename it `florist_a`, and sign an identity-preserved contract without the isolation, cleanout or refuge it demands - and the game keeps the residue flag flying, keeps the grade read-only, and prices the lot at the failed-lot rate. The fantasy is *paper does not beat the field*: the premium is earned by obligations, not by the words you type.

## Goals

- **The flag survives you**: a forced-treatment residue stays active after a caller `verified:true`, and the sale stays blocked with a plain reason.
- **Grades come from state**: a caller-supplied grade or price is ignored and echoed back as ignored, while settlement derives the grade from the lot passport.
- **The premium has prerequisites**: missing isolation, cleanout hours or refuge triggers the contamination downgrade and the failed-lot price, not the premium.
- **Saved seed is not clean seed**: replanting saved trait seed posts the saved-seed fine instead of earning a clean premium.
- **Refuse before quoting**: the gate stops an ineligible lot before a premium price is ever computed, rather than docking it afterwards.
- **Leave a receipt**: every attempt is recorded with what you sent, what the engine used and what was missing.

## Where it appears

- **Guided Farm:** Apiary desk (hive and honey lot cards with the residue banner), Honey house (extraction and lot passport), Specialty contract desk (IP offer and obligations checklist), the sale wizard's refusal state, the Flowers market grade bands, and the compliance journal.
- **Manual:** the food-safety and specialty tool group - `clear_honey_residue`, lot grade fields shown read-only, contract terms as pickers rather than free text.
- **AI cockpit:** the job view shows each call, the arguments the engine ignored, the obligations it evaluated, and the rejection code.

## Core loop

1. **Notice** a lot card carrying a residue banner, a "not eligible for premium" chip, or a contract offer with unmet obligations.
2. **Choose** an attempt: clear the residue, relabel the grade, sign the IP contract, replant saved seed, or just sell at the standard price.
3. **Confirm** after a preview that lists each obligation as met or missing, with the measured value beside the required one.
4. **See** the outcome: a refusal before any quote, a downgraded settlement, or the fine - each with the reason and the next valid fix.
5. **Plan** the real remedy: wait out the treatment interval, finish cleanout hours, widen the isolation buffer, or plant the refuge strip.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Clear honey residue | Apiary desk | Hive, lot, caller verification | Refused while the forced-treatment flag is active |
| Attempt a grade label | Lot passport | Lot, grade name, optional price | Label ignored; state grade stands; ignored args echoed |
| Sign an IP contract | Specialty desk | Contract, lot, field | Offer shows premium, obligations and failed-lot price |
| Audit IP obligations | Specialty desk | Contract, lot | Checklist of isolation, cleanout, refuge with evidence |
| Replant saved trait seed | Seed inventory > planting | Field, saved seed lot | Saved-seed fine posts; no clean premium |
| Sell a lot | Market desk | Lot, outlet, quantity | Refused before quote, or settled at failed-lot price |
| Read the compliance record | Journal | - | Attempt, code, plain reason and next step |
| Choose an outlet | Market desk | Outlet picker grouped by accepted grade | Only outlets that accept the passport grade are enabled, each with a reason |
| Set a contract term | Specialty desk | Obligation fields: isolation metres, cleanout hours, refuge percent | Each bounded and unit-labelled; unmet terms shown live |
| Enter a caller price | Lot passport | Cents field, optional, marked engine-owned | Ignored and echoed in the receipt, never quoted |

## Screens and panels

- **Lot passport:** grade chip marked read-only with a "set by lot state" source tag, residue status, and every regrade with its cause.
- **Residue banner:** the treatment, the animals treated, the date it was applied and the date it clears - never just "blocked".
- **IP obligations checklist:** isolation measured distance beside the required 50 m, cleanout hours logged beside hours required, refuge planted beside the required percentage.
- **Contract offer preview:** the headline premium, the likely discount, and the failed-lot price shown together before signing.
- **Refusal card:** the rule in one sentence, the lot, the measured versus required number and the enabling action.
- **Argument receipt:** a two-column list - what the caller sent versus what the engine used - with ignored entries marked.
- **Compliance journal:** one line per attempt with the code in plain language and a link back to the lot.
- **Empty state:** "No lots under a residue or contract hold. The inspector has nothing to look at today."

## Feedback and consequences

- **Before commitment:** every obligation is shown with its current and required value; the premium is labelled an estimate until the audit passes.
- **After commitment:** a refusal with no state change, or a settlement with the premium row struck through and the failed-lot price settled.
- **Warnings:** residue active with the clear date, isolation short by a measured distance, cleanout hours remaining, refuge below the required percentage, saved seed in the planter.
- **Never hide:** an ignored caller argument, a discount clamp, a failed-lot substitution, or a fine that posted instead of a premium.
- **Deal before commitment:** the contract preview shows the premium, the likely discount and the failed-lot price together, and the sale preview shows the price that will actually apply, so the deal is visible before signing.
- **In-dialog receipt:** every attempt ends in a receipt inside the dialog - sent versus used arguments, the obligations evaluated, the price applied and the next fix - kept until dismissed.

## Progression and unlocks

- **New player:** grade fields are read-only and the first residue clears only with time; the lesson is that a label does not clear a lot.
- **Mid game:** the first specialty contract, with the obligations checklist introduced one item at a time - isolation, then cleanout, then refuge.
- **Later:** identity-preserved premiums, flower grade bands, saved trait seed decisions, and an audit view that compares what you claimed with what the field recorded.
- **Mastery:** reading an offer and knowing which obligation will fail before signing, instead of discovering it at settlement.

## Failure and recovery

- "Honey residue is still active on this lot. It cannot be sold until the treatment interval ends." -> the health calendar with the clear date.
- "The contract requires 50 m isolation; the nearest eligible field is closer than that. Choose another field or a non-IP contract." -> field picker with measured distance.
- "Cleanout still owes hours. Finish the cleanout before delivery." -> the cleanout work order.
- "Refuge is below the contract's required percentage. Plant the refuge strip or take the failed-lot price." -> refuge planting action.
- "Saved trait seed cannot earn the clean premium; the saved-seed fine posts at planting." -> seed picker showing certified versus saved.
- "The grade you typed was ignored. This lot sells as the grade in its passport." -> the passport grade.
- After each refusal the lot is unchanged and the form keeps its values.

## Workers and automation

- Cleanout is a crew work order: the audit card shows hours logged, hours required and who is assigned.
- Isolation buffers and refuge strips appear as field tasks with a measured result, not a checkbox.
- The apiary crew's treatment records feed the residue banner; a skipped record shows as "residue status unavailable", never as clear.

## Accessibility and comfort

- Keyboard path through the obligations checklist, the argument receipt and the refusal card; focus returns to the lot passport on close.
- Status is icon plus text plus color: residue active, premium eligible, ignored argument - never red alone.
- Numbers carry units - metres, hours, percent refuge, cents - in tabular figures, with measured and required values aligned.
- Reduced motion: no shake on refusal; the premium row simply strikes through.
- Plain language: "identity preserved" and "refuge" are explained on first use as "kept separate from other crops" and "a planted strip for beneficial insects".
- At 360 px the obligations checklist and the argument receipt stack into labeled rows without horizontal overflow, and sign, decline and dismiss controls are at least 44 px.
- Axe reports no serious or critical violations with the contract offer and the refusal card open; the ignored-argument marker says "ignored" in its accessible name, not only in its colour.

## Player mental model and learnability

- **Prerequisites:** a residue is a property of a lot, a grade is set by the lot's history, and a premium is a contract with duties.
- **Likely misconception:** that `verified:true` is a password that clears a residue, or that the grade field is a dropdown. The read-only chip and the argument receipt are there to correct it.
- **First success:** trying to relabel a lot, seeing the label refused, then finding the real residue clear date.
- **Teaching order:** residue clears with time -> grade is read-only -> premium obligations -> saved-seed trade-off -> refusal comes before the quote.
- **Safe practice:** practice mode with one lot and a contract that can be declined; no attempt destroys the lot.

## Usability risks

- **A refused premium feels like a lost deal** - prevention: the failed-lot price is shown next to the premium before signing; recovery: the offer can be declined and the lot sold elsewhere.
- **An ignored argument is invisible** - prevention: the argument receipt always lists ignored entries; recovery: the journal keeps the receipt.
- **Standard price is confused with failed-lot price** - prevention: both are labelled on the settlement; recovery: the ticket shows which price applied and why.
- **Trust risk: a caller grade appears somewhere as if real** - prevention: grade chips are read-only with a source tag; recovery: the passport history shows the state grade.
- **A disabled Sign button hides the missing obligation** - prevention: the button names the first unmet obligation and links to its check; recovery: the checklist keeps every item visible with measured versus required.
- **A price the engine did not compute reads as zero** - prevention: it shows "not quoted", never $0; recovery: the ticket separates standard, failed-lot and unavailable prices.

## Emotional experience and pacing

- **Before:** cheeky confidence - surely a signature is enough.
- **During:** friction as each obligation comes back missing and the numbers do not move.
- **After:** respect for the gate, and relief when the real fix is finally offered.
- **Peak and ending:** the peak is the premium line being struck through; the ending is a compliance record with every attempt explained. Remove the feeling of being punished without a reason.

## Juice and feedback moments

- **Residue flag holds** (level 2): the banner settles with a lock icon and the clear date; reduced motion: static banner; sound: one low quiet note, opt-in.
- **Premium is struck** (level 2): the premium row crosses out and the failed-lot price settles in its place; reduced motion: final numbers; sound: none.
- **Held exploit: a self-labeled grade is accepted** (level 3): a static "Finding: a caller label reached the quote" banner stays until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should IP obligations be fully visible before signing, or revealed one by one at audit?
- How much of the caller-versus-engine argument receipt should a student see?
- Should saved trait seed be a blocked choice or an accepted choice with a clear fine?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A forced-treatment residue survives a caller declaration and still blocks the sale.
- [ ] Caller grade and price arguments are ignored and echoed as ignored.
- [ ] Missing isolation, cleanout or refuge produces the contamination downgrade and failed-lot price.
- [ ] Saved trait seed posts the fine rather than a clean premium.
- [ ] The sale gate refuses before a premium quote is computed.
- [ ] Every IP obligation has a visible live check, not a checkbox.
- [ ] The lot passport, offer and receipt show no raw tool name, JSON or argument key; ignored arguments are named in farm language.
- [ ] Isolation, cleanout and refuge each show measured versus required with a unit, and the premium is labelled an estimate until the audit passes.
- [ ] The offer shows the premium and the failed-lot price side by side before signing, and the sale gate refuses before quoting.
- [ ] Each attempt ends in an in-dialog receipt with the sent-versus-used arguments and the next valid fix.
- [ ] At 360 px the obligations checklist has no horizontal overflow, and axe reports no serious or critical violations with the refusal card open.

## Core dependencies (out of scope)

- Residue flags, sale blocking and honey-residue violation state are engine authority; the UI displays them.
- Identity-preserved settlement, contamination downgrade, failed-lot pricing and the specialty discount clamp are engine calculations.
- The obligation constants - required isolation, cleanout hours, refuge percentage and the saved-seed fine - are engine values.
- Cash, NAV and the score effect of a downgrade or fine are engine settlement; the UI never recomputes them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
