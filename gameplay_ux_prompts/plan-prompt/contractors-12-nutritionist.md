# Nutritionist - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-12-nutritionist.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your herd is eating you out of house and home and the feed conversion numbers are drifting. Or you're worried about copper. You pay a nutritionist for a ration plan, but she sells feed too - so you learn to separate the science from the sales pitch before you change what your animals eat.

## Goals

- Let the player consult a nutritionist (fee, two-day reply, nutrition topic) for ration, FCR, phase-feed and mineral advice.
- Make copper safety a hard, visible check: no advice can create a toxic ration.
- Show the conflict of interest before a ration change, and make a second opinion an easy, legitimate move.
- Keep advice and ration changes separate, with the feed inventory and cost impact visible.
- Preserve the specialist's standing and the pending-consult record.

## Where it appears

- **Guided Farm:** Herd nutrition card with ration, FCR, mineral balance and a copper-risk gauge; "Ask a nutritionist" verb; consult composer; reply card with a conflict ribbon; ration change preview; feed inventory link.
- **Manual:** request_consultation form (specialist: nutritionist, topic: nutrition); ration/feed tools; copper-risk assessment panel; professional-fee ledger line.
- **AI cockpit:** the trace shows the agent identifying an FCR problem, consulting, reading the reply, checking copper risk, and proposing or rejecting a ration change. A decision line records "copper gate passed/blocked".

## Core loop

1. **Notice** - the herd card shows rising FCR, a phase-feed mismatch, a mineral warning or a copper question.
2. **Inspect** - open the nutrition panel: ration, FCR trend, phase, minerals and copper-risk gauge.
3. **Consult** - write a brief, pay $120, wait two days.
4. **Weigh** - read the suggestion with confidence, bias and the "sells feed" conflict badge. If it recommends a product, check copper safety and consider a second opinion.
5. **Change or decline** - apply a ration change with a before/after preview (feed cost, expected FCR, copper risk), or record no action. Next: watch FCR and herd health.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect nutrition | Herd card | Herd | Ration, FCR, phase, minerals, copper gauge |
| Ask nutritionist | Herd card / panel | Brief (>= 12 chars), topic nutrition | Charges $120; queues a 2-day reply |
| Read reply | Reply card | - | Suggestion, confidence, bias, conflict |
| Second opinion | Reply card | Brief | Another consult if budget allows |
| Preview ration | Action plan | Ingredients, amounts | Before/after feed cost, FCR, copper risk |
| Apply ration | Preview sheet | Confirm | Changes feed state; posts feed cost |
| Run copper check | Ration sheet | Ration | Blocks unsafe copper levels |
| Dismiss advice | Reply card | Reason (optional) | Records the decision |
| Cancel consult | Consult card | Confirmation | Standing adjustment; fee outcome stated |
| Preview and apply a ration | Ration preview | Ingredient rows with amounts in kg bounded by feed stock; species/phase pickers; copper computed per kg | Before/after columns update live; Apply is disabled only when the copper gate or feed stock blocks it, with the reason on the row |

## Screens and panels

- **Nutritionist panel:** $120, 2-day reply, confidence meter, "May profit from feed sales" badge and budget chips.
- **Herd nutrition card:** current ration, FCR sparkline, growth phase, mineral rows and a copper gauge with Safe / Caution / Toxic bands.
- **Brief composer:** species, phase, current feed, symptom checklist and a summary of what the nutritionist will see.
- **Reply card:** suggestion chip, explanation, conflict ribbon and the three next-step buttons.
- **Ration preview:** a two-column before/after table (ingredient, amount, cost, protein/energy, copper) and a hard red block when copper is unsafe, with the safe limit.
- **Consult tracker:** pending, due day, brief quality and the reply notice.

## Feedback and consequences

- **Before the consult:** fee, lag, scope and conflict disclosure.
- **At reply:** advice-only banner; no feed or herd state changes.
- **Before applying:** feed inventory check, cost delta, expected FCR direction and the copper gate.
- **After applying:** ration and feed inventory update, cost posts, and the herd card shows the expected production response over time.
- **Conflict:** a product-pushing suggestion with low confidence defaults to "Second opinion", and a copper-unsafe suggestion is blocked even if the reply recommends it.
- The $120 fee never improves production on its own.
- **In-dialog receipt:** the consult receipt states the $120 fee, reply day and "advice only"; applying a ration ends with its own receipt (feed cost delta, copper level, expected FCR direction, inventory after). Each stays until dismissed, and the herd card shows a response only after the ration is applied.
- The ration preview is the deal: before/after feed cost, copper, protein/energy and expected FCR direction sit beside Apply, and a copper-unsafe plan cannot be signed.

## Progression and unlocks

- Unlocks with the first herd and a feed decision, or after the livestock tutorial.
- First task: consult, preview a ration, and apply or reject it.
- Later layers: phase feeding across life stages, mineral balancing, copper safety across species, and managing the shared consult budget.
- Complexity grows with species and feed options, not with hidden modifiers.

## Failure and recovery

- **Out-of-scope brief:** point to the vet for disease or the agronomist for crops; no charge.
- **Short brief / budget exhausted:** inline, no charge.
- **Unsafe copper:** "This ration would exceed the safe copper level for this species. Lower the supplement or choose another plan." with the numbers.
- **Feed shortage:** "Not enough feed in store - buy feed or reduce the ration." with a Shop link.
- **No cash:** show the shortfall and options.
- **Overdue reply:** card remains with a waiting state.
- Cancellation states standing and fee outcome before confirming.

