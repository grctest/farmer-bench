# Regenerative no-till / cover-crop crop farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`. Focus: the Guided Farm experience of a soil-health-led crop enterprise over a full season.

## Player fantasy

You farm the soil, not just the crop. Every field is a long conversation: cover crops feed it, amendments wake it up, no-till keeps its structure, and the harvest is the reply. You want to feel like a steward who can see the invisible - nitrogen credited, water held, organic matter building - and who reads an honest budget instead of a hopeful one.

## Goals

- **Read the field first**: rotation, pH, nutrients, water, tillage policy and cover status before any seed goes in.
- **Set the policy**: choose no-till or strip-till, see what it changes, and know that a till pass can be refused.
- **Plan honestly**: record a crop plan whose assumptions are always separate from realized ledger costs.
- **Feed the soil**: order cover seed and amendments, apply within caps, and know when each slow effect will show.
- **Tend with the cover in mind**: competition for water and nitrogen, work windows, and label gates.
- **Terminate at the right age**: take the nitrogen credit and residue, or get a useful refusal when a till order violates the policy.
- **Harvest and sell**: see rotation, cover and amendment effects reach grade and value - then repeat a second cycle and compare.

## Where it appears

- **Guided Farm:** a Soil desk with Field, Cover, Amendments, Plan and Season tabs; the field card with soil and rotation strips; suggestion cards ("The cover is 3 days from its termination credit"); journal lines and inbox results.
- **Manual:** the field-work, intercropping and soil-amendment tool groups (`set_tillage_system`, `plant_intercrop`, `terminate_intercrop`, `apply_soil_amendment`) with entity pickers - brief here.
- **AI cockpit:** a soil view showing calls, amendment and cover state, and rejected-call codes - brief here.

## Core loop

1. **Notice** the field card: rotation strip, pH and nutrients, water, tillage chip, cover chip, amendment chips, and the next enabling action.
2. **Choose** the next move: set the policy, plant the cash crop or a companion cover, apply an amendment, scout, terminate, harvest, sell.
3. **Confirm** after a preview of cost, cap remaining, the expected nitrogen credit as a range, and the work-window effect.
4. **See** the result: a ledger line, a cover or amendment record, a termination credit, a lot, cash.
5. **Compare** the plan against the ledger and plan the second cycle from what the soil actually did.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Set tillage system | Soil desk > Plan | No-till / strip-till / conventional | Persists the field policy and changes residue, fuel, wear and compaction |
| Record crop plan | Plan tab | Field, crop, budget | Records assumptions separately from realized costs |
| Order input | Inputs | Seed, cover seed, amendment | Delivers with a cost and a delivery date |
| Plant cash crop | Field > Plant | Field, crop, date | Creates a planting work order |
| Plant companion cover | Field > Cover | Cover species, rate | Adds a cover with seed cost and competition |
| Apply amendment | Soil > Amendments | Compost, biochar, inoculant, seed treatment, rate | Posts cost and a slow effect within the caps |
| Scout | Field > Scout | Field | Records pest, weed and cover status |
| Terminate cover | Cover > Terminate | Field, date | Returns the nitrogen credit and residue when the minimum age is met |
| Harvest | Field > Harvest | Field, date | Creates a lot with grade and quantity |
| Sell | Market > Lots | Lot, outlet | Posts cash for the lot |

- Field and lot are pickers from the farm's own list; amendment rate is bounded by the cap remaining and shows its unit (kg/ha or lb/ac) with the cap as its maximum; cover seeding rate defaults from the species' published rate.
- The tillage picker lists the three systems with their current setting marked, so a policy change is a choice against the current state, not a blank dropdown.

## Screens and panels

