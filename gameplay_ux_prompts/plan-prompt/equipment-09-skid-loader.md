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

## Acceptance criteria

- [ ] A student can repair a structure with the loader without reading JSON.
- [ ] Attachment state is required and visible.
- [ ] Structure condition, resale and spoilage consequences update visibly after repair.
- [ ] Repairing the loader and repairing a structure are clearly different actions.
- [ ] Grounded or under-resourced jobs are blocked with a next step.
- [ ] Auction preview shows net cash and NAV.
- [ ] Loader and structure state persist across save and year boundary.

## Core dependencies (out of scope)

- Structure condition, storm-damage cap, spoilage contributions and resale are server-side.
- Construct work-order binding and attachment effects are engine mechanics.
- Auction settlement and lien rules are core.
- The loader's zero-day lead and used condition are catalog facts.
