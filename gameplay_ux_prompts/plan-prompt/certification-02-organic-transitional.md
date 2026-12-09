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

## Acceptance criteria

- [ ] A student can tell transitional organic apart from full organic and knows why it is reachable now.
- [ ] The 1,500¢/acre fee and 9% premium are shown before and after applying.
- [ ] Two records with evidence are required, and missing ones block the premium with a next action.
- [ ] The 35% audit chance and any audit event are explained and recoverable.
- [ ] Premium appears only on eligible outlets with a reason when absent.
- [ ] No duplicate charge is possible.
- [ ] The journey toward full organic is visible.

## Core dependencies (out of scope)

- Transition accounting, audit draws and premium settlement are core-owned; the UI displays status and eligibility.
- Which outlet accepts the certification is a catalog/markets concern; the UI reads it rather than guessing.
