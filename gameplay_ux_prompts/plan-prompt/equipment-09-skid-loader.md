# Skid loader - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-09-skid-loader.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The skid loader is the farm's handyman: small, nimble, and always attached to the job nobody notices until it is not done. The fantasy is keeping the farm together - fixing the bin before the grain spoils, restoring a battered shed, and knowing that the quiet machine in the corner protects everything else.

## Goals

- Acquire and run a loader for `construct` work that restores structures.
- Make attachment configuration real: bucket, blade or forks are states, not labels.
- Show the value: structure condition and resale restored, spoilage avoided.
- Distinguish repairing the loader from repairing a structure.
- Keep wear, fuel, service and resale visible on a modest machine.

## Where it appears

- **Guided Farm:** a Structures card with condition bars and a "Repair" suggestion when a bin or shed drops, plus a Loader card in Holdings.
- **Manual:** construct work orders, attachment configuration, structure repair dialog, refuel, repair and auction.
- **AI cockpit:** attachment changes, construct jobs, structure condition before/after and the spoilage consequence.

## Core loop

1. **Notice:** a structure condition bar turns amber; storage spoilage risk appears.
2. **Choose:** the attachment for the job and the `construct` work order.
3. **Confirm:** hours, fuel, wear, and expected condition restored.
4. **See:** the structure condition rises, resale recovers, and spoilage risk falls.
5. **Next:** continue other structures or park and service the loader.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease loader | Shop card | Option, confirm | Loader available (0-day lead) |
| Configure attachment | Machine card | Bucket, blade, forks | 0.5 h switch, bound state |
| Assign construct job | Structure card or work order | Structure, job | Condition restored over hours |
| Repair structure | Structure card | Material cost | Condition and resale up |
| Refuel | Machine card | Litres | Tank filled |
| Repair / sell loader | Machine card | Option | Downtime or proceeds |

- Control specificity: the attachment control is a picker named by job fit ("Forks - for structure repair", "Bucket - for material moving") with the current attachment chip beside it; switching shows the 0.5 h cost before confirming and the construct preview's required-attachment row updates to match.

## Screens and panels

- **Shop card:** T1 loader, construct operation, $30,000 new / $15,750 used / $675 lease, "available now".
- **Loader card:** condition, hours, 70 L tank, fuel, service countdown, attachment chip.
- **Structure list:** bin, shed, silo cards with condition bar, resale value, spoilage multiplier and a Repair button.
- **Construct job preview:** attachment required, hours, fuel, wear, materials, expected condition gain.
- **Repair structure dialog:** damage breakdown (storm damage capped), materials, labour, loader hours, resulting condition and resale.
- **Auction card:** hammer, commission, transport, net.

## Feedback and consequences

- **Before a job:** required attachment and materials; a mismatched attachment is blocked with "Switch to forks".
- **After a job:** condition restored, resale updated, spoilage reduced, and hours/fuel/wear booked.
- **Failed bin:** a clear spoilage consequence on stored grain - "each failed structure adds 0.25 spoilage" in plain words.
- **Loader breakdown:** repair options; structures wait with a visible risk.
- **Sale/auction:** net proceeds and NAV preview.
- **Deal before commitment:** the construct-job preview shows hours, fuel, wear, materials and the expected condition gain, with resale before and after, and the repair dialog shows its materials-plus-labour quote against the structure's current condition.
- **Receipt in the dialog:** a finished repair ends on a stage that pairs the condition gained with the spoilage multiplier change and the loader hours booked, with a "Repair another structure" action.

## Progression and unlocks

- The loader appears when the first structure needs repair.
- Attachment variety unlocks as jobs demand them.
- Structure maintenance planning unlocks after the first repair.
- The spoilage-protection value is surfaced when a bin fails.

## Failure and recovery

- Wrong attachment: blocked with a one-click switch.
- Missing materials: shows quantity and a purchase link.
- Grounded site (mud/frost): reason plus wait forecast.
- Loader breakdown: repair, lay up, or contractor fallback.
- Storm damage over the cap: explained, with what the player can and cannot restore.
- Rejected job rolls back without restoring condition for free.

## Workers and automation

- Binds an operator; a contractor is a quoted fallback for structure repair.
- The plan queue can schedule seasonal maintenance; the advisor can flag "bin at 40% condition", and the copilot can draft repairs.

## Accessibility and comfort

