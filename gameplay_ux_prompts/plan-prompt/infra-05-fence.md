# Fence - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-05-fence.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The fence is the line between your animals and the wide world. You want to ride the boundary, spot the sagging stretch, fix it before the herd finds the gap, and feel the difference when pasture rotation is safe again. It is stewardship with a visible stake: containment, predation and theft all hang on this humble asset.

## Goals

- Make fence condition and the 140-day inspection rhythm visible, with a clear failed state.
- Connect a failed fence to real consequences: pasture assignment refused, animals exposed, theft loss up.
- Make repair a work order with crew, materials and time, and show containment restored.
- Let a student weigh the cost of fencing against the cost of a breakout or a theft.
- Keep NAV and storm damage consistent with the rest of the infrastructure system.

## Where it appears

- **Guided Farm:** `Buildings & works` card, `Livestock and security` group. Fence rows show condition and due day. A failed fence pins a banner: `Pasture 2 cannot be assigned - north fence failed`. The `Deadline wall` carries the inspection.
- **Manual:** `More tools` -> `Infrastructure`; inspect/repair/construct; a service panel listing pastures and animal groups.
- **AI cockpit:** a `Boundary watchlist` with fence condition, due day, exposure and the model's calls.

## Core loop

1. The player tries to move a herd to pasture and sees `Assignment refused - fence F-3 failed`.
2. They open the fence card and see condition, due day and the pastures served.
3. They inspect, get the result, and choose `Repair`.
4. The preview shows crew, machine or materials, days, cost, and `Restores: Pasture 2, Herd 4`.
5. They confirm; the job completes, the pasture assignment succeeds, and the theft exposure chip improves.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect fence | Asset card | Asset, crew | Reveals condition and risk |
| Repair fence | Card or banner | Work order, crew, materials | Restores containment after the job |
| Construct improve | Asset card | Job type, crew | Adds condition in steps |
| View protected pastures | Asset card | None | Lists pastures and herds served |
| Assign pasture | Pasture screen | Herd, pasture | Re-checks fence and succeeds or refuses with reason |
| Schedule patrol | Asset card | Day, worker | Queues an inspection or patrol |
| Protect from flood | Storm warning | Asset id | Records protection |

- Repair materials are a bounded whole-number quantity defaulting to the job's requirement, with the unit named; costs clamp at cash on hand.
- Herd, pasture, crew and asset fields are pickers fed by the farm's own records; a pasture option shows its capacity and fence state so a refused choice is visible before it is made.

## Screens and panels

- **Fence card:** id, condition bar, due day, overdue chip, `Serves: Pasture 2, Herd 4`, last inspected, and a theft-exposure chip.
- **Pasture assignment sheet:** pasture, herd, capacity, fence status and a `Fix fence` link when refused.
- **Repair sheet:** crew, materials, days, cost, condition after, and the pastures reopened.
- **Breakout receipt:** if animals get out, what happened, the cost and the recovery path.
- **Theft receipt:** loss amount, deterrence breakdown with the fence's contribution, and NAV effect.
- **Records > Infrastructure:** all boundary assets.
- **Empty state:** "No fences yet. Fences keep animals in and predators and thieves out."

## Feedback and consequences

- **Before repair:** pastures and herds restored, cost, days and the risk of waiting.
- **On failure:** banner, Inbox notice and a pasture refusal that names the fence.
- **On storm:** damage receipt with the cap.
- **On repair:** containment restored, pasture assignable, theft exposure improves, one cost line.
- **Warnings:** animals near the failed fence, storm, overdue, low condition.
- **No invisible loss:** a theft line names the fence factor that raised it.
- **In-dialog receipt:** repair keeps condition before → after, cost, days and the pastures reopened on screen; the theft receipt stays open with its deterrence breakdown.
- **Deal visible before commitment:** the repair sheet shows crew, materials, days, cost and `Restores: Pasture 2, Herd 4` above the confirm; the pasture sheet shows fence status before assigning.

## Progression and unlocks

- Unlocks with the first livestock or boundary tutorial.
- Later: multiple pastures, electric fencing, guardian animals, and a `Rotation readiness` objective.
- Mastery badge: "No breakouts for a season" and "Repaired a fence before rotating".

## Failure and recovery

- `Pasture assignment refused - fence failed.` Offers repair or another pasture.
- `Animals are out.` Recovery steps: repair, round up, assign, check predation.
- `Insufficient cash.` Gap and alternatives.
- `Overdue inspection.` Risk explanation.
- `Pledged asset.` Lien and release path.
- A rejected assignment leaves the herd where it was.

