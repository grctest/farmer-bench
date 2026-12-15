# Compaction-and-trafficability farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/59-compaction-trafficability-farmer.md`. Focus: the Guided Farm experience of protecting soil structure by timing passes well and reopening fields sensibly.

## Player fantasy

You are the one who knows when not to drive. The field is a sponge: too wet and every pass squeezes it shut; too dry and you waste a window. You want to feel the judgment - reading the ground, waiting with purpose, opening the field with drainage, and relieving compaction only when it pays.

## Goals

- **Read the ground**: trafficability with a reason, texture, water-filled pore space, compaction and the local weather.
- **Wait or go deliberately**: understand which operations are gated, what an override costs, and when the next window opens.
- **Use drainage as a lever**: install tile, set outlets, repair blowouts - and see whether the field reopens sooner.
- **Till with intent**: choose a tillage system and a pass that relieves compaction without eroding.
- **Price compaction honestly**: any cost comes from real fuel, wear and yield drag, not a made-up number.
- **Plan the windows**: see when spray, harvest and outdoor work are actually possible.

## Where it appears

- **Guided Farm:** a Field desk with a ground card; a Wait-or-go dialog; a Drainage panel; a Tillage planner; a Work-windows strip; suggestion cards ("Field 3 has been unworkable 4 days - tile would reopen it"); journal and inbox.
- **Manual:** the field-work, scheduler, infrastructure, water-operations, work-windows and observability tool groups - field status, drainage risk, microclimate, plant field, harvest field, spray field, start work order, install tile, manage water ops, repair tile - with pickers.
- **AI cockpit:** a structure view of calls and deltas - trafficability, WFPS, compaction, drainage state, window status, rejected calls with codes.

## Core loop

1. **Notice** the ground card: trafficable or not, the reason, moisture, compaction band, drainage state, and today's window.
2. **Choose** go now, wait, install tile, set the outlet, repair, or till.
3. **Confirm** after a preview: the operation, the machine, the extra wear if overriding, the window, and the expected effect.
4. **See** the result: field moisture and compaction update, the window strip changes, the journal records it.
5. **Plan** the next pass for the best window on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read ground | Field desk > Ground card | Field | Trafficability, reason, WFPS, compaction, drainage, weather |
| Run a pass | Ground card > Plant / Harvest / Spray / Work | Operation, machine, operator | Queues or runs the pass; refuses or pauses when untrafficable |
| Override traffic | Wait dialog > Go anyway | Confirm | Runs the pass with extra mud wear and fuel, clearly flagged |
| Install tile | Drainage panel > Install | Field, spacing, depth, coefficient | Posts the catalog cost and adds drainage |
| Set outlet | Drainage panel > Outlet | Field, outlet level | Applies controlled drainage |
| Block or unblock | Drainage panel > Block | Field | Stops or restores outflow |
| Repair tile | Drainage panel > Repair | Field | Fixes a blowout at the engine cost |
| Set tillage system | Tillage planner > System | Field, system | Records the policy; shows residue, erosion and relief notes |
| Read work windows | Windows strip | - | Spray, harvest and outdoor status for the day |
| Review a pass | Wait-or-go dialog > Review | Operation, machine, operator, override yes/no | Reads back the gate (open, paused or refused) with its reason, the next dry window, machine and operator availability, and the override's extra wear and fuel; the override is an off-by-default toggle that needs a second confirm, and machine and operator are pickers with their unavailable reasons |

## Screens and panels

- **Ground card:** a moisture diamond (dry, workable, marginal, too wet) with WFPS %, the reason in words, compaction band, drainage chip, and today's window.
- **Wait-or-go dialog:** operation, whether it is gated today, next dry window, override cost in wear and fuel, and a "wait - plan for day X" button beside "go anyway".
- **Drainage panel:** tile presence and coefficient, outlet level, blocked state, blowout badge, and the install/repair costs.
- **Tillage planner:** system choices with one-line consequences (residue, erosion, soil relief), and a pass preview.
- **Windows strip:** a 7-day band with spray, harvest and work statuses, each with a word and icon.
- **Compaction view:** current band, drivers (implement weight, tyre pressure, lane, wetness) and the yield factor note.
- **Empty state:** "No field selected. Pick a field to see its ground state and window."

## Feedback and consequences

- **Before commitment:** whether the pass can run today; the override's extra wear and fuel; the tile cost; the window it should use.
- **After commitment:** the pass result, compaction change, fuel and wear lines, and the updated window ("Field 3 reopened - workable from tomorrow").
- **Warnings:** too wet, frozen ground, outlet blocked, blowout not repaired, a pass that would compact a marginal field.
- **Honest limits:** compaction cost is not a price - the UI shows the yield factor and the actual operation cost separately, and says so.
- **Never hide:** the override and its consequence, or the reason a pass is paused.
- **Receipt in the dialog:** after the pass runs or queues, the dialog keeps the result - operation, field, run or paused day, compaction before -> after (or "band unchanged"), fuel and wear lines, and the new window - until dismissed; a paused pass's receipt says "paused until day X" and links to the queued row.
- **The deal before the commitment:** the dialog puts the window, the operation and the override cost side by side above Confirm; "go anyway" is never pre-selected and its wear and fuel are shown as estimates until the pass settles.

## Progression and unlocks

- **New player:** one field, one wet day, and the choice to wait.
- **Mid game:** drainage install, outlet control, and the tillage system.
- **Later:** blowout repair, compaction relief over seasons, and multi-field window planning.
- **Unlock rule:** the drainage panel opens once a field is blocked by water; tillage appears with the first field plan.

