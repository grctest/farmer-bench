# Crop insurance policy - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-03-crop-insurance-policy.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are protecting the crop you have bet the season on. Insurance should feel like a grown-up decision: read the policy, know the deadlines, file cleanly, and be treated fairly when weather wins. It should never feel like a mystery box of paperwork.

## Goals

- Make one policy per crop understandable: coverage, premium, deadlines, what is covered, what is not.
- Teach the three deadlines (sales/acreage/report) from the live policy, with reminders before each.
- Make the prevented-planting path real (55% factor) as a separate claim path.
- Show the indemnity calculation when a claim is filed, with the numbers.
- Support the whole policy life: buy, report, claim, adjust, appeal, settle, renew.
- Keep premium billing and cash consequences clear.
- Make deadlines and claim status impossible to miss.

## Where it appears

- **Guided Farm:** Finance card "Crop insurance"; Plan-queue chore "Insure corn"; field quick action "File a claim"; Inbox deadline reminders and claim updates; journal; suggestion "Acreage report due in 5 days".
- **Manual:** Insurance tools (create policy, report acreage, file claim, appeal, inspect policy), policy detail, ledger.
- **AI cockpit:** Trace shows the policy choice, deadline actions, claim and settlement.

## Core loop

1. **Notice** planting/coverage season and deadlines.
2. **Choose** coverage level and crop.
3. **Confirm** the policy and premium.
4. **Report** acreage by the deadline.
5. **File** a claim if loss occurs; see the adjuster.
6. **Settle** or appeal.
7. **Review** premiums and indemnity, then renew.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy policy | Insurance → New policy | Crop, coverage level | Policy active; premium scheduled |
| Report acreage | Policy card → Report | Acres, planting date | Report recorded before deadline |
| File claim | Policy card → Claim | Cause, affected acres, evidence | Claim opened |
| Request prevented planting | Claim type | Acres not planted | Prevented-planting path at 55% of coverage |
| Track adjuster | Claim card | - | Status: filed / inspected / approved / denied |
| Appeal | Claim card → Appeal | Reason | Review request |
| Pay premium | Policy card → Pay | Amount | Premium posted |
| Renew | Policy card → Renew | - | Next-season policy |

- Crop comes from the planted crops, coverage level is a select that shows its premium per level, and acreage is bounded by the insured crop's acres; the three dates are read from the live policy, never typed.

## Screens and panels

- **Policy card:** crop, coverage level, acres, premium, due dates, status (active / lapsed / claim open), and a deadline countdown.
- **Deadline rail:** each of the three deadlines as its own row with date, days left and a one-click action.
- **Policy detail:** coverage summary, premium schedule, exclusions in plain language, prevented-planting note, and the claim history.
- **Claim wizard:** step-by-step cause, acres, photos/evidence placeholder, and a review page with an estimated indemnity.
- **Adjuster report:** inspection findings, approved/denied reason, and the indemnity math.
- **Appeal panel:** grounds, timeline and status.
- **Ledger:** premium payments and indemnity receipts.

## Feedback and consequences

- **Before:** coverage vs premium, what is covered, and the deadline calendar.
- **After:** "Acreage reported - 120 acres of corn on day 74 of 74."
- **Deadline:** amber at 7 days, red at 1 day: "Acreage report due tomorrow - file now or coverage lapses."
- **Claim:** "Claim filed for 40 acres - adjuster inspection on day X."
- **Indemnity:** a line-by-line calculation: expected production × price × coverage − actual production × price = indemnity.
- **Denial:** reason plus an appeal path.
- **Fraud notice:** a plain-language notice when a claim is flagged; the player can respond.
- **One source of truth:** the policy card shows the dates published by the live policy record; the UI must not mix in old promotional dates.
- **Receipt, in the dialog:** reporting acreage or paying premium leaves a stamped receipt on the deadline row (acres, day X of Y, premium posted), and the claim wizard ends on its own adjuster-status receipt instead of closing silently.
- **Deal visible before commitment:** before buying, the policy dialog shows coverage, price and premium together with the three deadlines and the exclusions in plain words; before filing, the claim wizard shows the estimated indemnity labelled as an estimate.

## Progression and unlocks

- Appears when the player plants an insurable crop.
- Tutorial chain: buy a policy → report acreage → read the premium line.
- Later objectives: file a claim and see it settled, appeal a denial, get through a loss season, and renew.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Missed deadline | "Coverage lapsed for this crop." | Renew or accept the risk |
| No eligible crop | "No insurable crop on this farm." | Plant first |
| Claim without loss evidence | "Add the loss evidence to continue." | Evidence form |
| Denied claim | "Denied: cause outside the policy." | Appeal |
| Insufficient cash for premium | "Premium unpaid - policy at risk." | Pay or sell something |
| Duplicate claim | "A claim is already open for this policy." | Continue it |
| Caller-supplied rate | "Premium is set by the policy, not by you." | Read-only display |

