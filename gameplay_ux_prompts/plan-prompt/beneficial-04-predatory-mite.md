# Predatory mite release - gameplay UX prompt

> Adapted from `prompts/plan-prompt/beneficial-04-predatory-mite.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I saw leaf spots spreading and brought in a living control instead of another chemical." The player feels like a careful grower who understands that beneficials are not only for insects, and who sets realistic expectations for a slower, gentler treatment.

## Goals

- Present predatory mites accurately: gray leaf spot (a disease, not an insect), 2,000¢ per acre, 28 days active, provisional 0.25 efficacy (the lowest band).
- Teach the difference between pest control and disease pressure management without pretending the mite is a fungicide.
- Make the lower efficacy honest: show the band, the suppression floor and the recommendation to scout more often, so the player is not disappointed by a silent outcome.
- Keep the 28-day window, cap, duplicate rule and expiry visible.
- Compare with a fungicide on cost, duration, residue and expected effect.
- Link the release to disease severity readings and harvest quality.

## Where it appears

- **Guided Farm:** a "Leaf spots in Field 4" card under disease pressure (not the pest list); a planner that explains the living-control option; a countdown card and expiry reminder.
- **Manual:** Shop → Field supplies → Beneficials; field → Health tab with disease severity and release history; More Tools index for scouting and release forms.
- **AI cockpit:** the model's disease scouting, chosen beneficial, cost and the follow-up severity reading.

## Core loop

1. The player scouts or reads a disease alert and sees gray leaf spot severity.
2. They open the planner and compare predatory mites with a fungicide: cost, duration, efficacy band and residue.
3. They choose mites, review 2,000¢ × acres, the 28-day window and the cap count.
4. They confirm; the field shows an active release with days remaining.
5. They scout again to see whether severity stabilised or fell, and decide whether to repeat or switch.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field health | Field → Health tab | Field | Disease severity and spread trend |
| Compare treatments | Severity card → "Treat" | Field | Mite versus fungicide with trade-offs |
| Release mites | Planner → "Release" | Field, acres, optional lot | 28-day release written; 2,000¢/acre charged |
| View releases | Health tab | None | Target, days remaining, suppression band, status |
| Re-release | Expired release row | Field | New release subject to cash and cap |

- Release is a staged dialog: the field is a picker from the disease card showing gray leaf spot severity, acres are read-only, and the optional lot appears only when a beneficial lot exists - the total is stated ("2,000¢/acre x 25 ac = 50,000¢"), with the 28-day expiry date, the cap meter and a line that the band is lower than the fungicide beside it.

## Screens and panels

- **Disease pressure card:** gray leaf spot severity, spread trend, affected area and a "What can I do?" action. It is visually and verbally separate from the insect pest card so players do not expect mites to eat aphids.
- **Treatment comparison:** mite card labelled "Living control (disease)" versus fungicide, with cost, duration, efficacy band, residue notes and a "best when" line.
- **Release dialog:** field, acres, price, total, cap meter, 28-day expiry date and a note that the band is lower than chemical options and should be paired with scouting.
- **Active release card:** species, target disease, days remaining, band, scout action.
- **History table:** includes expired rows and any observed severity change.

## Feedback and consequences

- **Before commitment:** total cost, the lower efficacy band with provenance, the window and the comparison with a fungicide.
- **After commitment:** ledger line, active badge, journal entry, and a scouting reminder scheduled before expiry because the effect is subtle.
- **Honest outcome copy:** "Severity held steady" and "Severity improved" are distinct; the UI never rounds a flat result up to a win.
- Cap, duplicate and cash rejections are specific and charge nothing.
- Expired releases stay visible with the observed outcome.
- **In-dialog receipt:** the release ends with a receipt - species, field, target disease, total charged, expiry date and release id - and a rejected release shows a receipt of nothing charged.
- **Deal visible before commitment:** the dialog reads "25 ac x 2,000¢ = 50,000¢ - gray leaf spot - expires day 212", beside the fungicide line with its cost and band, so the lower efficacy and the longer commitment are both on screen before the button.

## Progression and unlocks

- Unlocks with the first gray leaf spot finding. The first use is guided and explicitly framed as a lower-efficacy option; later the player learns when it is worth it (early, low severity, resistant varieties, organic goals).
- The certification goal can make this more attractive, linking to the organic and pollinator-friendly journeys.

## Failure and recovery

- **No gray leaf spot present:** disabled with "No disease pressure found; scout again if leaves changed".
- **Wrong field:** the field picker shows severity so the player can choose correctly.
- **Cap reached:** release list with expiry dates.
- **Duplicate:** existing release highlighted; no charge.
- **No cash:** shortfall and options.
- **Expired:** history row with "Release again".
- Every message names the field and the next valid step.

## Workers and automation

- Releases can be batched through the plan queue across fields; the batch preview lists each field's total.
- A crew duty for beneficial releases shows the field and species when scheduled.
- The AI cockpit pairs each release with the disease reading that motivated it and the later outcome.

## Accessibility and comfort

- Disease and pest panels are distinguished by headings and text, not colour alone.
- The efficacy band is shown as "provisional 0.25" with a source line and a short explanation of the floor.
- Tables have real headers and tabular numbers with units.
- Severity bars carry text values; charts have data-table alternatives.
- Reduced motion removes pulses and bar animations.
- Escape closes the planner and release dialogs with a discard guard, and focus returns to the disease card.
- At 360 px the disease card, comparison table and dialog stack with no horizontal overflow; the Release button and field picker keep 44 px targets, and axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows leaf spots signal a disease and that fungicides are one response.
- **Likely misconception:** beneficials are insects that eat pests. The mites target gray leaf spot, a disease, so the disease card must be visually and verbally separate from the insect pest card.
- **First success:** see a gray leaf spot severity reading, compare mites with a fungicide, release on a field and watch severity stabilize.
- **Teaching order:** disease versus pest, the lower provisional band, the 2,000¢ per-acre total, the 28-day window and extra scouting.
- **Safe practice:** the first use is guided and explicitly framed as a lower-efficacy option, with the organic journey linked.

## Usability risks

- **Expecting mites to eat aphids** - prevention: the release is offered from the disease card, not the pest list, and the label says "Living control (disease)"; recovery: the comparison explains the target.
- **Rounding a flat result up to a win** - prevention: "Severity held steady" and "Severity improved" are distinct copy; recovery: the history row keeps the observed severity change.
- **Disappointment at low efficacy** - prevention: the 0.25 band is shown with provenance and the floor explained; recovery: a scouting reminder is scheduled before expiry.
- **A flat result rounded up to a win** - prevention: "Severity held steady" and "Severity improved" are distinct strings and the bar carries the text value; recovery: the history row keeps the observed severity.
- **Mites expected to eat insects** - prevention: the release is offered from the disease card and labelled "Living control (disease)"; recovery: the comparison names the target disease.
- **A missing severity reading read as healthy** - prevention: an unpublished severity says "not available" and the release is blocked; recovery: "Scout field health" refreshes the reading.

## Emotional experience and pacing

- **Before:** concern - spots are spreading.
- **During:** careful, patient management with modest expectations.
- **After:** honest calm - stabilized is a result, not a failure.
- **Peak and ending:** the follow-up severity reading is the peak; the harvest-quality link is the ending. Remove hype - the mite must never be sold as a fungicide.

## Juice and feedback moments

- **Release confirm** (level 2): the active badge appears with the 28-day expiry date; reduced motion: instant badge; sound: none.
- **Severity follow-up** (level 2): the severity bar updates with an explicit steady/improved label; reduced motion: instant bar; sound: none.
- **Comparison with fungicide** (level 1): cost, duration, band and residue line up side by side; reduced motion: same table; sound: none.

## Open questions

- Will students accept a lower-efficacy living control, or always pick the fungicide?
- Does the disease-versus-pest distinction land without a tutorial sentence?
- Is a 28-day window right for a disease that moves slowly?

## Acceptance criteria

- [ ] A student can tell that predatory mites target gray leaf spot, a disease, and not insects.
- [ ] The efficacy band is shown as provisional and lower than the chemical alternative, with provenance.
- [ ] The total cost and 28-day expiry are visible before confirmation.
- [ ] Active releases and expired history are both inspectable.
- [ ] Cap, duplicate and cash errors are specific and non-destructive.
- [ ] The follow-up severity result distinguishes stable from improved.
- [ ] The release is linked to the harvest outcome in the journal.
- [ ] The dialog identifies gray leaf spot as a disease and never presents the mite as an insect predator.
- [ ] The lower provisional band and the 28-day expiry are visible beside the fungicide comparison before confirmation.
- [ ] A flat severity result is reported as "held steady", never as an improvement.
- [ ] A missing severity reading blocks the release with a visible reason and a scout action.
- [ ] At 360 px the disease card and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Disease-pressure modelling, suppression and harvest settlement are core-owned; the UI presents the provisional band and observed severity.
- Cash-only purchasing is a catalog limitation; a lot picker appears only when real beneficial lots exist.
