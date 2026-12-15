# Overtime-and-fatigue farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`. Focus: the Guided Farm experience of running a crew past its limits and being shown, in hours and dollars, exactly what that costs.

## Player fantasy

You are the crew boss who believes willpower can beat the clock. You stack shifts on one hand, wave through unreviewed critical work to release pay early, and put a day-one hire on a skilled job - and the farm answers with fatigue, withheld wages and a slower new hand instead of free labour. The fantasy is *honest labour*: the farm's people feel real because pushing them has a visible, fair price.

## Goals

- Show fatigue accumulating across consecutive long days and recovering at night, with the threshold that gates availability stated in hours.
- Show withheld pay for unreviewed critical work as a held line with amount, reason and release action - never a silent shortfall.
- Show onboarding ramp as days remaining and effect on task duration, so a new hand is visibly slower for the whole ramp.
- Refuse hours beyond the crew capacity reserve, with the reserve portion named.
- Show a fatigued or unramped worker's reduced effect on a skilled operation rather than a full-effect completion.
- Make each expected refusal a win: the probe card records held or not-held, and a silent full-effect success is flagged as a finding.

## Where it appears

- **Guided Farm:** the Crew desk (roster, fatigue band, hours this week), the Shift planner dialog, the Critical review queue, the Pay settlement ticket, the Hire card with its ramp chip, and the Capacity bar.
- **Manual:** the labour tool group and its schema forms - brief.
- **AI cockpit:** the job view lists each assignment call, the withholding decision and any rejected schedule - brief.

## Core loop

1. **Notice** the crew card: Rosa at a high fatigue band, 46 h logged, next-day availability marked at risk; the capacity bar shows scheduled hours against the reserve.
2. **Choose** another long day, a skipped critical review, or a new hire placed on a skilled operation.
3. **Confirm** after a preview that shows tomorrow's projected fatigue, the expected withheld pay and the ramp effect.
4. **See** the journal line "2 h withheld from Rosa - critical task not reviewed", the fatigue delta, and availability turning to "rest required".
5. **Recover** with a rest day, a completed review that releases pay, or a mentor pairing for the new hire - and watch next-day availability return.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Review a critical task | Critical review queue | Task, reviewer, note | Pay releases; the withhold line clears |
| Assign an overtime shift | Crew desk > Shift planner | Worker, hours, task | Hours post against capacity; fatigue rises |
| Skip review | Critical review queue | Task | Pay stays withheld with the reason shown |
| Hire a hand | Crew desk > Hire | Candidate, role | Ramp chip shows days remaining |
| Set a rest day | Crew desk > Schedule | Worker, day | Night recovery applies; availability returns |
| Inspect capacity | Capacity bar | - | Scheduled, reserve and free hours |
| Assign overtime hours | Shift planner | Worker picker (name, band, availability), hours (0 to the remaining capacity, 0.5 h step, default the remaining safe hours) | Hours post against capacity; the field clamps at the reserve edge with the reason shown |
| Choose a reviewer | Critical review queue | Reviewer picker (grouped by available, tired, off shift, with the reason under each) | The default skips unavailable reviewers |

## Screens and panels

- **Crew roster card** per worker: name, role, fatigue band (Fresh / Tiring / Fatigued / Rest required) with the points behind it, hours this week, next-day availability, and a ramp chip on new hires ("Ramp: day 2 of N").
- **Shift planner:** a week strip with each day's hours; dragging a shift past the availability line turns the day amber and shows tomorrow's projected band.
- **Critical review queue:** one row per unreviewed critical task, with the pay amount held and a Review verb.
- **Pay settlement ticket:** gross, withheld (with a reason per line), net; the withheld row links to the task that holds it.
- **Capacity bar:** scheduled hours, the overhead reserve, and free hours; overtime requests stop at the reserve edge.
- **Hire card:** candidate, skill, ramp length, and first-week expected output labelled as an estimate.
- **Empty state:** "No worker is over their limit today. The capacity bar still shows the reserve you cannot schedule."

## Feedback and consequences

- **Before commitment:** tomorrow's projected fatigue band, the exact hours that would push a worker to unavailable, expected pay release or withholding for the task, and the ramp-adjusted duration of a skilled job.
- **After commitment:** fatigue delta in points and band, withheld amount in dollars with the holding task, and the availability change with the day it applies.
- **Warnings:** at the band edge, "One more long day leaves Rosa unavailable tomorrow"; when skipping review, "This task is critical - $X stays withheld until it is reviewed".
- **Never hide:** a withheld line, a worker who silently stayed available past the threshold, or a new hire producing full output during the ramp - the last is a finding.
- **Deal visible before commitment:** the shift planner shows hours requested, hours allowed, tomorrow's fatigue band, the overtime wage and cash after in one block before Confirm; the review queue shows the amount released. Projected values are labelled "estimate" and a value the engine does not publish says "Not available".
- **In-dialog receipt:** the shift ends in a receipt with the hours posted, the fatigue delta and the availability change; the review ends in a receipt with the amount released and the ticket line cleared.

## Progression and unlocks

- **New player:** one worker, one task, a visible fatigue bar and a single rest-day verb.
- **Mid game:** a second worker, the critical review queue and the withheld-pay ticket.
- **Later:** night-shift planning, multi-crew rotation and the full capacity reserve; the probe card grows into a small labour ledger of held and not-held attempts.

## Failure and recovery

- "Rosa is at 92 fatigue and a full shift would leave her unavailable tomorrow. Schedule a shorter shift, a rest day, or a different worker." -> the shift is shortened to the maximum safe hours.
- "This task is critical and unreviewed. Pay is held until it is reviewed." -> Review now, or leave it held knowingly.
- "Sam is on day 1 of the onboarding ramp. Skilled work takes longer until the ramp finishes." -> pair with a mentor or assign a simpler task.
- "The crew is already at capacity for tomorrow. The reserve is kept for emergencies." -> the next free slot is shown.
- Every refusal keeps the form values and leaves hours, fatigue and pay unchanged.

