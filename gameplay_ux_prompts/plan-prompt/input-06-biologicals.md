# Biological seed treatments and inoculants - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-06-biologicals.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are about to plant a field and you have one small choice that could make every seed work harder: treat the seed with an inoculant, or give the roots a mycorrhizal partner. It is not a big flashy purchase - it is the quiet edge that shows up in a better stand and a healthier crop.

## Goals

- Present biologicals as two distinct products with distinct purposes, durations and prices.
- Let the player apply them at the right moment - at planting for seed treatment, around establishment for inoculant - and see the effect as a temporary boost.
- Make stacking honest: show the active amendments, the slots left and the uptake factor against its cap.
- Teach that biologicals expire: plan reapplication rather than expecting a permanent fix.
- Connect the boost to observable crop health and the harvest report.

## Where it appears

- **Guided Farm:** a `Treat seed` step in the planting wizard; a `Biologicals` row in the field Amendments section; a `Root boost active` chip on the crop card; a `Plan reapplication` suggestion when the duration is running out.
- **Manual:** `More tools` -> `Nutrients` -> `Apply soil amendment`; product picker with `Mycorrhizal inoculant` and `Seed treatment`; stacking panel.
- **AI cockpit:** an amendment timeline with the model's timing choice and the headroom it expected.

## Core loop

1. **Notice** - the planting wizard shows an optional `Treat seed` step, or the field card shows the inoculant has 10 days left.
2. **Compare** - the two cards explain: seed treatment is a short boost at planting; mycorrhizal inoculant is a longer root partner.
3. **Check headroom** - the stacking meter shows `4 of 6 slots used - uptake 1.08 of 1.20`.
4. **Apply** - choose the product and confirm; inventory and cash move once.
5. **See** - the crop card shows the active boost with remaining days, and the harvest report notes the effect.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy biologicals | Shop > Inputs | Product, quantity | Debits cash once, adds inventory |
| Treat seed | Planting wizard | Product | Applies the treatment to the planting order |
| Apply inoculant | Field -> Amendments | Field, product | Queues the amendment application |
| View stacking | Amendments section | - | Slots used, uptake factor and cap |
| View active boosts | Crop card | - | Product, start day, remaining days |
| Plan reapplication | Suggestion | Date | Creates a reminder and a pre-filled order |

- The product is a picker showing name, price, duration and purpose (never a product id), the quantity is a bounded stepper defaulted to the acres' need, and the reapplication date picker defaults to the expiry day and is bounded to the season.

## Screens and panels

- **Product cards:** `Mycorrhizal inoculant - $26/acre - 120 days - root uptake boost` and `Seed treatment - $15/acre - 60 days - early-season protect and boost`, each with a one-line plain-language purpose.
- **Stacking meter:** `4 of 6 amendment slots`, a bar for the uptake factor with the cap marked, and a caption: `More amendments stop helping past the cap`.
- **Active boosts list:** row per product with a duration bar, `Day 30 of 120`, and `Expires before tasseling` style notes.
- **Planting wizard step:** a checkbox with the price added to the seed cost summary, and a note that treated seed cannot be untreated later.
- **Expiry suggestion:** `Inoculant on Field 2 expires in 10 days - reapply before the dry spell?`
- **History:** treatments by field and season with the harvest result.

## Feedback and consequences

- **Before commitment:** cost, duration, current uptake factor and the factor after applying, slots after, and the planting-date fit.
- **On application:** inventory down, cash down once, a journal line, and the active chip immediately.
- **Over the season:** the duration bar shrinks; the crop card keeps the boost visible while it lasts.
- **At expiry:** the chip turns to `Expired` and the suggestion offers reapplication.
- **At harvest:** the report compares the treated crop with the field's own history.
- **Warning:** `The uptake cap is reached - this product will add slots but no further uptake`.
- **In-dialog receipt:** treating or inoculating ends on a receipt with the product, cost, the slots after, the uptake factor before -> after and the expiry day, with `Treat another field` beside `Done`.
- **The deal before the commitment:** the preview shows cost, duration, uptake factor now and after, slots after and the planting-date fit together; the uptake factor is labelled an estimate of the boost, not a yield promise.

## Progression and unlocks

- Unlocks with the first planting or the `Healthy roots` objective.
- Tutorial 1: read the two product cards. Tutorial 2: treat one seed lot. Tutorial 3: watch the duration and reapply.
- Later layers: pairing biologicals with cover crops, timing by weather, and a `Root health` badge.

## Failure and recovery