- **Field header (always visible):** rotation strip, pH, N-P-K, soil water, tillage chip, cover chip and active amendment chips.
- **Tillage policy card:** what each system changes - residue, fuel use, compaction - and a plain note that a till work order can be refused while no-till is set.
- **Cover panel:** species, planting date, age, days to the minimum termination age, an expected nitrogen-credit range labelled as an estimate, and the residue estimate.
- **Amendments:** each product with its cost, the cap remaining, the slow effect, and "shows up in N days" so the wait is visible.
- **Plan versus actual:** two columns - "your assumptions" and "ledger actual" - with a variance line, or an honest "cannot attribute this variance to the field" when it cannot be attributed.
- **Harvest and sale:** the lot passport with grade, the effects attributed to cover and amendment, and the sale ticket.
- **Season view:** cover seed, amendments, field work and storage against sale, plus the soil trend.
- **Empty state:** "No cover or amendments yet. Start a cover on the field you just harvested."

## Feedback and consequences

- **Before commitment:** seed and amendment cost, cap remaining, the expected nitrogen-credit range as an estimate, and the tillage effects on residue and compaction.
- **After commitment:** ledger lines, the cover or amendment record, the termination credit, the grade and the sale net.
- **Warnings:** a cover younger than the minimum termination age, an amendment cap reached, a no-till refusal for a till order, cover competition for water, and a rotation penalty.
- **Never hide:** the gap between plan assumptions and actuals, or whether a nitrogen credit is an estimate or a settled value.
- **In-dialog receipt:** terminating or applying an amendment ends on a receipt inside the dialog - the credit settled from its range, residue, cost and cap left, the field's soil line - staying until dismissed, with "Do the next field".
- **Deal visible before commitment:** the preview shows seed or amendment cost, cap remaining after this, the credit range as an estimate, and the tillage effect on residue and compaction beside the confirm button.

## Progression and unlocks

- **New player:** one field, one cover - "Plant a cover" -> "Terminate for the credit" -> "Compare the harvest".
- **Mid game:** amendments, the tillage policy, and the plan-versus-actual view.
- **Later:** a second cover cycle, multi-year amendments, and a soil trend across seasons.

## Failure and recovery

- "A tillage pass is not allowed while this field is set to no-till. Change the tillage system, or terminate the cover instead." -> two buttons, each with a preview.
- "This cover is 18 days old. The minimum termination age is 25 days." -> the countdown stays on the cover card.
- "The amendment cap for this field this year is reached (2 of 2)." -> the Amendments panel shows what is active.
- "Cover seed is not in inventory. Delivery is in 3 days." -> order it, or wait.
- "Rotation penalty: corn after corn in zone 2. The expected quality effect is shown." -> switch crop or accept with the effect visible.
- "The plan variance cannot be attributed to this field." -> an honest unavailable state, never a guessed number.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Field work is a work order: the player picks machine and crew, and the queue shows when it runs.
- Residue from no-till changes the work: the policy card explains fuel, wear and compaction, and the work order shows the effect.
- Irrigation timers or a dryer controller, when owned, appear as assets with condition and last run - always with a manual alternative.

## Accessibility and comfort

- Full keyboard path: map -> field -> Soil desk -> tab -> dialog -> confirm, with focus trapped and restored.
- No color-only state: cover, amendment, rotation and tillage each carry an icon and a word.
- Units always: kg/ha, pH, %, mm, $/ac, bu/ac; tabular figures for money.
- The soil trend and rotation strip have text summaries and table toggles.
- Reduced motion removes the cover-spread and count-up animations; the final numbers remain.
- 8th-grade copy; "nitrogen credit", "residue", "inoculant" and "termination" are explained on first use.
- At 360 px the Plan-versus-actual two columns stack assumption above actual with the variance under both, and the amendment chips wrap rather than scroll; every tab and chip is at least 44 px tall.
- Axe is clean on the Soil desk and with an amendment dialog open; the rotation strip and cover chip read as text with their icons, and control names match the visible crop and species names.

## Player mental model and learnability