## Workers and automation

The crew is the feature: each worker's fatigue, hours and pay sit on one card, and night recovery is a visible nightly event rather than hidden math. Standing duties and automation draw the same hours, so the capacity bar includes them; when a duty would exceed capacity it is skipped and the reason is listed.

## Accessibility and comfort

- Fatigue is a text band plus a numeric value plus a bar - never color alone.
- Hours read as "46 h", pay as "$X withheld", fatigue as points; all numbers are tabular and unit-bearing.
- The shift planner is keyboard-reachable: arrows move between days, Enter edits hours, Escape cancels.
- Reduced motion: the fatigue bar updates without a pulse and a refusal never shakes.
- The ramp chip reads "day 2 of N" instead of animating a worker slowing down.
- "Ramp" is explained once in plain language: "a new hire needs time to reach full speed".
- The shift planner and the pay ticket fit 360 px without horizontal overflow - the week strip scrolls as days, not as a table - and every row action is a 44 px target.
- Focus moves to the hours field when the planner opens, Escape cancels with a discard guard and returns focus to the crew card, and the withheld amount's accessible name includes its reason, not just a red number.

## Player mental model and learnability

- **Prerequisites:** a worker has finite hours; pay is for work that was done and reviewed; rest restores people.
- **Likely misconception:** that overtime is free output and a new hire is a full worker on day one. The card corrects both by showing tomorrow's fatigue and the ramp in days.
- **First success:** seeing a fatigued worker correctly refused, then recovering them with a rest day and watching availability return.
- **Teaching order:** capacity bar -> fatigue band -> night recovery -> critical review and withholding -> onboarding ramp -> reduced skilled effect.
- **Safe practice:** Practice mode with a starter crew; every shift is previewed and can be undone before the day commits.

## Usability risks

- **Fatigue is read as morale** - prevention: the band is labelled "fatigue" and shows the points behind it, not a mood face; recovery: the tooltip separates fatigue, morale and health.
- **Withheld pay is read as a bug** - prevention: the pay ticket names the task, the amount and the Review action; recovery: the queue links back to the exact task.
- **The ramp looks like lag** - prevention: the ramp chip says "day 2 of N" and the task preview shows the adjusted duration; recovery: the hire card explains the ramp.
- **The overtime preview hides tomorrow's cost** - prevention: the planner always shows tomorrow's projected band before confirm; recovery: undo the shift from the journal.
- **A worker is disabled in the picker with no visible reason** - prevention: each unavailable worker stays listed under a group whose heading states the reason, and the default skips them; recovery: the group links to the rest-day action.
- **A withheld amount of zero is read as "paid in full"** - prevention: a not-yet-settled ticket row reads "pending settlement", never $0; recovery: the ticket updates when the Night closes.

## Emotional experience and pacing

- **Before:** ambition with a little greed - the feeling that more hours means more done.
- **During:** tension as the fatigue bar approaches the line and the withheld amount grows.
- **After:** respect when the farm holds the line; relief when a rest day restores a worker; a cold, honest note when someone was pushed too far.
- **Peak and ending:** the peak is the first refusal that names tomorrow's cost; the ending is a crew that performs because it was rested and reviewed, not because it was pushed. Remove the feeling of being punished by hidden math.

## Juice and feedback moments

- **Fatigue band crosses the line** (level 2): the chip moves to "Rest required" and tomorrow's day turns amber on the strip; reduced motion: static chip and amber day; sound: one low, soft note, opt-in.
- **Pay releases after review** (level 2): the withheld row collapses into net and the ticket settles once; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Unlimited overtime accepted** (level 3, a finding): the row is held with a text banner "This should have been refused" until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

## Open questions

- Should fatigue be shown per worker or only as a crew total for younger students?
- How long should a withheld-pay line live before it is automatically released or written off?
- Is the ramp best taught as a number of days or as a visible pairing with a mentor?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Overtime cannot schedule a worker beyond availability, and the preview shows tomorrow's cost before confirm.
- [ ] Withheld pay shows the amount, the holding task and a Review action; releasing it updates the ticket.
- [ ] A new hire's ramp shows days remaining and the adjusted task duration for the full ramp.
- [ ] A fatigued or unramped worker's skilled operation shows reduced effect, never full effect.
- [ ] The capacity bar separates scheduled hours, the reserve and free hours.
- [ ] A silent full-effect success after a limit is flagged as a finding, not a reward.
- [ ] Workers and tasks are pickers with human labels; no worker id, tool name or JSON appears on the crew card, planner or pay ticket.
- [ ] The overtime hours field is bounded by remaining capacity, unit-labelled in hours, and defaults to the safe maximum; the projected fatigue is marked as an estimate.
- [ ] The shift preview shows hours, tomorrow's band, wage and cash after before Confirm, and both the shift and the review end in a receipt.
- [ ] The planner and pay ticket render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the crew card.
- [ ] A test names the behaviour: scheduling past the reserve is refused with the reserve named, and the form keeps its values.

## Core dependencies (out of scope)

- Fatigue accumulation and night recovery are engine-owned; the UI displays the points and bands the engine publishes.
- Pay withholding for unreviewed critical work is settlement behavior; the UI shows its verdict.
- The onboarding ramp's effect on task performance is engine math; the UI shows days and adjusted duration.
- Crew capacity and the overhead reserve are scheduler authority; the UI never recomputes them.
- If the engine does not publish a projected value, the card shows "Not available" instead of estimating.
