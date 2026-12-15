# Organic certification - gameplay UX prompt

> Adapted from `prompts/plan-prompt/certification-01-organic.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I am building a certified organic farm, one honest year at a time." The player feels the patience and pride of a multi-year transition: this season's work counts toward a certificate that will not arrive this year, and the UI respects that instead of pretending otherwise.

## Goals

- Make the organic pathway understandable at a glance: three-year transition, 18% premium, 3,000¢/acre application cost, one required record, 25% audit chance.
- Be honest that a fresh 365-day run cannot complete organic certification; show the years remaining as a visible timeline rather than a hidden wall.
- Let the player apply for the transition, keep the required records with real evidence, prepare for an audit, and see exactly which buyers would pay the premium once certified.
- Teach why organic is a stewardship and market-access decision, not a quick margin.
- Keep every rejection specific and non-destructive, and never show a premium on a sale that is not actually eligible.

## Where it appears

- **Guided Farm:** a "Your farm's certification journey" card in the plan queue from early game, with the organic timeline and the next concrete step; a record reminder; an audit countdown.
- **Manual:** Records directory → Certifications hub with the organic row; More Tools index entries for certification status, application and record logging; the sale screen's certification column.
- **AI cockpit:** the model's application, record and sale calls, plus a timeline of certification status across the run.

## Core loop

1. The player opens the Certification Hub and reads the organic card: 3-year transition, 18% premium, fee per acre, records and audit.
2. They apply for the transition when eligible, paying the published fee and seeing the dated status recorded once.
3. Each season they log the required record with evidence (field, kind, day, year).
4. They watch the audit countdown and keep records complete; an incomplete record blocks the premium and names the next action.
5. At a sale they see which buyers pay the organic premium and which do not, and they plan the next season's crops around it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View certification status | Records → Certifications | None | Status, transition progress, premium, fees, records, audit |
| Apply for organic transition | Organic card → "Apply" | Acres, crops, confirmation | Fee charged once; dated transition status recorded |
| Log a certification record | Organic card → "Add record", or reminder | Field or herd, record kind, day, evidence | Record added; completeness meter updates |
| View audit status | Organic card → Audit tab | None | Audit window, chance, last result, next deadline |
| Preview eligible buyers | Sale screen → Certification column | Buyer | Premium shown only where the outlet is eligible |
| Open the 3-year timeline | Organic card | None | Year-by-year progress with the current year highlighted |

- Apply is a wizard, not a form: acres come from the farm record (read-only, with the per-acre fee computed live), the record form is a picker of field or herd plus a record kind and a day, and Log record refuses blank evidence with the reason at the field - every number carries its unit (¢, acres, %, days) and the audit chance reads "25% per audit window", not a bare 25.

## Screens and panels

- **Certification Hub table:** name, status chip (Not applied / Transition / Certified / Suspended), transition progress as "Year 1 of 3", premium percentage, fee per acre, records complete count, audit chance and next deadline.
- **Organic detail page:** tabs for Requirements, Records, Audit, Buyers and Timeline. The Requirements tab states in plain language what is needed and what is impossible this season.
- **Application wizard:** eligibility check (acres, crops, history, prior enrolment), fee preview with total, confirmation with the dated status that will be recorded, and a receipt.
- **Records drawer:** a list of records by kind and day, each with evidence, completeness status and a "missing evidence" warning.
- **Buyer eligibility list:** each outlet with a badge: pays organic premium / does not, plus a one-line reason (not certified, crop not covered, records incomplete).
- **Timeline:** three year blocks; the current year shows the records and audit status; future years are labelled "Projected".

## Feedback and consequences

- **Before commitment:** the fee, the acres used, the transition years remaining and the explicit sentence "This will not be certified in the current 365-day season." No premium is ever previewed as if it were available now.
- **After commitment:** ledger line for the fee, a dated status entry, a timeline update and a journal entry.
- A missing record blocks the premium at the sale and shows the exact record kind and field needed.
- An audit event shows its result, any suspension and the path back to good standing; a suspension banner is persistent, not a toast.
- Duplicate applications or payments are refused with a link to the existing record.
- **In-dialog receipt:** the application ends with a receipt - the fee settled once, the dated status recorded and the year-one timeline entry - and logging a record ends with a receipt naming the record kind, the evidence and the completeness meter's new value.
- **Deal visible before commitment:** the application preview reads "3,000¢/acre x 120 ac = 360,000¢ - Year 1 of 3 - not certified this season", and the sale preview reads "buyer pays organic +18% - records complete" or "no premium - missing: field record", so the fee and the eligibility are on screen before the button.

## Progression and unlocks

- Visible from the first visit to Records, but the Guided Farm only nudges it once the farm has a crop history. The first season is about understanding the timeline; later seasons show year two and year three progress.
- The pathway grows into a portfolio: organic and transitional organic are shown together so the player understands the relationship rather than treating them as unrelated badges.

## Failure and recovery

- **Not eligible:** show which requirement is missing (acres, crop, history, prior enrolment) and the next action.
- **Missed record:** a reminder before the deadline, then a blocked-sale explanation with the record form pre-filled.
- **Audit failure or suspension:** explain the reason, what remains valid, what must be fixed and when the next audit can occur.
- **Ineligible outlet:** the buyer row explains why and suggests eligible buyers.
- **Duplicate application:** link to the existing status; no second charge.
- All failures leave the farm state and existing records intact.

## Workers and automation

- Record keeping is a human duty, but records can be staged in the plan queue as a batch. The crew panel does not automate certification decisions; it may show a "paperwork" duty when scheduled.
- In the AI cockpit, each record call shows its evidence, and the model's sale decisions show whether it claimed the premium only where eligible.

## Accessibility and comfort

- The timeline is readable as a text list ("Year 1 of 3, in progress") with the visual blocks as decoration.
- Status uses text plus icon plus colour; premium and fee numbers are tabular with units.
- Forms group fields with clear labels, and errors are tied to fields.
- Audit events and deadlines are announced in the event rail and can be reviewed later.
- Reduced motion disables timeline animations.
- Escape closes the application wizard and record drawer with a discard guard, and focus returns to the organic card.
- At 360 px the hub table becomes labelled rows and the timeline stacks into a text list with no horizontal overflow; the Apply, Add record and audit controls keep 44 px targets, and axe is clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** the student knows a certification is a standard with records and an audit, and that a season is 365 days.
- **Likely misconception:** paying the fee certifies the farm. The three-year transition means a fresh run cannot finish organic, so the application summary must say so in plain words.
- **First success:** apply for the transition, log the first required record with evidence and see the timeline read "Year 1 of 3".
- **Teaching order:** the timeline and premium, the application and fee, records with evidence, the audit, then buyer eligibility at sale.
- **Safe practice:** the hub is readable from the first visit and the Guided Farm only nudges once the farm has a crop history.

## Usability risks

- **Expecting the premium this season** - prevention: every premium display is tied to status and the application says "This will not be certified in the current 365-day season"; recovery: the timeline shows years remaining.
- **Missing a record** - prevention: a reminder before the deadline and a completeness meter; recovery: the blocked sale shows the exact record kind and field with a pre-filled form.
- **Duplicate application or payment** - prevention: an existing status disables Apply; recovery: the refusal links to the existing record with no second charge.
- **Audit surprise** - prevention: the 25% chance and countdown are visible; recovery: a suspension banner explains what remains valid and how to recover.
- **A missing record read as complete** - prevention: the completeness meter counts only records with evidence and names the missing kind; recovery: the blocked sale opens the pre-filled record form.
- **The 18% premium dressed as settled** - prevention: the premium is shown only beside an eligible buyer and a complete record set, labelled "Projected" on the timeline; recovery: the sale screen shows the actual premium applied.
- **A duplicate application with no visible reason** - prevention: an existing status disables Apply with "already in transition since day 40"; recovery: the refusal links to the existing record with no second charge.

## Emotional experience and pacing

- **Before:** ambition with a hint of impatience.
- **During:** steady stewardship - records, evidence, audit prep - over years, not days.
- **After:** pride in a long build, or a fair explanation if the audit failed.
- **Peak and ending:** the year-one completion mark is the peak inside a run; the buyer eligibility list at sale is the ending. Remove false hope - never show a premium that is not available.

## Juice and feedback moments

- **Application confirmed** (level 1): the dated status entry appears and the timeline highlights year one; reduced motion: instant entry; sound: none.
- **Record logged** (level 1): the completeness meter fills one step with the evidence listed; reduced motion: instant meter; sound: none.
- **Year milestone** (level 3): the timeline block completes and the earned premium preview appears for eligible buyers; reduced motion: static milestone card; sound: opt-in chime.

## Open questions

- Is a three-year timeline motivating or demoralizing in a 365-day run?
- Do students keep records when nothing this season pays out?
- Should the premium be shown as a projected future figure or hidden entirely until certified?

## Acceptance criteria

- [ ] A student can tell that organic takes three years and cannot be completed in the current season.
- [ ] The application fee and its per-acre basis are shown before confirmation.
- [ ] Records with missing evidence cannot be logged and explain what is needed.
- [ ] The premium is shown only for eligible buyers and only with complete records.
- [ ] Audit and suspension states are visible, persistent and recoverable.
- [ ] Duplicate applications or payments never charge twice.
- [ ] The timeline persists across year boundaries and is inspectable.
- [ ] The application shows the per-acre fee, the total, the acres and "not certified this season" before confirmation, and the receipt records it once.
- [ ] A record cannot be logged without evidence, and the error sits at the field with the missing kind named.
- [ ] The premium appears only for an eligible buyer with complete records, and a projected figure is labelled "Projected".
- [ ] A duplicate application is disabled with its visible reason and links to the existing status.
- [ ] At 360 px the hub table, timeline and dialogs do not overflow horizontally, and axe is clean with the wizard open.

## Core dependencies (out of scope)

- Multi-year transition accounting, audit randomness and premium proration at settlement are core-owned; the UI can only display status and eligibility honestly.
- Whether certification status carries into a subsequent run or season is a runner/persistence decision; the UI should show carryover when it exists and say so when it does not.