- **Prerequisites:** cover crops feed nitrogen and hold soil; amendments act slowly; tillage changes residue and compaction; rotation affects crop quality.
- **Likely misconception:** "A cover crop means free nitrogen right now." The credit comes at termination and depends on age and biomass - the cover card must show the age, the minimum and a range, not a promise.
- **First success:** planting a cover and watching it appear on the field card.
- **Teaching order:** read the field, set the tillage policy, plant a cover, terminate for the credit, apply an amendment, then compare the harvest.
- **Safe practice:** practice mode; a termination previews the credit; a policy change previews its effects before confirm.

## Usability risks

- **The cover is terminated too early for the credit** - prevention: the age and the minimum are on the card, with the credit estimate; recovery: wait and terminate later.
- **The plan budget is read as actual money** - prevention: "your assumptions" and "ledger actual" are separate columns with different styling; recovery: the variance line, or an honest unavailable state.
- **A tillage refusal reads as a bug** - prevention: the refusal names the policy and offers the two valid paths; recovery: change the policy with a preview, or terminate the cover.
- **Trust risk: an amendment's effect is too vague to verify** - prevention: each amendment says when its effect will appear and where to see it; recovery: the soil history table.
- **The nitrogen-credit range is read as a promise** - prevention: the range is labelled "(estimate)" and styled apart from settled harvest numbers; recovery: the termination receipt shows the settled credit.
- **The terminate action is disabled with no reason** - prevention: an under-age cover's Terminate button says "18 of 25 days" on its face; recovery: the countdown card waits and offers nothing else.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - the field as something you build rather than mine.
- **During:** a patient, observant rhythm, with small discoveries in the soil numbers.
- **After:** quiet pride when the soil moves in the right direction; humility when the season does not cooperate.
- **Peak and ending:** the termination credit is the peak; the two-cycle comparison is the ending. Remove the feeling that invisible effects are arbitrary.

## Juice and feedback moments

- **Cover established** (level 2): the cover layer spreads across the field tile; reduced motion: the final tile; sound: a soft rustle, opt-in.
- **Termination credit** (level 2): the nitrogen-credit line settles from its range to a value; reduced motion: final value; sound: none.
- **Amendment applied** (level 1): the chip appears with its "shows up in N days" note; reduced motion: static chip; sound: none.
- **Two-cycle comparison** (level 3): the two seasons settle side by side with the soil trend; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- How long should an amendment's effect take before a student can feel it in the numbers?
- Should the plan-versus-actual view lead with variance dollars or with yield?
- Is the cover age countdown enough teaching for the nitrogen credit, or does it need a worked example?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The tillage policy is visible on the field and persists across operations.
- [ ] A till order on a no-till field is refused with two valid alternatives.
- [ ] A cover shows its age, minimum termination age and a nitrogen-credit range labelled as an estimate.
- [ ] Amendments show cost, cap remaining and when the effect will appear.
- [ ] The plan view separates assumptions from ledger actuals, and a variance that cannot be attributed says so.
- [ ] Rotation history is visible and its quality effect is explained at planting.
- [ ] Harvest effects from cover and amendments are attributed in the lot passport.
- [ ] The season view reconciles cover seed, amendments, field work and sale.
- [ ] No raw species, amendment or tool id is shown on the Soil desk; names are the catalog's player labels.
- [ ] Every amendment rate is bounded by the cap remaining, unit-labelled and defaulted from the species or product.
- [ ] The termination and amendment dialogs show cost, cap after and the credit range as an estimate, and end on an in-dialog receipt.
- [ ] The Soil desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field card.
- [ ] A test names the behaviour: a nitrogen credit is always rendered as a range labelled estimate until termination settles it.

## Core dependencies (out of scope)

- Nitrogen credit, uptake and slow-release curves are engine models; the UI displays their results.
- Tillage effects on residue, compaction, fuel and wear are engine rules.
- Intercrop profiles and amendment caps are catalog truth.
- Rotation quality factors are engine authority.
- Plan variance attribution may be unavailable; the UI must show an honest unavailable state rather than a wrong number.