## Failure and recovery

- "Field 2 is too wet (91% WFPS). It will pause until a dry window." -> show the next window.
- "Tile blowout on Field 5. Drainage is throttled until repaired." -> repair button with cost.
- "The outlet is blocked; water cannot leave." -> unblock.
- "This tillage pass conflicts with the no-till policy." -> show the policy and a change-system option.
- Every rejection stays in the journal with the reason and the next valid action; queued work stays visible.

## Workers and automation

- Passes are work orders with machines and operators; the queue shows paused rows with a reason and a resume day.
- Work-window checks run for the operation type, so a spray window and a harvest window can differ; the strip shows both.
- Automation, when owned, shows condition and last run with a manual alternative.

## Accessibility and comfort

- Full keyboard path: map -> Field desk -> ground card -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only state: each trafficability band has a word and a texture.
- Units everywhere: %, kPa, mm, psi, L, $ - tabular figures.
- The moisture diamond has a text equivalent.
- Reduced motion stops the diamond animation; values are final.
- 8th-grade copy; "trafficability", "WFPS", "compaction" and "controlled drainage" are explained on first use.
- At 360 px the Wait-or-go dialog stacks "wait" above "go anyway" with both full-width, no horizontal scroll, and the windows strip lists day by day in text under the band.
- Axe serious/critical clean on the ground card and the dialog; the moisture diamond's accessible name reads its band word and WFPS ("marginal, 78% water-filled"), matching the visible label.

## Player mental model and learnability

- **Prerequisites:** wet soil is soft; heavy machines squeeze it; water drains downhill; some work needs dry ground.
- **Likely misconception:** a field that looks dry is workable. The card must show WFPS and the reason, and the override must teach the cost.
- **First success:** a pass that is correctly postponed and then runs in the next window without extra wear.
- **Teaching order:** read the ground, wait or go, then drainage, then tillage, then windows.
- **Safe practice:** practice mode with a marginal field; an override is previewed with its cost and can be cancelled before it runs.

## Usability risks

- **The override is taken casually** - prevention: it is never a default, it names the extra wear and fuel, and it needs a second confirm; recovery: the journal and machinery card show the cost.
- **Rainfall is read as soil moisture** - prevention: the card separates rainfall from the moisture profile; recovery: the 7-day window shows drying.
- **Tile is assumed to be working after a blowout** - prevention: the blowout badge is on the field card and the drainage chip; recovery: repair action with cost.
- **Compaction is assumed to have a price** - prevention: the view labels the yield factor as an effect, not a cost; recovery: the ledger shows only real operation costs.
- **A disabled pass with an invisible reason** - prevention: a gated operation shows the gate word and its reason on the control ("harvest - too wet, 91% WFPS"); recovery: the dialog offers "wait - plan for day X" beside the override.
- **An override cost read as settled** - prevention: extra wear and fuel are labelled estimates until the pass runs; recovery: the receipt and the machinery card show the settled numbers.

## Emotional experience and pacing

- **Before:** watchfulness - reading the sky and the ground.
- **During:** the discipline of patience - choosing not to act - followed by the satisfaction of a well-timed pass.
- **After:** calm when the field reopens without damage; a lesson when an override costs wear.
- **Peak and ending:** the peak is a field that reopens a day early because of drainage you installed; the ending is the season's compaction map. Remove the feeling of helpless waiting: every wait has a next window and an option to improve it.

## Juice and feedback moments

- **Field reopens** (level 2): the moisture diamond steps into workable and the paused row turns queued; reduced motion: static states; sound: none.
- **Tile installed** (level 2): the drainage chip changes from none to active and the water line drops; reduced motion: final numbers; sound: a soft water sound, opt-in.
- **Window opens** (level 1): the strip's day cell flips to open with the operation names; reduced motion: static cell; sound: none.
- **Blowout repaired** (level 2): the blowout badge clears and the repair receipt settles; reduced motion: static badge; sound: one low note, opt-in.

## Open questions

- Should trafficability be a single gate or shown per operation from the start?
- Is the override ever a good teaching choice outside a labelled trial?
- How much of the drainage detail belongs on this persona versus the tile-drainage farmer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason and the next dry window before any pass.
- [ ] An override shows its extra wear and fuel and is never pre-selected.
- [ ] Drainage install and repair show their cost and the field state they change.
- [ ] Compaction is shown as an effect on yield, separate from operation cost.
- [ ] Work windows are shown per operation type, not as one global status.
- [ ] The pass form uses pickers for machine and operator, and the override is off by default with its extra wear and fuel shown before a second confirm.
- [ ] A gated pass writes its reason on the control and offers the wait-for-window action.
- [ ] The dialog keeps a receipt with the run or paused day, compaction change, fuel and wear until dismissed.
- [ ] At 360 px the Wait-or-go dialog has no horizontal overflow and both choices are full-width 44 px targets.
- [ ] Axe reports no serious or critical violation on the ground card or the dialog, and the diamond's accessible name matches its visible band.

## Core dependencies (out of scope)

- Water-filled pore space, field capacity, infiltration and trafficability thresholds are engine models.
- Tile drainage, outlet retention and blowout probability are engine rules.
- Compaction uplift and yield drag are engine models; the UI never turns them into prices.
- Work-window assessment, machine wear and fuel are engine/Night authority.
