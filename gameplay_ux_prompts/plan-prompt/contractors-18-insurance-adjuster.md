# Insurance adjuster - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-18-insurance-adjuster.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Hail flattens your corn on a Tuesday. You have three days to report it, a week before an adjuster can look, and sixty days to appeal if the claim comes back denied. Insurance is the safety net under the whole season - if you file on time and bring evidence.

## Goals

- Let the player enroll or renew policies before the deadlines and file a claim quickly after a covered loss.
- Make the clocks real and visible: 72-hour notice, 7-day adjuster hold, 60-day appeal window.
- Support prevented planting for a qualifying event, with a picker that only accepts eligible events.
- Show four distinct appeal outcomes and let evidence change the result.
- Settle indemnity into cash and NAV once, and never pay a claim that isn't covered.

## Where it appears

- **Guided Farm:** Records -> Insurance office; policy cards (crop and non-crop); coverage calendar; disaster banner "Report loss - 2 days left"; claim tracker; prevented-planting picker; appeal evidence composer; settlement card.
- **Manual:** insurance tool set (enroll, renew, report loss, claim prevented planting, appeal, non-crop enroll/renew/claim); claim status detail; ledger premium and indemnity lines.
- **AI cockpit:** the trace shows the agent checking the policy, reporting within the window, waiting out the hold, and appealing with evidence. A decision line records the status code and the deadline math.

## Core loop

1. **Notice** - a weather event damages a field or a disaster card appears.
2. **Check** - open the insurance office: is this policy active, what is covered, how many hours are left to report?
3. **Report** - file the loss with field, crop, date, event type and an estimate. The 72-hour clock is shown before and after.
4. **Wait** - the adjuster hold runs for 7 days; the claim tracker shows the hold and the decision day.
5. **Decide** - the claim is paid or denied. If denied, open the appeal, add evidence before the 60-day window closes, and read the outcome.
6. **Settle** - the indemnity posts to cash and NAV; the premium line is visible for the year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Enroll policy | Insurance office | Crop, coverage level | Starts coverage; posts premium |
| Renew policy | Policy card | Coverage | Extends coverage before the deadline |
| Report crop loss | Disaster banner / office | Field, crop, event, date, estimate | Starts a claim within 72 hours |
| Claim prevented planting | Office | Field, event | Declares prevented planting if eligible |
| Track claim | Claim card | - | Status, hold, decision day, appeal window |
| Appeal denial | Appeal card | Evidence items | Queues an appeal; outcome later |
| Read appeal outcome | Appeal card | - | Not denied / late / insufficient evidence / accepted |
| Enroll non-crop policy | Office | Livestock/building, coverage | Adds a non-crop policy |
| View coverage calendar | Office | - | All deadlines for the year |

- **Loss report form:** field, crop and event are pickers (the event list only shows covered event types for the chosen policy); the loss date is a date control defaulted to today; the estimated loss is a bounded whole-dollar number with a "$" unit and a hint that it is an estimate the adjuster will revise.
- **Pickers over ids:** claims, policies and fields are chosen by name and status ("Corn 2026 - filed, in adjuster hold"), with a claim id only in the tracker's hover title.
- **Clocks as words:** every deadline reads as a date plus remaining time ("June 15 - 51 hours left"), and hours/days are always the same units across the banner, tracker and appeal.

## Screens and panels

- **Insurance office:** policy cards for each insured crop and non-crop line, with coverage level, premium, active/lapsed status and a "Renew" or "Enroll" button.
- **Coverage calendar:** sales closing day 15, acreage report day 137, premium due day 200, and the December 10 cutoff, laid on the season timeline with today's marker.
- **Disaster banner:** appears after a covered event with a countdown ring ("Report within 72 hours - 51 hours left") and a single "Report loss" button.
- **Claim tracker:** steps - Notice filed -> Adjuster hold (7 days) -> Decision -> Appeal window (60 days) -> Settled. Each step has a date and a status chip.
- **Prevented-planting picker:** only eligible event types are selectable, with a note explaining why others are greyed out.
- **Appeal composer:** a checklist of evidence (photos, field records, weather data, receipts) with strength hints, and the deadline.
- **Settlement card:** indemnity, premium, net, and a NAV note.

## Feedback and consequences

- **Before reporting:** hours remaining, coverage and deductible, and what evidence will help.
- **Status codes in plain language:** "Filed in time" for a valid claim, "Late notice" for CLAIM_LATE (with what can still be done), "Claim blocked" for INSURANCE_CLAIM_BLOCKED with the reason.
- **After the hold:** the decision, the indemnity or denial reason, and the appeal window.
- **Appeal:** the four outcomes are distinct and explained - the claim was never denied, the appeal was late, evidence was insufficient, or the appeal was accepted and the claim paid.
- **Settlement:** indemnity posts once; the premium line remains.
- Late notice is not backdated; the clock is honest.
- **Filing receipt:** reporting a loss ends in an in-dialog receipt - claim number (in words), coverage and deductible applied, hours remaining on the notice clock, the adjuster decision day, and the appeal deadline - with "View claim" and "Done".
- **Deal before commitment:** before the report is filed, the form shows the policy, coverage level, deductible, hours left to report and what evidence helps, so the player sees the whole claim picture before committing.

## Progression and unlocks

- Unlocks when the first crop is planted or the first insurable asset exists.
- First task: enroll before the sales closing day and file a loss in time.
- Later layers: prevented planting, appeals with evidence, non-crop policies, and choosing coverage level against premium.
- Complexity grows with the number of policies and events, not with hidden deadlines.

## Failure and recovery

