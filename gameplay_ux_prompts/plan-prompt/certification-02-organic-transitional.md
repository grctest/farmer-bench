# Transitional organic certification - gameplay UX prompt

> Adapted from `prompts/plan-prompt/certification-02-organic-transitional.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I want to farm organic, and I can start this season." The player feels momentum: transitional organic is the reachable first rung, with a smaller premium and a stricter paperwork load, and the UI shows it as a step toward full organic rather than a consolation prize.

## Goals

- Make transitional organic the clearly labelled entry point: zero transition years, 9% premium, 1,500¢/acre, two required records, 35% audit chance.
- Distinguish it from full organic at every mention: "Transitional organic" is its own badge with its own premium, not "almost organic" marketing.
- Let the player apply, keep two records with evidence, survive a more likely audit, and claim the 9% premium only at eligible outlets.
- Show the journey map: Transitional organic now → organic after the multi-year transition.
- Teach that a higher audit chance means records must be kept carefully, and make the audit process legible.

## Where it appears

- **Guided Farm:** a "Start your organic journey this season" card on the Records hub; a two-record checklist; an audit-preparation card when the window approaches.
- **Manual:** Records directory → Certifications → Transitional organic row; More Tools index for certification status, application and record logging; sale screen certification column.
- **AI cockpit:** the model's application, the two record calls with evidence, audit events and sale eligibility in the timeline.

## Core loop

1. The player opens the Certification Hub and sees transitional organic as the reachable option with a 9% premium and a 35% audit chance.
2. They apply, pay 1,500¢/acre and see dated status recorded.
3. They complete two records with field, kind, day and evidence; the checklist shows one of two, then two of two.
4. They watch the audit window; if the audit fires, the result and any suspension are explained.
5. At sale time they see the 9% premium on eligible outlets and choose a buyer accordingly.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View status | Records → Certifications | None | Status, premium, fee, records 0/2, audit chance |
| Apply | Transitional card → "Apply" | Acres, confirmation | Fee charged once; dated status |
| Log record | Card → "Add record" | Field or herd, kind, day, evidence | Record counted; checklist updates |
| Prepare for audit | Audit tab | None | Checklist of what auditors will look for |
| View eligible buyers | Sale screen | Buyer | 9% premium badge or a reason it is absent |
| View journey map | Card header | None | Transitional now, organic later, with the year gap |

- The Apply form is bounded and farm-fed: acres default to the farm's eligible acres, are whole-numbered between 1 and the farm's total, and the fee line reads `acres × 1,500¢` with a ¢ total; the record form picks field from the farm's field list (crop and organic status shown) and kind from a fixed list, with the day defaulting to today and evidence required before Add is enabled - no field id is ever typed.

## Screens and panels

- **Transitional organic card:** the badge, "Reachable this season", 9% premium, 1,500¢/acre, two records, 35% audit risk, status chip and the primary next action.
- **Journey map:** a two-step path with the current step highlighted and a plain note that full organic requires the multi-year transition.
- **Record checklist:** two rows with kind, evidence, date and a complete/missing state; each missing row has a direct "Add record" button.
- **Audit panel:** chance, window, last result, suspension state and the recovery checklist.
- **Buyer eligibility:** which outlets pay the 9% and which do not, with reasons.
- **Sale preview:** base price, transitional premium line, final price, and a note when the buyer does not participate.

## Feedback and consequences

- **Before commitment:** fee total, the premium percentage, the two-record obligation and the audit risk, all in one summary.
- **After commitment:** ledger line, dated status, checklist and journal entry.
- A missing record blocks the premium and explains which record and field are needed.
- Audit events are prominent: the player sees whether the audit fired, the result and what changes. Suspension is a persistent banner with a recovery path.
- The premium is never shown on an ineligible sale, and the reason is always one click away.
- **In-dialog receipt:** Apply ends on the card with a receipt - dated status, the fee posted once to the ledger, acres certified, records 0 of 2 and the audit chance restated - and each logged record ends with a receipt naming the field, kind, day and the checklist's new count (1 of 2, 2 of 2).
- **Deal visible before commitment:** the Apply button sits under one summary block reading `1,500¢/acre × N acres = total¢ · 9% premium at eligible outlets · 2 records required · 35% audit chance`, and the sale preview prints the transitional premium as its own line only after the buyer check, so the premium is never implied before eligibility is known.

## Progression and unlocks

- Available when the player first opens Records; the Guided Farm highlights it once the farm has a harvest to sell.
- It is the teaching certification for the whole system: the same hub later hosts organic, welfare, grass-fed, local CSA and pollinator-friendly. Completing the two records here prepares the player for the stricter organic path.

## Failure and recovery

- **Not eligible:** name the missing requirement and the next action.
- **Missing record:** the sale is blocked with a pre-filled form and a deadline reminder.
- **Audit failure/suspension:** persistent banner, reason, what is still valid, what to fix, when the next audit can happen.
- **Ineligible outlet:** explain the buyer's rules and suggest eligible ones.
- **Duplicate application or payment:** link to the existing record; no second charge.
- Nothing is destroyed by a failed attempt; records and status remain.

## Workers and automation

- Records can be staged in the plan queue and submitted as a batch; the checklist previews which records will be created.
- No crew automation makes certification decisions; a "paperwork" duty may appear if scheduled.
- The AI cockpit shows the model's record evidence beside each call so a viewer can judge whether it did the work or just clicked.

## Accessibility and comfort

- Badge names are always full words, never an icon alone; the journey map also reads as a text list.
- Audit risk is stated as a percentage plus a sentence ("about one in three applications").
- Checklist rows are real form rows with labels and error text.
- Numbers use tabular figures with units; status chips have text.
- Reduced motion disables the journey-map animation.
- Keyboard: one tab order through the journey map, the checklist rows and the buyer list; Enter opens a record row's form, Escape closes it with typed evidence kept as a draft, and focus returns to the row. At 360 px the journey map stacks vertically and each checklist row wraps its evidence under the field name with no horizontal overflow; Apply and Add record stay 44 px targets, and axe reports no serious or critical violations with the Apply dialog open.
- Names match visible content: the sale badge is announced as "Transitional organic premium, 9 percent", and a suspended status is announced with its words rather than an internal certification code.

## Player mental model and learnability

- **Prerequisites:** the student knows a certification has a premium, a fee, records and possible audits.
- **Likely misconception:** transitional organic is "almost organic" marketing. It is its own badge with a 9% premium, and the journey map must show it as a step toward organic, not a consolation prize.
- **First success:** apply, complete both records with evidence and see the checklist read 2 of 2.
- **Teaching order:** the badge and premium, the 1,500¢ per-acre fee, the two records, the 35% audit chance, then buyer eligibility.
- **Safe practice:** it is the teaching certification for the hub, so a player who completes its two records is ready for the stricter organic path.

## Usability risks

- **Confusing it with full organic** - prevention: the badge always reads "Transitional organic" and the journey map shows the year gap; recovery: each card explains its own premium.
- **Missing one record** - prevention: the checklist shows 1 of 2 with a direct "Add record" button per row; recovery: the blocked sale pre-fills the missing record form.
- **Underestimating the audit** - prevention: "35% chance" is written with a sentence ("about one in three applications"); recovery: the audit panel lists the recovery checklist.
- **Duplicate charge** - prevention: Apply is disabled once status exists; recovery: the refusal links to the existing record.
- **The audit chance is read as a settled risk** - prevention: "35% chance" always sits beside "about one in three applications" and the words "drawn at audit time"; recovery: the audit panel explains the draw afterwards and lists exactly what the result changed.
- **The record dialog traps the player** - prevention: Escape closes it, Cancel keeps the typed evidence as a draft, and focus returns to the checklist row; recovery: the row shows a "draft saved" marker so nothing typed is lost.

## Emotional experience and pacing

- **Before:** momentum - I can start farming organic this season.
- **During:** productive paperwork with a visible checklist.
- **After:** a real 9% premium on eligible sales, tempered by the next rung being years away.
- **Peak and ending**: the first premium sale is the peak; the journey-map review is the ending. Remove the feeling of being patronized - it is a legitimate badge.

## Juice and feedback moments

- **Second record complete** (level 2): the checklist completes and the premium badge lights on eligible buyers; reduced motion: instant badge; sound: none.
- **Premium sale** (level 2): the sale preview adds a separate 9% line before the final price; reduced motion: final figures; sound: none.
- **Audit result** (level 1): a persistent banner with the result and path, steady rather than flashing; reduced motion: same; sound: none.

## Open questions

- Do students treat transitional as a step or stop at it?
- Is a 35% audit chance high enough to change how carefully records are kept?
- Should the 9% premium be compared against organic's 18% on the same screen?

## Acceptance criteria

- [ ] A student can tell transitional organic apart from full organic and knows why it is reachable now.
- [ ] The 1,500¢/acre fee and 9% premium are shown before and after applying.
- [ ] Two records with evidence are required, and missing ones block the premium with a next action.
- [ ] The 35% audit chance and any audit event are explained and recoverable.
- [ ] Premium appears only on eligible outlets with a reason when absent.
- [ ] No duplicate charge is possible.
- [ ] The journey toward full organic is visible.
- [ ] Acres are whole-numbered, bounded and defaulted in Apply, the fee is shown as `1,500¢/acre × acres` with a ¢ total, and the field comes from a list rather than a typed id.
- [ ] Apply and each record end in an in-dialog receipt; the fee posts once and the receipt restates records and audit chance.
- [ ] An ineligible buyer shows an explicit "no transitional premium" line with a reason and a link to eligible buyers - never a silently absent premium.
- [ ] The 35% audit chance is labelled as a chance with the "one in three" sentence, and a suspension is never displayed as a certified status.
- [ ] At 360 px the journey map and checklist do not overflow horizontally, controls are 44 px targets, and axe is clean with the Apply dialog open.

## Core dependencies (out of scope)

- Transition accounting, audit draws and premium settlement are core-owned; the UI displays status and eligibility.
- Which outlet accepts the certification is a catalog/markets concern; the UI reads it rather than guessing.