- `This field has no amendment slots left (6 of 6).` Shows the active list and next expiry.
- `The uptake cap is already reached - apply anyway?` Explains that the benefit is capped and keeps the choice explicit.
- `No biologicals in inventory.` Offers `Buy`.
- `Seed treatment must be chosen before the planting order is submitted.` Returns to the wizard step.
- A rejected application changes no soil, inventory or cash.

## Workers and automation

- The treatment is part of the planting work order; the plan queue shows it on the same card as the seed and the planter.
- Automation can suggest reapplication before expiry; applying stays confirmed.
- In AI cockpit the model's choice of product and timing is shown with the headroom it saw.

## Accessibility and comfort

- Products are distinguished by name and purpose text, not by colour or icon.
- Durations are days plus a bar; the stacking meter has a numeric value and a cap label.
- The planting step is keyboard-reachable and included in the order summary.
- Reduced motion keeps the bars static.
- Long amendment lists are sortable by expiry.
- At 360 px the product cards, stacking meter and planting-wizard step stack in one column with no horizontal overflow, and the quantity stepper keeps 44 px targets.
- Axe is clean with the dialog open (no serious/critical); the uptake bar is announced as `1.08 of 1.20` and each product card's purpose sentence is its accessible description.

## Player mental model and learnability

- **Prerequisites:** the student is at the planting step and knows amendments have durations and costs.
- **Likely misconception:** the two products are interchangeable. The cards must separate the 60-day early-season seed treatment from the 120-day root inoculant by timing and purpose.
- **First success:** treat one seed lot at planting and see the boost on the crop card with its remaining days.
- **Teaching order:** read both product cards, check headroom, treat seed, watch duration, reapply from the expiry suggestion.
- **Safe practice:** the planting wizard's optional step can be skipped, so the first treated lot is a choice the player can repeat on the next field.

## Usability risks

- **Treating seed after the order is submitted** - prevention: the treatment is a wizard step before submission; recovery: the error returns to that step with the lot intact.
- **Not noticing the uptake cap** - prevention: the stacking meter marks the cap and the preview shows the factor after applying; recovery: the warning explains that slots are added but uptake is not.
- **Expiry slipping past a stress period** - prevention: the expiry suggestion names the field and the coming dry spell; recovery: `Plan reapplication` prefills the order in one action.
- **The seed-treatment checkbox read as reversible** - prevention: the step says treated seed cannot be untreated and the summary adds the price before submission; recovery: the planting order can be cancelled whole before it runs.
- **An empty active-boost list read as "no boost applied"** - prevention: the crop card distinguishes `none applied` from `expired` with the last product and day; recovery: the history shows what was applied and when it lapsed.

## Emotional experience and pacing

- **Before:** a small, hopeful choice before planting.
- **During:** quick comparison and a one-click treatment.
- **After:** reassurance as the boost stays visible on the crop card.
- **Peak and ending:** the harvest comparison with the field's history is the ending; watching the first stand emerge is the peak.

## Juice and feedback moments

- **Seed treated** (level 2): the chip appears on the crop card and the planting summary adds the price; reduced motion: instant chip; sound: none.
- **Boost expires** (level 1): the chip turns `Expired` and the suggestion appears; reduced motion: same; sound: none.
- **Reapplied** (level 2): the duration bar refills and the factor updates; reduced motion: instant bar; sound: none.

## Open questions

- Should seed treatment be shown in the seed cost or as its own line in the planting summary?
- Do students understand "uptake factor" better as a percentage or as a yield hint?
- Which product should the wizard recommend first, and should it recommend at all?

## Acceptance criteria

- [ ] A student can explain the difference between the seed treatment and the inoculant.
- [ ] The stacking meter shows slots and the uptake cap before applying.
- [ ] Active boosts are visible on the field and expire with a notice.
- [ ] Reapplication is one action from the expiry suggestion.
- [ ] Cash and inventory move exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON or product id appears on the biologicals surface; products are chosen by name with price, duration and purpose.
- [ ] Quantity is bounded, unit-labelled and defaulted, and the uptake factor is labelled an estimate, not a yield promise.
- [ ] The preview shows cost, duration, uptake now and after, slots after and planting-date fit together, and applying ends in a receipt.
- [ ] The seed-treatment step states it is irreversible and the price appears in the order summary before submission; a test names that.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The amendment profiles, effect sizes, durations, stacking caps and the uptake-factor maths are engine-owned.
- Whether seed treatment is priced as part of the seed order or as its own ledger line is an engine decision; the UI must show the same number the engine charges.
- The 120-day and 60-day durations and their persistence are engine state.
