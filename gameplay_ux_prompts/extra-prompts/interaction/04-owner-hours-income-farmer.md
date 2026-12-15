# Off-farm hours without an unfair day - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md`. Focus: side income from wages and custom work must respect the owner's published hour limit, and fatigue stays a workload signal, not a personal-life story.

## Player fantasy

You are a farmer with a day job's worth of hours and a farm that also wants them. You take an off-farm shift or a neighbour's custom job for cash, and you want to feel the honest trade: every hour earned off the farm is an hour the chores do not get. What you never want is a surprise - being paid for hours you did not have, or being blocked without knowing why.

## Goals

- **One shared hour budget:** off-farm wages and custom work draw from the same published owner-hour allowance as farm chores.
- **Honest settlement:** accepted hours and rate settle once, at the quoted price, into the right ledger line.
- **Refuse, don't overdraw:** asking for more hours than remain is refused in plain language and posts no income.
- **Custom work needs proof:** a custom-work payment requires a completed, machine-bound job; the hour bound applies before settlement.
- **Caps are visible:** phase and season caps truncate income through the ledger and tell the caller exactly how much was capped.
- **Fatigue is a workload signal:** the owner status shows workload and hours so the player can plan, without modelling the owner's private life.

## Where it appears

- **Guided Farm:** the **Owner's day** card (hours used, hours left, workload band); the **Side income** panel in the Finance desk; the custom-job board; the journal entry for each settlement.
- **Manual:** `get_owner_status` and `record_ancillary_income` forms, plus a custom-job form that quotes before accepting.
- **AI cockpit:** each call with requested hours, remaining hours, the conflict result and the ledger delta.

## Core loop

1. **Notice** the Owner's day card: "3 of 12 owner hours used - workload steady" and the Side income panel's remaining phase cap.
2. **Choose** a shift or a custom job; the form pre-fills the hours it will cost.
3. **Confirm** after a preview that shows gross pay, the cap applied, net pay, and the chores that will be squeezed.
4. **See** the settlement receipt: hours booked, cash posted, cap noted if any, and the updated hours-left meter.
5. **Plan** the next day by deciding whether to take more off-farm hours or give them back to the farm.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read owner status | Owner's day card | - | Hours used and left, workload band, next rest hint |
| Take an off-farm shift | Side income > Wage | Hours, rate offer | Preview, then settlement into cash |
| Quote a custom job | Custom-job board | Job, units | Derived hours, rate, deadline, buyer standing |
| Accept a custom job | Custom-job board > Accept | Job id | Settlement with evidence check and hour bound |
| View caps | Side income header | Phase, season | Cap, used, remaining |
| Review history | Side income > History | Date range | Settled entries with hours and cash |
| Trim chores | Owner's day card > Chores | Chores (multi-select, each with its hours) | Hours returned to the owner budget |

## Screens and panels

- **Owner's day card:** a 12-hour dial split into chores, off-farm work and free hours, with a workload band label (rested, steady, tired, strained) and a plain sentence: "You have 4 owner hours left today."
- **Side income panel:** phase cap bar, season cap bar, and a list of offers with hours and pay range.
- **Custom-job detail:** the job, the derived owner hours, the rate, the deadline, the buyer's standing, and a checklist of evidence required before payment.
- **Settlement receipt:** hours, rate, gross, cap applied (if any), net, ledger line, and the chores-hours impact.
- **Empty state:** "No off-farm hours today. Your owner hours are all in the farm."

## Feedback and consequences

- **Before commitment:** hours required, remaining hours, gross and capped pay, and a warning when the job would leave chores uncovered.
- **After commitment:** a receipt and journal line "Custom harvest settled: 6 h, $240 net - 6 of 12 owner hours used."
- **Hour conflict:** "This needs 10 hours but only 4 remain. Nothing was paid. Try a shorter job or tomorrow."
- **Cap applied:** "Paid $180 of $300 - phase cap reached. The $120 remainder is not carried."
- **Never hide:** whether a payment came from wages or custom work, whether the cap clipped it, or whether the work evidence was checked.
- **Estimates vs settled:** quoted pay is an estimate until the receipt; the receipt is the settled number.
- **Deal before commitment:** the preview shows gross, cap, net, hours left before and after, and the chores that will be uncovered before Accept is enabled.
- **Receipt:** the settlement receipt stays: hours booked, gross, cap, net, ledger line and the chores-hours impact, until dismissed.

## Progression and unlocks

- **New player:** the wage shift only, with the hours dial and one cap bar.
- **Early:** the first hour conflict teaches the shared budget.
- **Mid:** custom jobs with evidence requirements and buyer standing.
- **Later:** season caps and the trade-off between off-farm income and a busy farm week; the student compares a season heavy on side income with one heavy on fieldwork.
- Injury and illness of hired workers stay in the crew panel; the owner card never shows them as personal events.

## Failure and recovery