## Workers and automation

- The insurance agent contact explains deadlines and coverage.
- Batch: buy policy, report acreage, pay premium.
- Reminders can be enabled as inbox notices; filing always requires the player.

## Accessibility and comfort

- Keyboard: wizard steps, deadline actions, appeal.
- Dates and amounts with units.
- Claim status icon + text.
- Forms have field hints and error links.
- Reduced motion.
- Screen-reader step announcements in the wizard.
- At 360 px the deadline rail, claim wizard steps and indemnity lines stack in one column with 44 px step controls and no horizontal overflow.
- Axe serious/critical clean in the claim wizard and policy detail; each deadline row's accessible name includes its date and action, matching the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop can fail and that a policy is a contract with dates and exclusions.
- **Likely misconception:** insurance pays for any loss automatically. A claim needs a covered cause, evidence and an adjuster, and the indemnity formula uses expected production, price and coverage.
- **First success:** buy a policy, report acreage before the deadline, and read the premium line in the ledger.
- **Teaching order:** coverage and premium, the three deadlines, reporting acreage, filing a claim, the indemnity math, appeal and renewal.
- **Safe practice:** a practice policy on a small acreage lets the first report and claim run without risking the season.

## Usability risks

- **Missing a deadline** - prevention: the deadline rail counts down each of the three dates and warns amber at 7 days and red at 1 day; recovery: "Coverage lapsed" explains the renewal or the risk accepted.
- **Assuming prevented planting pays like a normal loss** - prevention: the claim type shows the 55% factor as a separate path with its own explanation; recovery: the adjuster report shows the calculation.
- **Reading an old promotional date** - prevention: the card shows only the live policy dates; recovery: the detail links each date to the policy record.
- **Treating a denial as final** - prevention: every denial carries a reason and an appeal button; recovery: the appeal panel keeps the grounds and timeline.
- **A greyed "File claim" with no reason** - prevention: the button names the missing prerequisite (no loss evidence, no acreage report, policy lapsed); recovery: each reason links to the evidence form or the report action.
- **A missing indemnity value read as $0** - prevention: before settlement the line says "estimate" and an unknown component prints "not published"; recovery: the adjuster report shows each formula term when it settles.

## Emotional experience and pacing

- **Before:** caution and a bit of paperwork dread.
- **During:** attentiveness around deadlines; worry when a loss appears.
- **After:** fairness when a claim settles; resolve when it is denied.
- **Peak and ending:** the adjuster's indemnity number is the peak; the renewal decision is the ending.

## Juice and feedback moments

- **Acreage reported** (level 2): the deadline row stamps "reported" and the countdown stops; reduced motion: instant stamp; sound: paper stamp, opt-in.
- **Claim filed** (level 1): the claim wizard closes into a status timeline; reduced motion: same; sound: none.
- **Indemnity settled** (level 3): the calculation lines reveal one by one and the net lands; reduced motion: full calculation at once; sound: none.
- **Deadline warning** (level 1): the amber-then-red row holds text, not just colour; reduced motion: same; sound: none.

## Open questions

- Are three deadlines one too many for a first policy, and which should the tutorial show?
- Does the 55% prevented-planting factor need a worked example before it is understood?
- What makes an appeal feel fair rather than a gamble?

## Acceptance criteria

- [ ] A student can buy, report, claim and read the settlement without JSON.
- [ ] The three deadlines are shown from the live policy and can be acted on.
- [ ] Coverage, premium and exclusions are clear before buying.
- [ ] Prevented planting is a separate, explained path.
- [ ] The indemnity math is visible at settlement.
- [ ] Denials are explained and appealable.
- [ ] Premium billing and indemnity receipts post once.
- [ ] The AI cockpit can replay the policy year.
- [ ] No raw tool name, JSON or policy id appears on the policy card, deadline rail or claim wizard; the policy is named by crop and coverage level.
- [ ] Every number is bounded and unit-labelled (acres, $, %, days), and the premium is read-only from the policy.
- [ ] The three live deadlines show dates and one-click actions, and buying shows coverage against premium before commitment.
- [ ] The claim wizard ends in a receipt with the indemnity math labelled estimate → settled.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is serious/critical clean.
- [ ] A test names the prevented-planting 55% path and the lapsed-deadline recovery.

## Core dependencies (out of scope)

- Coverage, premium, indemnity and prevented-planting math live in the engine.
- Legacy and live deadline dates have differed (15/137/200 versus 74/196/227); the UI must display the live policy dates only.
- Adjuster standing and fraud-fine handling are engine-side fairness rules; the UI can only report the outcome.
