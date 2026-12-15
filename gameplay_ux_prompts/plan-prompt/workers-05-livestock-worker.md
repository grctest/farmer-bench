# Livestock worker - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-05-livestock-worker.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You run a barn that feels cared for. You set the daily chores once, see who actually showed up, notice when bedding is getting old before an animal gets sick, and decide who works the night check. Your herd's health is the visible result of chores done on time.

## Goals

- Turn animal care into a readable daily routine: feed, water, bedding, clean, vaccinate, deworm, trim, shear, inspect, dispose, vet.
- Make duty attendance honest: present, late, no-show, and what it cost the herd.
- Make welfare proactive: bedding age, missed chores and night work show up before losses.
- Keep the crew sustainable: night work is paid attention, rested after and never hidden.
- Reward a well-managed barn with healthier animals, fewer emergencies and steadier morale.

## Where it appears

- **Guided Farm:** Crew panel → Livestock hands, the barn/herd card, the duty roster sheet, welfare alerts and the daily journal.
- **Manual:** workforce, standing-duty, delegation and payroll tools in the tool browser, with forms for setting duties and reviewing chores.
- **AI cockpit:** a per-day chore timeline with duty status, bedding age, night-work exposure and welfare readings.

## Core loop

1. **Notice.** The barn card shows "Bedding 9 days old", "Evening feed not covered" or "Lambing watch tonight".
2. **Choose.** Open the duty roster and assign hands to chores, or set a standing rotation.
3. **Confirm.** Preview who is assigned, which days, what it costs and which tasks are night work.
4. **See.** Duty status pills update through the day, bedding resets, welfare moves, and the journal records what was done and missed.
5. **Next.** Cover missed chores, rest night hands, train a hand for health tasks, or adjust the rotation before tomorrow.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Hire a livestock hand | Shop → People, or Crew panel → Hire | candidate, wage within the posted band | Hand joins with skill and specialties |
| Set a standing duty | Crew panel → Roster → Add duty | chore, hand, days, start time | Duty appears on the weekly grid and in capacity planning |
| Assign tonight's watch | Barn card → Night tasks | night check / lambing watch, hand | Night-work chip on the hand and tomorrow's rest hint |
| Review a chore | Task card → Review | pass or fail, note | Chore accepted or sent back with a reason |
| Refresh bedding | Barn card → Bedding | stall group, hand | Bedding age resets and welfare stabilizes |
| Train or certify | Worker card → Train | health skill, exam | Hand can take vaccinate, deworm or vet duties |
| Coach or warn | Worker card → Performance | note | Morale and future reliability move |
| Reassign a missed chore | Alert → Cover chore | new hand | The gap closes and the alert clears |

- **Roster controls:** `Add duty` uses a chore picker grouped by animal group, a hand picker with availability reasons, weekday multi-select chips (default today) and a bounded start time; the preview shows days, hours, cost and night-work count before `Save`.
- **Defaults and bounds:** night chores default to the next rested hand and carry the rest hint; no form asks for a worker or chore id as text, and wage figures carry `¢/h`.

## Screens and panels

- **Crew panel → Livestock hands:** cards with skill, specialty badges (milker, stockperson), today's chores, fatigue and status.
- **Duty roster sheet:** a week grid of chores × days with hand chips. Night chores carry a moon icon and a "night work" tag.
- **Barn card:** bedding freshness meter with age in days, welfare badge, last vet visit, next health tasks and open alerts.
- **Herd health panel:** vaccinations due, treatments active, quarantine pens and recent diagnostics in plain language.
- **Chore timeline:** today's chores with status pills (done, late, missed, upcoming) and who was assigned.
- **Empty state:** "No livestock hands yet. Hire one to cover the barn, or keep the chores on your own list."

## Feedback and consequences

- **Before commitment:** the roster preview shows chore hours, wage cost, night-work exposure and the days affected.
- **Warnings:** "Bedding is 9 days old. Welfare starts dropping after 7." "This is night work; the hand will need rest tomorrow."
- **After commitment:** journal lines ("Jesse fed and watered the dairy herd, 2 h"), status pills that change during the day, a welfare delta on the barn card and an alert when a chore is missed.
- Missed critical chores must show the welfare and money consequence afterwards, not only a red dot.
- **Deal visible before commitment:** the roster preview keeps chore hours, wage cost, night-work exposure and the affected days together, and a night duty names tomorrow's rest need in the same block.
- **In-dialog receipt:** saving a duty keeps the sheet open with the saved rows, weekly hours and cost, plus `Add another` and `Done`; a covered missed chore shows the welfare and money result in its own receipt.

## Progression and unlocks

- **First barn:** basic feed and water chores plus bedding.
- **First health task:** vaccinate appears once a hand has the skill or certificate.
- **Muster season:** night check and lambing watch unlock with the seasonal calendar and carry their night-work tag.
- **Later:** standing rotations, foreman review of health chores and performance coaching make the barn run with less attention.

## Failure and recovery