## Workers and automation

- The nutritionist is a counterparty; standing is visible in the panel and Records directory.
- Applying a ration may create feed-mix work for staff; the crew panel shows the work order and who is free.
- The plan queue can chain "consult -> preview -> apply" with a copper check between steps.
- In AI mode the agent may propose a ration; the cockpit shows the conflict badge and copper gate so the model's judgment can be reviewed.

## Accessibility and comfort

- Copper bands use text plus a gauge and are announced with the numeric level.
- Before/after ration tables have row headers and a text summary of the biggest changes.
- Money in dollars; feed amounts in kilograms or tonnes with units; FCR as a labelled ratio.
- Reply arrival is announced in a live region.
- Reduced motion removes chevron animations; the FCR trend has a table alternative.
- Forms keep species/phase first and collapse advanced mineral rows.
- At 360 px the before/after table collapses to paired rows per ingredient with no horizontal overflow, and the ingredient steppers keep 44 px targets.
- Axe is clean for serious/critical; the copper gauge's text alternative reads the same level as the visible band ("Copper 42 mg/kg - Toxic above 40"), and Apply is named by its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a herd, knows feed costs money, and can read a simple ratio like FCR.
- **Likely misconception:** "the nutritionist's plan is automatically safe." She sells feed, and copper limits are a hard gate regardless of the advice.
- **First success:** consult on a rising FCR, preview a ration change with the before/after table, and apply or reject it with a recorded reason.
- **Teaching order:** read the herd nutrition card, consult, check the copper gate, then preview and apply.
- **Safe practice:** the ration preview is non-binding, so a student can compare rations and copper levels before changing feed.

## Usability risks

- **Accepting a product-pushing suggestion without scrutiny** - prevention: the conflict ribbon appears on the reply and low-confidence product advice defaults to "Second opinion"; recovery: the second-opinion brief pre-fills.
- **Applying a copper-unsafe ration** - prevention: the preview shows a hard red block with the safe limit; recovery: the block names the excess and suggests lowering the supplement.
- **Assuming the $120 fee improved production** - prevention: the reply carries an advice-only banner; recovery: the herd card shows the production response only after a ration is applied.
- **Running out of feed after applying** - prevention: the preview checks feed inventory; recovery: the shortage message links to the Shop and the ration can be reduced.
- **A missing FCR or copper value shown as safe/zero** - prevention: an unmeasured value reads "not available" and the copper band says "cannot assess", never Safe; recovery: the ration can be previewed but not applied until the check runs.
- **A blocked Apply with no visible reason** - prevention: the block is a row-level message with the safe limit and the excess; recovery: the suggested fix (lower the supplement) is one click away.

## Emotional experience and pacing

- **Before:** mild worry - feed bills are high and FCR is drifting.
- **During:** analytical focus, balancing cost, FCR and mineral safety.
- **After:** confidence when the preview is explicit, or caution when copper blocks a tempting plan.
- **Peak and ending:** the copper gate verdict is the peak; the herd card's FCR trend after the change is the ending. Remove the feeling that advice is a purchase.

## Juice and feedback moments

- **Reply ready** (level 2): the reply card arrives with the conflict ribbon and confidence; reduced motion: static card; sound: soft bell, opt-in.
- **Copper gauge** (level 1): the gauge moves between Safe / Caution / Toxic with the numeric level; reduced motion: same gauge, no needle animation; sound: none.
- **Ration applied** (level 3): feed inventory drops and the FCR trend line appends a new point; reduced motion: final values; sound: grain scoop, opt-in.
- **Unsafe copper block** (level 2): the red block holds with the limit and the excess amount; reduced motion: static block; sound: none.

## Open questions

- Do students check the copper gate before applying, or only after a block?
- Is the FCR sparkline readable to someone who has never seen a ratio trend?
- Should the nutritionist's conflict badge ever block a plan, or is a strong nudge enough?

## Acceptance criteria

- [ ] A student can consult, preview a ration change and apply or reject it with a recorded reason.
- [ ] Advice alone never changes FCR, feed or herd state.
- [ ] The conflict of interest is visible before a product recommendation is accepted.
- [ ] An unsafe copper ration is blocked with the numbers, regardless of the advice.
- [ ] Feed cost and inventory update exactly once after applying.
- [ ] The pending consult, due day and reply notice are inspectable.
- [ ] Budget and out-of-scope rejections charge nothing.
- [ ] Cancellation shows standing and fee consequences first.
- [ ] The consult and the ration application each end in an in-dialog receipt, and the fee alone changes no herd or feed state.
- [ ] Ration amounts are bounded by feed stock and unit-labelled in kg, and the copper level is computed and shown before Apply.
- [ ] An unsafe copper plan is blocked with the limit and excess, even when the reply recommends it.
- [ ] An unavailable FCR or copper value reads "not available", never 0 or Safe.
- [ ] At 360 px there is no overflow, targets meet 44 px, the flow is keyboard-complete with Escape and focus return, axe is clean for serious/critical, and a test names the copper gate.

## Core dependencies (out of scope)

- Feed composition, FCR production response, mineral metabolism and copper toxicity thresholds are engine-owned. The UX displays their model; it does not invent a second one.
- The full ration optimizer and feed catalog are core systems; the preview reads their values.
- Whether the conflict should force a second opinion is a core rule; the UX can only surface and encourage it.