## Workers and automation

- Crew and materials appear in the work order; a `ranch hand` can patrol.
- Automation can flag a due inspection and a storm; repair needs confirmation.
- A `herd manager` suggestion can warn about overstocking next to a weak fence.
- The AI cockpit shows the model's decisions and the containment result.

## Accessibility and comfort

- Condition is a number and word, not only colour.
- The refusal banner is keyboard reachable and announced.
- Pasture lists have text alternatives.
- Amounts and days use units and separators.
- Reduced motion keeps the state update.
- At 360 px the fence card and the pasture lists stack without horizontal scroll; `Repair`, `Assign` and `Fix fence` keep 44 px targets.
- Axe is clean (no serious/critical) on the fence card and the refusal banner; the banner's link names the fence (`Fix fence F-3`).

## Player mental model and learnability

- **Prerequisites:** the student knows a pasture is assigned to a herd and that animals can break out or be stolen.
- **Likely misconception:** a fence that looks intact is secure. Condition and the 140-day inspection clock decide, so the fence card must show the condition bar, due day and last inspected date together.
- **First success:** assign a herd to Pasture 2 after a repair, and watch the refusal banner clear and the theft-exposure chip improve.
- **Teaching order:** pasture refusal, fence condition and inspection clock, repair work order, storm damage, theft receipt.
- **Safe practice:** a starter pasture whose fence can fail without losing animals teaches the repair loop before a real breakout.

## Usability risks

- **Ignoring the overdue inspection chip until a pasture is refused** - prevention: the Deadline wall carries the inspection and the fence row shows the due day; recovery: the refusal banner links straight to the repair sheet.
- **Reading a theft loss as a bare number** - prevention: the theft receipt breaks out the fence's contribution alongside the other deterrence factors; recovery: the receipt can be reopened from Records > Infrastructure.
- **Repairing the wrong boundary asset** - prevention: the card names the pastures and herds it serves; recovery: the preview lists `Restores: Pasture 2, Herd 4` before the work order is confirmed.
- **The theft-exposure chip read as certainty** - prevention: it is labelled `exposure` and the tooltip gives the expected loss in dollars; recovery: the theft receipt lists each deterrence factor.
- **A breakout receipt that reads as blame** - prevention: it leads with the recovery steps and the fence's condition at the time; recovery: repair and round-up are one path from the receipt.

## Emotional experience and pacing

- **Before:** quiet stewardship - the boundary is yours to ride and check.
- **During:** focused tension when a storm or an overdue chip threatens the herd, with the repair cost in view.
- **After:** relief when containment is restored and the pasture assigns again; honesty, not blame, if a breakout happened.
- **Peak and ending:** the repair completing and the herd moving back in is the peak; the theft or breakout receipt is the ending, and it must read as a lesson, not a punishment.

## Juice and feedback moments

- **Pasture assignment refused** (level 1): the banner pins with the fence id and a `Fix fence` link; reduced motion: same banner, no slide; sound: none.
- **Repair work order completes** (level 2): the condition bar refills and the theft-exposure chip steps down; reduced motion: instant bar and chip update; sound: a soft hammer thunk, opt-in.
- **Breakout receipt** (level 3): the animals appear back in the pasture and the cost line settles; reduced motion: final values with a highlight; sound: none.

## Open questions

- Does a failed fence stop every pasture assignment, or only the pastures it serves?
- Would a student understand theft exposure better as a percentage or as an expected dollar loss per week?
- Should the breakout receipt lead with the cost or with the recovery steps?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a failed fence affects animals and theft risk.
- [ ] A pasture refusal names the fence and offers a fix.
- [ ] Repair visibly restores containment and improves exposure.
- [ ] The 140-day inspection clock and condition are visible.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.
- [ ] The repair sheet shows crew, materials, days, cost and the pastures reopened before confirm.
- [ ] The pasture assignment sheet shows fence status per pasture and names the fence when it refuses.
- [ ] The theft-exposure chip is labelled as exposure, and the theft receipt lists every deterrence factor.
- [ ] The breakout receipt leads with recovery steps, not blame.
- [ ] A test names the behaviour: a failed fence refuses the assignment and a repair makes the same pasture assignable.

## Core dependencies (out of scope)

- Pasture-assignment refusal and theft uplift from fence condition are engine-owned.
- The asset list must be visible in the observation projection.
- Breakout and predation outcomes need engine state and a recovery path.
- Storm damage and NAV pricing come from one authority.
- The 140-day clock and inspection risk are engine rules.
