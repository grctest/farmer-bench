# Equipment winter lay-up farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md`. Focus: the Guided Farm end-of-season ritual of fogging, fuelling and storing idle machines before the freeze, and the spring morning that proves whether it worked.

## Player fantasy

It is the last warm afternoon before the freeze. You walk the yard with a clipboard of machines, decide which ones go under cover, fog them, treat the fuel, and close the season knowing spring will not bring a yard full of seized engines and flat batteries.

## Goals

- **See the yard clearly:** every machine's state - working or idle, covered or open, condition, and whether lay-up is applied.
- **Know the deadline:** the freeze threshold is signalled early with a countdown, not discovered the morning after.
- **Lay up for a real cost:** fogging, fuel treatment and cover post a real charge with a notice and a receipt.
- **Feel real protection:** lay-up reduces cold wear, and the winter log shows the difference between covered and exposed machines.
- **See honest exposure:** machines left out through the freeze show condition loss, and the card attributes it.
- **Weigh cost against damage:** the lay-up fee beside the cold damage avoided, in the same units.
- **Start spring informed:** each machine's spring condition tells the lay-up story.

## Where it appears

- **Guided Farm:** the Equipment desk - a yard board of machine tiles, a freeze countdown card, the lay-up dialog, the winter exposure log and the spring start-up card. The lay-up dialog and the spring card carry the depth.
- **Manual:** `get_machinery_status` and the lay-up form; machine, cover and cost are fields with units.
- **AI cockpit:** the machinery status call, the lay-up order and the condition deltas through winter.

## Core loop

1. **Notice** the freeze countdown and the idle machines still open in the yard.
2. **Choose** which machines to lay up, and whether each gets cover.
3. **Confirm** the lay-up after a preview of the fee, what it protects and what it does not.
4. **See** the notice and the receipt, then the winter log as cold nights pass.
5. **Open spring** with each machine's condition, and decide what needs service first.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Review the yard | Equipment desk | Filter | Machine list with idle, cover and lay-up state |
| Read the freeze countdown | Freeze banner | - | Days to the threshold and the reason |
| Lay up a machine | Machine tile > Lay up | Machine, cover | Fee posted, fogging and storage recorded |
| Leave a machine out | Machine tile > Leave out | Machine | The choice is recorded with its risk |
| Read the lay-up notice | Lay-up receipt | - | What was done, what is covered, what is not |
| Read the winter log | Winter card | - | Cold exposure and condition change per machine |
| Open spring | Spring card | - | Condition, first service need and the story |

- Machine is a picker showing idle state and condition; cover is an explicit yes/no with the bay count shown, and a machine with a booked job is listed disabled with "finish or cancel the job first".
- The lay-up dialog shows the fee, what is protected and what is not, and the machines with no cover available, in one summary before Confirm; Confirm is disabled for an already-stored machine with the reason "already stored".
- The yard board filter is a select (all, exposed, worst condition, stored), so a full yard stays a sortable list rather than a wall of tiles.

## Screens and panels

- **Yard board:** one tile per machine with an icon plus text for working, idle, covered or open, a condition bar and a lay-up badge; sortable by "exposed" and "worst condition".
- **Freeze banner:** "First freeze in N days" with the threshold named, the countdown as a number and a plain line for what the freeze does to an exposed machine.
- **Lay-up dialog:** the fee in dollars and cents, the cover option, what lay-up protects, what it does not, and the notice text that will be filed.
- **Lay-up receipt:** the posted fee, the machine, the cover and a link to the journal notice.
- **Winter log:** per machine, the cold nights experienced and the condition change, capped where the engine caps it and labelled as such.
- **Spring card:** each machine's condition, the first service it needs and a one-line comparison with last spring.
- **Empty state:** "Every machine is out of the freeze or already stored. Nothing to do until the countdown starts."

## Feedback and consequences

- **Before commitment:** the fee, the cover choice, the protection it gives and the exposure a machine would carry if left out.
- **After commitment:** the notice, the receipt and the machine's tile changing to stored; later, the winter log lines.
- **Warnings:** freeze within a few days, an idle machine still open, a machine booked for work that cannot be laid up yet.
- **Never hide:** that the fee is posted whether or not the winter is harsh, that cover protects less than the player may assume, or that the engine's cold-loss log has a cap.
- **The deal is visible before commitment:** the lay-up dialog shows the fee in dollars and cents, the cover choice, what is protected and what is not, and the exposure a left-out machine carries, before the fee posts.
- **In-dialog receipt:** after Confirm, the receipt stays open - fee posted, machine stored, cover yes/no - with a link to the journal notice, instead of a notice alone.

## Progression and unlocks

- **New player:** one small machine, one freeze and one lay-up; the countdown and the receipt teach the ritual.
- **Mid game:** a fleet with cover decisions and a machine that must be freed from a job first.
- **Later:** a full yard, a winter log with real comparison, and a spring service plan.

## Failure and recovery

- "This machine still has a job booked. Finish or cancel it before lay-up." -> The job link is on the tile.
- "The first freeze is tonight. Machines left out will take cold wear." -> Lay up now or record the choice to risk it.
- "Lay-up is already applied to this machine." -> Show the receipt; never charge twice.
- "The engine has no spring condition estimate yet." -> Show "Condition unavailable" with the reason, never a guessed number.

