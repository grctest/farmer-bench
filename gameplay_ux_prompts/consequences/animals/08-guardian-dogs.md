# Consequence audit: guardian dogs - gameplay UX prompt

> Adapted from `prompts/consequences/animals/08-guardian-dogs.md`. Focus: the Guided Farm experience of working-dog care, stale protection, predation spread, liability and recovery.

## Player fantasy

You work a small pack of guardian dogs - no products, no sale, just protection. You want to feel the partnership: a fed dog, a walked dog, a secure yard, and a flock that sleeps. And the honest chain when it slips: a stale walk, a sick dog, a bad yard - and the predators that notice. Recovery is a real cost: the vet, the repair, the reassignment, the replacement.

## Goals

- **See the baseline:** dog ids, head, health, care ages, last walk stamp, yard siting, assigned protected herds, predator controls, owner fatigue and mortality debt.
- **Name the trigger:** a skipped walk, skipped feed, water or vet care, an unsecured yard, an unfit dog assigned, the working cap exceeded, a dog's death, or rising predators.
- **Feel the first effect:** health, welfare, care age, walk stamp, yard state, assignment, predation risk and liability change - visibly.
- **Watch it compound:** fatigue, health decline, walk-freshness decay, lost deterrence and predation debt accrue under clear bounds.
- **See it spread:** every protected herd, other livestock, neighbours, carcass disposal, shared workers, owner availability and liabilities.
- **Find it again after the year boundary:** health, yard, stale walks, assignments, predation history and debt survive the rollover.
- **Act on the first warning:** a dog card that names the cause, severity, affected ids, deadline and the enabling action before the flock is lost.
- **Recover at a real cost:** feed, water and vet care, walk, repair or water the yard, reassign, set predator controls, dispose, replace - charged once and bounded, with residual damage kept.
- **Face the truth that there is no product:** a working dog cannot be sold, and any attempt is refused with a plain reason.
- **Reconcile:** disposal and replacement cash, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk working-dog page, the yard card, the walk card, the guardian assignment card, the predation card, and the bite-liability card.
- **Manual:** the working-animal, predation and sales tool groups - brief.
- **AI cockpit:** the dog and predation view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the dog card and the predation card: health, walk freshness, yard, cover, any alert.
2. **Choose** the next action: feed, water, vet, walk, repair the yard, assign, set controls.
3. **Confirm** with the cost and the expected effect - and the dog's fitness for the assignment.
4. **See** the walk stamp, cover and predation risk settle and the journal line post.
5. **Review** whether protection returned or the history and liability still carry the damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Feed / water | Dog > Feed | Quantity | Restores reserve; care ages reset |
| Vet care | Dog > Health | Service | Treats injury or illness at a posted cost |
| Walk guardian dogs | Dog > Work | Dogs | Refreshes the walk stamp and the deterrence |
| Repair yard | Yard card | - | Restores a secured, sheltered yard |
| Water yard | Yard card | - | Restores yard water |
| Assign guardian | Predation card | Dog, herd | Links a fit, freshly walked dog to a protected herd |
| Set predator controls | Predation card | Control | Adds priced protection alongside the dogs |
| Dispose | Predation card | Method | Removes a carcass and posts the charge |
| Buy replacement | Shop | Dog | Adds a working dog after a loss |

- The walk picker lists each dog with its fitness and walk freshness; the assignment picker lists only fit, freshly walked dogs and keeps the others visible but disabled with the reason (unwell, stale walk, cap reached) under the control.
- The herd picker lists protected herds by name and head; predator controls are priced checkboxes; yard repair and yard water are one-tap priced actions; feed and water are bounded, unit-labelled quantities defaulting to the reserve gap.

## Screens and panels

- **Dog header:** head, health, care ages, last walk, yard state, assigned herds.
- **Yard card:** secured, sheltered and watered as three separate checks, each with its fix.
- **Walk card:** last walk, freshness, the cover it provides, and the herds it protects.
- **Predation card:** risk by herd, guardian cover, predator controls, uncollected carcasses.
- **Liability card:** bite risk and any posted liability, with the incident that caused it.
- **Sale gate:** the deadstock refusal and the plain reason that there is no product.
- **Empty state:** "No working dogs yet. Buy a guardian dog and give it a secure, shaded yard with water."

## Feedback and consequences

- **Before commitment:** the assignment preview - dog fitness, walk freshness, herd - and the cost of a control.
- **After commitment:** the predation risk, the protection level and the journal line.
- **Warnings:** walk stale, yard unsecured or unshaded or dry, dog unwell, assignment stale, predation rising, bite risk.
- **Never hide:** lost protection, a liability, a refused sale, or the fact that recovery is partial.
- **Receipt:** a walk receipt shows the freshness restored and the cover per herd; an assignment receipt shows dog, herd and the cover gained; a refused sale receipt says in plain words that there is no product outlet.
- **The deal before commitment:** the assignment preview shows the dog's fitness, walk freshness and the herd's predation risk before and after; a predator control shows its cost before the tick.
- **Estimates stay estimates:** predation risk is labelled an estimate with its cover inputs, and a missing yard check reads "unknown", not "fine".