- "No owner hours left today. 0 of 12 remain." -> tomorrow's dial preview and a chore list to trim.
- "Custom-work payment needs a completed harvest order. Nothing was paid." -> a link to the machine-bound job and its status.
- "This job was already accepted." -> the settled receipt, no double payment.
- "Licence required for this custom work." -> how to obtain it, and the job stays listed.
- Every refusal is journalled with the exact reason and the next valid action.

## Workers and automation

- Hired crew absorb chores while the owner is off farm; the crew panel shows reassignments and what was skipped.
- The owner's hours are shown as one budget also drawn by ancillary work, milking, and other owner-only tasks, so the player sees the competition rather than discovering it.
- Fatigue recovery at Night is summarized as a workload band change, not a life simulation.

## Accessibility and comfort

- The hours dial has a text equivalent: "Used 8, left 4, of 12".
- Workload bands carry a word and an icon, never color alone.
- Money and hours use tabular figures with units; capped amounts show both paid and unpaid parts.
- Keyboard: the offer list is a table with an accept action; the preview is announced before the confirm button.
- Reduced motion: the dial snaps to its new value; no spinning needle.
- Plain copy: "ancillary income" is not shown; the player reads "side income".
- 360 px: the hours dial keeps its text equivalent above it, offers become cards, and Preview and Accept are 44 px targets.
- Names match visible content: the accept button reads "Accept 6 h shift - $240", and a disabled state says "No owner hours left" instead of going blank.

## Player mental model and learnability

- **Prerequisites:** the student knows the owner is also a worker with finite hours.
- **Likely misconception:** off-farm work is "free money" done at night. The dial must show that side income consumes the same hours as chores.
- **First success:** taking a short shift, seeing the cash post, and watching the chores list adapt.
- **Teaching order:** owner hours -> wage shift -> hour conflict -> custom job -> evidence -> caps.
- **Safe practice:** Practice mode with a short shift; the custom job with a missed deadline shows the liability without ending the run.

## Usability risks

- **Side income is assumed to be unlimited** - prevention: the shared dial and the pre-filled hours in the form; recovery: the conflict message and tomorrow's preview.
- **A capped payment reads as a failed one** - prevention: the receipt says "paid $X, capped $Y" and never uses an error tone; recovery: the history entry keeps both parts.
- **Custom work pays without proof** - prevention: the evidence checklist is shown before accept; recovery: a link to the completed job.
- **Trust risk: the hours dial disagrees with the tool's reported hours** - prevention: the card and the form read the same engine status; recovery: a tooltip showing the last update time and the breakdown by activity.
- **Accept is disabled with an invisible reason** - prevention: the reason ("needs a completed harvest order") sits under the button with a link; recovery: the job stays listed.
- **A missing hours value reads as zero** - prevention: "unavailable" rather than 0 when the status is not published; recovery: the tooltip's last update time.

## Emotional experience and pacing

- **Before:** a mild temptation - side money is easy to imagine.
- **During:** the arithmetic of a day, made pleasant by a clear dial.
- **After:** either the satisfaction of extra cash or the honest cost of a tired owner.
- **Peak and ending:** the peak is a custom job settling on time with full pay; the ending is the evening check where the player chooses to stop. Remove the feeling of being punished by an invisible rule.

## Juice and feedback moments

- **Shift settled** (level 2): the cash line posts and the hours dial moves with the amount in words; reduced motion: dial snaps, cash fades in; sound: soft register click, opt-in.
- **Hour conflict** (level 1): the form's remaining-hours field pulses once with the shortfall; reduced motion: static amber field with the sentence; sound: none.
- **Cap reached** (level 2): the cap bar fills exactly and the receipt splits paid and capped; reduced motion: static split; sound: one low note, opt-in.

## Open questions

- Is a 12-hour owner day legible to students, or should hours be shown as a fraction of a workday?
- Should off-farm work be offered daily or only in certain phases and seasons?
- How should the game explain the difference between owner fatigue and hired-worker injury without confusing the two?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A wage or custom-work request beyond the remaining owner hours is refused with a plain reason and posts no income.
- [ ] Accepted hours and rate settle exactly once, and the receipt shows hours, gross, cap and net.
- [ ] A capped payment is reported as paid-with-cap, never as a rejection.
- [ ] A custom-work payment without completed, machine-bound evidence is refused and says what is missing.
- [ ] The preview shows hours left before and after, gross, cap and net before the shift is accepted.
- [ ] The settlement receipt splits paid and capped amounts and cites the ledger line.
- [ ] The hours dial's text equivalent and the tool's reported hours agree, or the difference is explained.
- [ ] The custom-job acceptance shows the evidence checklist before the accept control.
- [ ] A test would fail if a request beyond the remaining owner hours posted income.

## Core dependencies (out of scope)

- Owner-hour bands, the conflict check and cap arithmetic are engine-owned; the UI displays them and never recomputes them.
- Ledger posting for wage and custom-work income is the engine's authority; the receipt mirrors its values.
- Worker injury and illness remain the hired-labor system's concern and are not modelled on the owner card.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