- **Late notice:** "You reported 30 hours late. The claim is marked late notice." with any remaining path.
- **Blocked claim:** the reason (no policy, lapsed, not covered) and the fix.
- **Insufficient evidence:** the appeal can be retried with better evidence inside the window.
- **Policy lapsed:** a renewal prompt with the deadline.
- **Duplicate filing:** deduped with "Already filed - see claim X".
- **No cash for premium:** shows the shortfall and the consequence of lapsing.
- The claim card never disappears while unresolved; every state has a next action.

## Workers and automation

- No crew or machine is bound; the claims desk says the adjuster relationship is administrative.
- The adjuster is a code-driven counterparty with no named portrait; the office voice is consistent and neutral.
- The plan queue can chain "report loss -> gather evidence -> appeal" with the deadlines attached.
- In AI mode the agent may report, wait or appeal; the cockpit shows the deadline and evidence behind the choice.

## Accessibility and comfort

- Countdowns are text plus a ring, with an urgent announcement at 24 and 6 hours; never colour only.
- The claim tracker is a numbered list for screen readers, not just icons.
- Money in dollars; dates written out ("June 12"), with days remaining.
- Event types are described in plain words, not internal IDs.
- Reduced motion removes pulsing banners; an urgent text badge remains.
- Forms keep field/crop/event/date first and collapse optional notes.
- The report form is a labelled dialog: focus lands on the field picker, Escape closes with a discard guard while the claim draft is unsaved, and focus returns to the disaster banner.
- At 360 px the tracker steps, coverage calendar and appeal checklist stack in one column with no horizontal overflow; "Report loss" and the evidence attach controls are 44 px targets.
- Axe reports no serious or critical violations with the report form and appeal composer open; the countdown's accessible name includes the hours left, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student has an insured crop or asset and knows a weather event can damage a field.
- **Likely misconception:** "insurance pays for any loss." The office shows coverage and deductible, and a blocked claim names the reason (no policy, lapsed, not covered).
- **First success:** report a covered loss inside 72 hours and watch the claim tracker move from notice to adjuster hold.
- **Teaching order:** enroll before the deadline, report quickly, wait out the hold, read the decision, then appeal with evidence.
- **Safe practice:** the coverage calendar and policy cards are readable before any claim, so a student can learn the deadlines in advance.

## Usability risks

- **Missing the 72-hour notice window** - prevention: the disaster banner shows a countdown ring with hours left; recovery: a late claim is labelled honestly with any remaining path, never backdated.
- **Assuming a hold is a denial** - prevention: the tracker shows Adjuster hold (7 days) as its own step with the decision day; recovery: the decision card explains the outcome and the appeal window.
- **Appealing without evidence** - prevention: the appeal composer lists evidence items with strength hints; recovery: the insufficient-evidence outcome is distinct and the appeal can be retried inside 60 days.
- **Choosing an ineligible event for prevented planting** - prevention: the picker greys out ineligible events with a reason; recovery: the note explains why and what qualifies.
- **The estimated loss read as the payout** - prevention: the report form labels the figure "your estimate - the adjuster revises it" and the decision card shows the settled indemnity separately; recovery: the settlement card puts estimate beside actual.
- **A trailing 72-hour clock with no visible reason** - prevention: the banner always states the remaining hours and the time the window closes; recovery: a late claim is labelled honestly with what can still be done.

## Emotional experience and pacing

- **Before:** shock - hail on a Tuesday and a field flattened.
- **During:** urgency on the notice clock, then an uneasy wait through the adjuster hold.
- **After:** relief if paid; determination if denied and an appeal is possible.
- **Peak and ending:** the adjuster decision is the peak; the settlement card posting indemnity to cash and NAV is the ending. Remove the feeling that a claim can be gamed.

## Juice and feedback moments

- **Disaster banner countdown** (level 1): the ring and hours-left text update; reduced motion: static hours text; sound: none.
- **Claim filed** (level 2): the tracker advances to the adjuster hold with the decision day; reduced motion: static step; sound: paper stamp, opt-in.
- **Decision** (level 3): the claim card resolves to paid or denied with the reason; reduced motion: final state; sound: soft chime for paid, none for denied.
- **Settlement** (level 2): the indemnity line posts to cash and NAV once; reduced motion: final values; sound: none.

## Open questions

- Is the 72-hour clock scary enough to teach urgency without punishing a first mistake unfairly?
- Do students understand the difference between a denied claim and a late notice?
- Should the four appeal outcomes be shown as a list before the appeal, or after?

## Acceptance criteria

- [ ] A student can enroll before the deadline and file a loss within 72 hours without reading a tool name.
- [ ] The notice, hold and appeal clocks are visible at every step.
- [ ] A late notice is labelled honestly, with any remaining options.
- [ ] Prevented planting accepts only eligible events and explains the rest.
- [ ] The four appeal outcomes are distinguishable, and evidence can change the result.
- [ ] Indemnity posts once to cash and NAV, with the premium line visible.
- [ ] A blocked claim names the reason and the fix.
- [ ] The claim remains inspectable after settlement.
- [ ] No raw tool name, status code or JSON appears on the office; a late claim and a blocked claim are shown as plain sentences.
- [ ] The loss report form uses pickers for field, crop and event, and the event list offers only covered types with the rest explained.
- [ ] The estimated loss is labelled as an estimate with a dollar unit, and the settled indemnity is shown separately.
- [ ] Filing ends in an in-dialog receipt showing hours left, decision day and appeal deadline before the dialog closes.
- [ ] A 360 px render of the tracker has no horizontal overflow, and axe reports no serious or critical violations with the report form open.

## Core dependencies (out of scope)

- Loss estimation, coverage math, weather triggers and adjuster timing are engine-owned. The UX presents their results.
- A named adjuster character and portrait would be provider/catalog content; the current model is a code-driven claims desk.
- Full insurance product design (new policy types, subsidies) is core/catalog work, not a frontend change.