- **Missed chore:** "Evening feed was missed. The herd lost condition." Buttons: Cover now, Reassign, Review schedule.
- **Stale bedding:** "Bedding is 10 days old. Refresh it to stop the welfare slide." Button: Refresh bedding.
- **Night overload:** "Two night watches in a row. This hand is at high fatigue." Button: Rest tomorrow, Assign someone else.
- **No-show:** the chore card stays open with "No one showed up" and a Cover chore button. Nothing is silently completed.
- **Injured hand:** their queued chores are highlighted and reassignable, and the hand shows "Unavailable: injured, back in N days".

## Workers and automation

- The roster is the automation surface: a standing duty ensures chores are attempted every day, and the player sees attendance results rather than assuming them.
- Autonomy settings decide whether a foreman may verify routine chores; health-sensitive chores show "needs owner review" unless delegation allows it.
- AI mode shows each chore decision as a card: assign, execute, review, outcome. The cockpit can replay a day's chore timeline.

## Accessibility and comfort

- Keyboard path through the roster grid with arrow keys for days and chores; Esc closes sheets.
- Status pills pair color with text and an icon (done, late, missed).
- Bedding age and welfare are written as numbers plus words, not just a colored bar.
- Reduced motion disables the day-timeline animation; the timeline is also readable as a list.
- Long chore names wrap rather than truncate, and the roster scrolls both ways with sticky headers.
- Night work is always labeled in text, not only by a moon icon.
- At 360 px the week grid becomes a per-day list with no horizontal overflow, and hand chips and status pills keep 44 px targets.
- Axe serious/critical clean on the roster sheet; each grid cell's accessible name is the visible chore, day and hand, not a coordinate.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need daily care and can assign a worker to a chore.
- **Likely misconception:** one hand can cover everything. Night watches stack fatigue, bedding welfare starts dropping after seven days, and a missed chore costs more than the wage saved.
- **First success:** set a daily feed duty, see it executed on the chore timeline, and watch the herd welfare hold.
- **Teaching order:** the barn card alerts, the roster grid, night-work tags, bedding refresh, then health tasks.
- **Safe practice:** the first barn needs only feed and water, and a missed chore is recoverable with `Cover now`.

## Usability risks

- **Leaving bedding past seven days** - prevention: the barn card shows the age and the threshold sentence; recovery: `Refresh bedding` restores welfare.
- **Stacking night watches** - prevention: the night-work chip and next-day rest hint appear at assignment; recovery: `Rest tomorrow` or `Assign someone else`.
- **Reading a status pill as done when the chore was missed** - prevention: pills pair colour with text and an icon; recovery: the missed chore alert stays open with a cover button.
- **Assuming a no-show completed the chore** - prevention: the chore card stays open with "No one showed up"; recovery: `Cover chore`.
- **An empty cell read as "no chore" instead of unattempted** - prevention: unattempted chores show `No one showed up`, never a blank or a done-style pill; recovery: `Cover chore` from the cell.
- **Bedding age missing read as fresh** - prevention: a barn with no bedding record says `No bedding record - inspect`, never 0 days; recovery: `Refresh bedding` creates the record.

## Emotional experience and pacing

- **Before:** responsibility for the barn.
- **During:** the rhythm of the week grid and small surprises.
- **After:** pride in a healthy herd; a clear consequence when a chore is missed.
- **Peak and ending:** a clean week with no welfare alerts is the peak; the nightly timeline is the ending. Remove the feeling that missed chores are silent.

## Juice and feedback moments

- **Chore done** (level 2): the status pill turns done and the bedding or welfare value moves; reduced motion: instant pill; sound: none.
- **Missed chore alert** (level 1): the alert states the welfare and money consequence; reduced motion: same; sound: none.
- **Bedding refreshed** (level 2): the bedding meter resets and the welfare badge steadies; reduced motion: instant reset; sound: none.

## Open questions

- Is the seven-day bedding threshold memorable after one warning?
- Does night work feel like a real cost, or just a label?
- Should the roster grid start as a list for first-week players?

## Acceptance criteria

- [ ] A student can set a daily feed duty and see it executed on the duty timeline without reading JSON.
- [ ] Duty status (present, late, no-show) is always visible and consequential.
- [ ] Bedding age is shown with the seven-day welfare threshold before it causes a loss.
- [ ] Night work is disclosed at assignment time and followed by a rest recommendation.
- [ ] Missed chores stay on screen with a one-click path to cover them.
- [ ] The player never sees a chore marked done that did not happen.
- [ ] Night work is a text tag with the rest hint at assignment, and the roster preview shows days, hours, cost and night-work count before saving.
- [ ] A barn with no bedding record reads `No bedding record`, never 0 days, and an unattempted chore is never a blank or done cell.
- [ ] Saving a duty ends in a receipt with the saved rows, weekly hours and cost.
- [ ] Roster sheet and barn card are axe clean, keyboard-complete (arrow keys, Escape), and overflow-free at 360 px.
- [ ] A test names the behaviour: a missed chore keeps its alert and consequence, and a no-show never marks done.

## Core dependencies (out of scope)

- The welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine. The UX shows the states and explains them.
- Off-duty life is not simulated. There is no housing or family screen to design.
- The exact herd-health effects of each chore are engine-driven; the UX surfaces the outcome and the contributing chores.
