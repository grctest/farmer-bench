# Welfare certified - gameplay UX prompt

> Adapted from `prompts/plan-prompt/certification-03-welfare-certified.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I treat my animals well, and the people who buy them know it." The player feels a direct relationship between daily herd care, a processor's trust and a premium at the sale barn, and sees welfare as a reputation they earned rather than a checkbox.

## Goals

- Present welfare certification as an animal-welfare status tied to processor reputation: a premium on eligible livestock outlets, herd welfare requirements, records and audit.
- Make the livestock context concrete: herds, not fields; processors, not grain buyers; welfare scores and standing, not acreage.
- Show processor standing as a living meter that moves when welfare reputation is recorded, so the player understands the link between care and market access.
- Be honest about timing: if a one-year transition means the premium cannot activate in a fresh 365-day run, say "available from next season / carryover only" instead of promising an in-year payoff.
- Keep records, audit, suspension and premium eligibility visible and recoverable.

## Where it appears

- **Guided Farm:** a "Livestock welfare" card in the herd view and the plan queue; a processor-relationship card; a certification checklist for the herd.
- **Manual:** Records → Certifications → Welfare row; herd detail → Welfare tab; More Tools index for certification and record tools; livestock sale screen with processor selection.
- **AI cockpit:** the model's herd welfare checks, record calls, processor sales and standing changes over the run.

## Core loop

1. The player opens a herd and sees its welfare status, the processor standing and the welfare certification card.
2. They review requirements: records, audit, premium and when it can activate.
3. They apply when eligible, paying the published fee and recording dated status once.
4. They log welfare records with herd evidence; processor standing responds.
5. At sale time they pick an eligible processor, see the premium line and the effect of standing on the relationship.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View welfare status | Herd → Welfare tab | Herd | Welfare score, certification status, processor standing |
| Apply for certification | Welfare card → "Apply" | Herd, confirmation | Fee charged; dated status |
| Log welfare record | Welfare tab → "Add record" | Herd, kind, day, evidence | Record counted; standing may move |
| View processor standing | Processor card | None | Score, band, recent changes and what moves it |
| Sell livestock | Sale screen | Herd/head, processor | Premium applied only if eligible and records complete |
| View audit status | Welfare card → Audit | None | Window, chance, result, suspension |

- Every herd is a picker, never an id: Apply takes the herd from a searchable list with ear-tag and pen names, the record form lists record kinds and defaults the day to today, and the processor control lists only processors with their welfare eligibility shown - head counts are whole numbers bounded by the herd's head, and the fee is a ¢ total before Confirm.

## Screens and panels

- **Herd welfare card:** welfare score with a text band, the certification badge, processor standing meter, records complete count, audit status and next action.
- **Processor relationship panel:** processor name, standing band (e.g., trusted / neutral / strained), recent changes with dates and the events that caused them.
- **Application dialog:** herd summary, fee, records required, audit chance, and a plain sentence about when the premium can first activate.
- **Records drawer:** welfare records by kind and day, with evidence and completeness.
- **Livestock sale preview:** base price, welfare premium line only when eligible, processor standing note, and a reason when the premium is absent.
- **Timeline:** application, records, audit and sale events in order.

## Feedback and consequences

- **Before commitment:** fee, records, audit chance, and the honest activation date ("Your premium cannot activate in this season; it carries into the next").
- **After commitment:** ledger line, dated status, standing change if any, and journal entry.
- A sale without complete records shows the missing record and blocks the premium, not the sale itself unless the rules say so.
- Standing changes are explained with cause ("Processor standing +4 after a welfare record and a clean audit").
- Audit and suspension are prominent, persistent and recoverable.
- **In-dialog receipt:** Apply ends on the welfare card with a receipt - the fee posted once, dated status, the activation date and standing unchanged or moved with its cause - and each welfare record receipt shows kind, day, evidence and the standing delta it produced.
- **Deal visible before commitment:** the sale preview puts processor standing beside the premium line, so the player sees that standing and records (not the badge alone) decide the price; when the premium cannot activate this season, that same block says so before Sell is enabled.

## Progression and unlocks

- Appears with the first herd. The first season teaches the relationship between welfare records, standing and the premium; later seasons show the premium activating after the transition if the world persists.
- It connects with the livestock enterprises and the processor market, growing into a portfolio alongside grass-fed.

## Failure and recovery

- **Not eligible:** missing herd welfare state or records; show the exact requirement.
- **Premium not yet active:** explain the transition and the carryover, with no fake in-year promise.
- **Missing record:** pre-filled record form and a deadline.
- **Audit failure/suspension:** reason, standing effect, what remains valid, recovery steps.
- **Ineligible processor:** explain and list eligible ones.
- **Duplicate application/payment:** link to existing status, no second charge.

## Workers and automation

- Herd care duties in the crew panel can link to welfare records; the certification itself stays a player decision.
- Records can be batched through the plan queue.
- In the AI cockpit, the model's record and processor-sale calls are shown with the standing changes they caused.

## Accessibility and comfort

- Standing is conveyed with a label and a meter, not colour alone; the recent-change list is text.
- Herd selection is a searchable picker with ear-tag/pen names, not raw ids.
- Premium and fee numbers are tabular with units.
- Audit deadlines appear in the event rail and remain reviewable.
- Reduced motion removes meter animations.
- Keyboard: the processor list is a native select, the standing meter is a progress element with an accessible value ("Standing 72 of 100, trusted"), and Escape closes the application dialog with focus returning to the welfare card. At 360 px the herd card's meter and record rows stack with no horizontal overflow; Apply and Add record stay 44 px targets and axe reports no serious or critical violations with the application dialog open.
- Names match visible content: the sale premium line is announced as "Welfare premium, X percent", and the standing band is read as its word ("trusted"), not as a colour.

## Player mental model and learnability

- **Prerequisites:** the student knows herds are sold to processors and that animal treatment affects a buyer's trust.
- **Likely misconception:** welfare certification is about fields and grain buyers like organic. It is tied to herds and processors, so the card must frame herds, welfare scores and standing instead of acreage.
- **First success:** log one welfare record and watch the processor standing meter move with an explained cause.
- **Teaching order:** herd welfare status, processor standing, application and records, the audit, then the premium at a livestock sale.
- **Safe practice:** it appears with the first herd and the Guided Farm card explains the herd-to-processor link before applying.

## Usability risks

- **Expecting the premium in-year** - prevention: the application states the activation date honestly, including carryover-only; recovery: the timeline shows when it can activate.
- **Selling to an ineligible processor** - prevention: the sale preview shows the premium line only when eligible; recovery: the row explains why and lists eligible processors.
- **Standing changes with no explanation** - prevention: each change lists its cause and date; recovery: the relationship panel shows the recent-change history.
- **Duplicate application** - prevention: Apply is disabled once status exists; recovery: link to the existing status, no second charge.
- **The standing meter is farmed as a score rather than a relationship** - prevention: every change lists its cause and date and the band is words, not a number alone; recovery: the relationship panel shows the recent-change history with the event behind each move.
- **A missing premium line reads as zero premium** - prevention: an ineligible processor shows "No welfare premium at this processor" with the reason (records incomplete, processor ineligible, premium not yet active); recovery: the line links to the missing record or to the eligible processor list.

## Emotional experience and pacing

- **Before:** pride in how the animals are kept.
- **During:** diligence - records, audits, keeping the processor relationship healthy.
- **After:** recognition when the premium applies, or clarity when it cannot yet.
- **Peak and ending:** the first premium livestock sale is the peak; the standing review is the ending. Remove defensiveness - welfare should feel earned, not arbitrary.

## Juice and feedback moments

- **Standing up** (level 2): the meter nudges up a band with a dated cause line; reduced motion: instant band; sound: none.
- **Premium sale** (level 2): the sale preview adds the welfare premium as its own line; reduced motion: final figures; sound: none.
- **Audit result** (level 1): a persistent, reviewable banner; reduced motion: same; sound: none.

## Open questions

- Does processor standing feel like a relationship or another bar?
- Is the carryover-only premium honest enough to keep students engaged?
- Which welfare record kinds are meaningful to a student without a real animal in front of them?

## Acceptance criteria

- [ ] A student understands that welfare certification is tied to herds and processors, not fields and grain buyers.
- [ ] Processor standing is visible and its changes are explained.
- [ ] The premium is shown only on eligible outlets with complete records.
- [ ] The activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] Duplicate applications never charge twice.
- [ ] The full timeline is inspectable after the run.
- [ ] Herd and processor inputs are pickers with human labels; head counts are whole numbers bounded by the herd, and no id is typed.
- [ ] Apply and each welfare record end in an in-dialog receipt (fee once, activation date, standing cause), and the standing delta is shown once.
- [ ] An ineligible processor shows an explicit no-premium line with the reason and a link - never an absent premium.
- [ ] Standing is announced as a labelled value and band, never colour alone; the meter animates only when reduced motion is off.
- [ ] At 360 px the welfare card and records drawer do not overflow horizontally, and axe is clean with the application dialog open.

## Core dependencies (out of scope)

- Transition-year accounting that can make the premium unreachable in a fresh run is core-owned; the UI must disclose it, not hide it.
- Processor welfare scoring and premium settlement are core/catalog concerns; the UI reads and explains them.