- Condition bars have numbers; spoilage risk is text + icon.
- Keyboard path from structure list to job preview to confirm.
- Attachment names are explicit; reduced motion keeps bars static.
- Keyboard: the structure list is a table with row actions, Enter opens the job preview, Tab reaches attachment, materials and Confirm, and Escape returns from either repair dialog to the structure list with focus on the row.
- At 360 px the structure cards stack with no horizontal overflow; 44 px targets on Repair and the attachment picker; axe clean for serious/critical violations in both repair dialogs; condition bars expose their numeric percentage as text.

## Player mental model and learnability

- **Prerequisites:** the student knows structures (bin, shed, silo) have condition and that poor condition risks the grain stored in them.
- **Likely misconception:** repairing the loader fixes the building. The loader is the tool; the structure repair spends materials and restores the structure's condition and resale, so the two dialogs must look clearly different.
- **First success:** switch to forks, repair one amber-condition bin, and watch its condition bar and spoilage multiplier improve.
- **Teaching order:** structure condition and spoilage risk, attachment for the job, construct job preview, structure repair vs loader repair, then maintenance planning.
- **Safe practice:** a rejected job rolls back without restoring condition for free, and the swap to the right attachment is one click.

## Usability risks

- **Confusing loader repair with structure repair** - prevention: separate cards, icons and verbs ("Repair loader" vs "Repair structure"), each naming its cost; recovery: each dialog links to the other.
- **Running a construct job with the wrong attachment** - prevention: the mismatch is blocked with "Switch to forks"; recovery: the one-click switch is inside the refusal.
- **Ignoring the spoilage multiplier on a failing bin** - prevention: the structure list shows condition, resale and spoilage together in plain words ("each failed structure adds 0.25 spoilage"); recovery: the bin card prioritizes repair.
- **Expecting storm-damage repair to restore everything** - prevention: the damage breakdown shows the storm cap; recovery: the dialog explains what can and cannot be restored.
- **A missing condition or resale value reading as zero** - prevention: unpublished figures say "not published" instead of 0%, and a bar with no data is hatched, not empty; recovery: the structure record says where the value comes from.
- **A repair button greyed out with no visible cause** - prevention: a blocked Repair names the cause ("missing 12 boards - buy materials", "site frozen") in the row itself; recovery: the dialog links to the purchase or the wait forecast.

## Emotional experience and pacing

- **Before:** quiet concern as a condition bar turns amber.
- **During:** hands-on satisfaction from matching attachment to job.
- **After:** relief that grain risk fell and the farm is a little more solid.
- **Peak and ending:** the condition bar rising on a repaired bin is the peak; the spoilage-risk drop is the ending. Remove the panic of an unexplained grain loss.

## Juice and feedback moments

- **Structure repaired** (level 2): the condition bar rises and the spoilage multiplier ticks down; reduced motion: final values; sound: wrench clank, opt-in.
- **Attachment switch** (level 1): the attachment chip swaps with a 0.5 h time cost shown; reduced motion: chip updates; sound: none.
- **Spoilage warning** (level 1): an amber grain icon on the structure card; reduced motion: static icon; sound: none.
- **Auction preview** (level 1): hammer, commission, transport and net settle in order; reduced motion: same; sound: none.

## Open questions

- Is a 0.25 spoilage penalty per failed structure legible as a real cost, or does it need a dollar example on the card?
- Which attachment gets used first most often, and can the game default to it safely?
- Does the player understand that structure resale value recovers after repair, or does it need a before/after number?

## Acceptance criteria

- [ ] A student can repair a structure with the loader without reading JSON.
- [ ] Attachment state is required and visible.
- [ ] Structure condition, resale and spoilage consequences update visibly after repair.
- [ ] Repairing the loader and repairing a structure are clearly different actions.
- [ ] Grounded or under-resourced jobs are blocked with a next step.
- [ ] Auction preview shows net cash and NAV.
- [ ] Loader and structure state persist across save and year boundary.
- [ ] No raw tool name, JSON or machine id appears; attachments are named by job fit and the structure is a labelled card.
- [ ] The job preview shows hours, fuel, materials and expected condition gain before confirming, with estimates labelled.
- [ ] A missing condition or resale value is stated as not published, never drawn as zero.
- [ ] A blocked Repair shows its reason in the row, and the repair ends in a receipt pairing condition gained with spoilage change.
- [ ] At 360 px the structure cards have no horizontal overflow and axe is clean in both repair dialogs.

## Core dependencies (out of scope)

- Structure condition, storm-damage cap, spoilage contributions and resale are server-side.
- Construct work-order binding and attachment effects are engine mechanics.
- Auction settlement and lien rules are core.
- The loader's zero-day lead and used condition are catalog facts.