## Workers and automation

- A lay-up is a work order: the crew that fogs and stores the machine is shown, with its shift and queue position.
- The yard board shows who is free; a lay-up never silently takes a crew that is committed to harvest.
- Automation can queue lay-up for idle machines, but every queued machine is listed for the player to review before the fee posts.

## Accessibility and comfort

- Keyboard path: freeze banner -> yard board -> lay-up dialog -> confirm, with focus returning to the machine tile.
- Stored, covered and exposed are icon, text and pattern, never color alone.
- The fee is shown in dollars and cents with tabular figures; days are shown as whole numbers with the threshold named.
- Reduced motion: the winter log updates as a static list; no snow animation is required for meaning.
- Plain copy: "lay-up", "cover" and "cold wear" are explained on first use.
- The lay-up dialog is keyboard complete: the cover choice is a radio group with arrow keys, Escape cancels before the fee posts with focus returned to the machine tile, and the Confirm names the machine.
- At 360 px the yard board is one column with each tile's state as icon plus word, no horizontal overflow, and each tile is at least 44 px tall with an accessible name matching its visible state (axe serious/critical clean).

## Player mental model and learnability

- **Prerequisites:** Cold is hard on batteries, fuel and seals, and storing a machine well protects it.
- **Likely misconception:** "A roof is enough." Cover is not the same as lay-up - the dialog separates fogging, fuel treatment and cover, and the winter log shows what each machine actually had.
- **First success:** laying up one machine and watching its exposure line disappear from the winter log.
- **Teaching order:** freeze countdown -> idle list -> lay-up -> cover -> fee -> spring condition.
- **Safe practice:** a practice winter with a small machine and a short countdown; lay-up is previewed and cancelable before the fee posts.

## Usability risks

- **One machine is forgotten in the yard** - prevention: the "exposed" filter and a countdown warning; recovery: lay up late at the shown risk.
- **The fee is charged twice** - prevention: the tile shows "stored" and the dialog disables the action; recovery: the receipt is linked from the journal.
- **Cover is assumed to protect everything** - prevention: the dialog lists what cover does and does not protect; recovery: the winter log attributes each loss.
- **A notice is mistaken for protection** - prevention: the receipt shows the posted fee and the state change, not just the notice; recovery: the spring condition is the proof.
- **A capped cold-loss log reads as full protection** - prevention: the winter log labels the cap and what it hides; recovery: the spring condition is the settled answer.
- **The dialog is left open during a freeze and the fee posts late** - prevention: the frozen state is shown in the dialog header and the fee posts only on Confirm; recovery: the receipt date is recorded and the countdown never moves backwards.

## Emotional experience and pacing

- **Before:** end-of-season fatigue with a hint of satisfaction - the last chores.
- **During:** a focused checklist as the countdown narrows and the yard empties.
- **After:** peace of mind, or an honest pang for the machine left out.
- **Peak and ending:** the peak is the freeze arriving with the yard buttoned up; the ending is the spring card. Remove nagging ambiguity - every machine is either stored or knowingly exposed.

## Juice and feedback moments

- **Freeze countdown crosses a threshold** (level 1): the banner tightens its copy and the exposed count appears; reduced motion: static text; sound: none.
- **A machine is laid up** (level 2): the tile gets its cover badge and the receipt posts; reduced motion: final badge; sound: one soft latch, opt-in.
- **Spring start** (level 3): each machine's condition settles and the stored ones read healthy; reduced motion: final list; sound: one warm engine start, opt-in.

## Open questions

- Should cover be a per-machine choice, a shed capacity, or both?
- How much of the cold-loss cap should the player see before spring?
- Does the yard board stay fun at twenty machines, or does it need grouping by shed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The yard board shows idle, covered and lay-up state for every machine.
- [ ] The freeze deadline is signalled with a countdown before it arrives.
- [ ] Lay-up previews its fee and protection, posts a receipt, and cannot double-charge.
- [ ] A machine left out shows its cold exposure honestly, including any engine cap.
- [ ] Spring condition reflects the lay-up choice for each machine.
- [ ] No raw tool name, JSON or machine id appears on a player surface; the lay-up dialog shows fee, cover and protection before commitment and ends in a receipt linked to the notice.
- [ ] The fee is unit-labelled with tabular figures, days are whole numbers with the threshold named, and an unavailable spring condition is "unavailable", never a guess.
- [ ] A machine already stored or in a job cannot be laid up from the dialog, and the disabled reason is visible.
- [ ] The yard board and lay-up dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: lay-up posts the fee once, the tile becomes stored, and the winter log attributes exposure to the machines left out.

## Core dependencies (out of scope)

- Cold wear, the cold-loss cap, cover protection and the lay-up fee posting are engine-owned; the UI displays them.
- The freeze calendar and the freezing-season threshold come from the engine; the UI shows the countdown and never moves the date.
- Lay-up as a state mutation is engine authority; the UI reflects the machine's state and never claims protection it did not receive.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