## Progression and unlocks

- **New player:** one dog, one yard, one flock.
- **Mid game:** walk cadence, yard repair, reassignment.
- **Later:** multiple dogs, multiple herds, bite liability, year-boundary carry-over.

## Failure and recovery

- "The dogs have not been walked. Their protection is fading." -> Walk.
- "The yard is unsecured. Protection fails closed and welfare is falling." -> Repair.
- "This dog is unwell. It cannot be assigned." -> Vet.
- "You assigned a dog with a stale walk. Cover is zero." -> Walk, reassign.
- "A bite incident was recorded. The liability is posted." -> View liability.
- "Dogs cannot be sold. They have no product outlet." -> Keep or dispose.
- Every refusal keeps the dog selected and names the next valid action.

## Workers and automation

- Walks and yard chores are work orders. The crew panel shows who is assigned and what is skipped.
- The plan queue can stage: feed -> walk -> repair yard -> assign.

## Accessibility and comfort

- Keyboard path: dog list -> dog page -> yard or work -> action -> confirm.
- Cover, health, yard checks and liability are icon + text.
- Numbers in head, days and dollars, tabular and with units.
- Reduced motion for the predation overlay; no flashing on a bite or predation event.
- Plain copy for deterrence, guard cover, liability and disposal, with a tooltip on first use.
- At 360 px the yard checks and the predation card stack with no horizontal scroll; yard state is words ("secured", "unshaded") plus icon; walk and assign are 44 px targets.
- Axe clean on the dog page with the assignment and liability dialogs open; the "Assign guardian" name includes the dog and the herd it protects.

## Player mental model and learnability

- **Prerequisites:** dogs need food, water, vet care and work, and a guardian protects only when fit and freshly walked.
- **Likely misconception:** "a dog in the yard is protection." The assignment card shows fitness and walk freshness, and a stale walk means zero cover.
- **First success:** a walked dog in a secure yard holding predators off one flock.
- **Teaching order:** feed and water -> walk -> yard -> assignment -> predation -> liability -> replacement.
- **Safe practice:** practice mode; an assignment is previewed before it links.

## Usability risks

- **A stale walk looks like cover** - prevention: the assignment card shows freshness and efficacy; recovery: walk and reassign.
- **Yard defects are invisible until predation** - prevention: the yard card lists secured, sheltered and watered as three checks; recovery: repair or water.
- **A bite liability is treated as a notice** - prevention: the liability card shows the amount and that it persists; recovery: none - it stays on the record.
- **Trust risk: predation risk is an estimate, not a guarantee** - prevention: label it and show the cover behind it; recovery: add controls and guardians.
- **An unfit dog is assigned because the picker looks uniform** - prevention: disabled options stay listed with their reason under the control; recovery: vet or walk from the same dialog and assign again.
- **A stale walk is trusted as cover** - prevention: the assignment preview shows freshness and the cover it actually yields; recovery: walk and reassign, with the gap kept in the history.

## Emotional experience and pacing

- **Before:** affection and responsibility.
- **During:** routine work, then a predation card that raises the stakes.
- **After:** relief when the flock is safe, grief at a dog's death.
- **Peak and ending:** the first predation save is the peak; the replacement purchase is the ending. Remove blame, keep responsibility.

## Juice and feedback moments

- **Walk** (level 1): the walk stamp refreshes and the cover chip rises; reduced motion: static chip; sound: none.
- **Predator turned away** (level 2): a calm "flock safe" beat with the dog marker; reduced motion: static card; sound: one bark, opt-in.
- **Bite incident** (level 2): a sober card, never a celebration; reduced motion: static card; sound: none.
- **Replacement** (level 3): the new dog appears with its stats and the yard check; reduced motion: static card; sound: quiet.

## Open questions

- Should dogs be named individuals?
- How visible should the night's predation results be?
- Should bite liability appear in the standard ruleset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A dog with a stale walk provides zero cover and the UI says so.
- [ ] A bad yard fails closed and penalizes welfare.
- [ ] An unfit or dead dog cannot be assigned.
- [ ] The dog has no saleable product and every sale attempt is refused.
- [ ] Predation losses reach the protected herds and their sale value.
- [ ] A bite liability posts once and survives reassignment.
- [ ] A replacement does not restore a dead dog's protection for free.
- [ ] The assignment picker disables unfit or stale-walk dogs with the reason visible, and the preview shows cover before and after.
- [ ] Feed and water are bounded, unit-labelled and defaulted to the reserve gap.
- [ ] The walk receipt shows the freshness and the herd cover; a sale attempt is refused in plain words because there is no product outlet.
- [ ] The dog page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the assignment and liability dialogs open.

## Core dependencies (out of scope)

- Predation, walk decay, welfare and bite probability are engine calibration; the UI displays them.
- The working-dog cap and siting rules are engine/catalog truth.
- Liability and NAV are engine settlement; the UI reconciles but never recomputes.
