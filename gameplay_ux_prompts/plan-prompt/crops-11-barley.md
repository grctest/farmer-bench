# Barley (spring) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-11-barley.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the malting premium on the line: every pound of nitrogen is a lever that can make the crop worth more, or push it out of spec and turn a premium lot into feed.

## Goals

- Teach the two-market reality: malting pays more, but only if protein, moisture, germination and overall quality stay in spec.
- Make nitrogen a visible protein lever with an overshoot warning, not a hidden formula.
- Show Fusarium/DON as a malting-grade killer.
- Keep the 48 lb/bu test weight and the 15% severe-moisture gate honest through harvest, storage and sale.
- Reward the player who scouts heading weather and times the fungicide.

## Where it appears

- **Guided Farm:** the spring plan board, the protein gauge during grain fill, the heading spray card, the Harvest banner and the Market desk's malting/feed split.
- **Manual:** the Crop guide, the nitrogen planner, the Field drawer and the action palette for plant, fertilize, spray, harvest, store, sell and route to malting or feed.
- **AI cockpit:** a Barley job card with projected protein, DON risk and the model's malting-versus-feed reasoning.

## Core loop

1. **Notice.** The plan board offers barley, and the Field card shows the grain-fill stage with a projected protein band.
2. **Choose.** The player picks a well-drained field, sets a nitrogen rate, and decides whether to aim for malting.
3. **Confirm.** The nitrogen planner previews protein outcome and the malting risk; the planting dialog shows the window and cost.
4. **See.** Heading weather raises DON risk; the protein gauge moves toward the ceiling; the harvest panel shows moisture and germination risk.
5. **Do next.** The player harvests at 12.5–13%, stores cool and routes the lot to malting or feed with a clear grade reason.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the barley guide | Records → Crops → Barley | none | Window, two markets, protein explainer, storage band |
| Plan nitrogen | Field card → Fertilize | Product, rate, timing | Projected protein and malting-risk preview |
| Plant | Field card → Plant | Field, rate, depth | Work order queued with the Mar 20 – Apr 25 window |
| Scout heading | Field card → Scout | Field | Protein, DON risk, disease report |
| Fungicide at heading | Field card → Spray | Product, rate, timing | Fusarium suppression preview and PHI window |
| Harvest | Field card → Harvest | Header, combine, speed, moisture target | Moisture, germination and DON preview |
| Store | Storage tab → Bin | Bin, target moisture | Premium-loss risk over time |
| Sell or route | Market desk → Barley | Malting or feed channel, lot | Grade reason, premium and net check |
| Set the N rate | Nitrogen planner → Rate | Slider and number field bounded to the crop's N band, defaulted to the mid-point, with a split-timing option | Projected protein, malting risk and cost update live |
| Set harvest moisture target | Harvest panel → Moisture target | Slider bounded to the harvest band, defaulted to the malting storage band | Drying cost and germination risk for the chosen target appear beside it |

## Screens and panels

- **Barley crop guide.** A dual-market hero card: "Malting premium" beside "Feed floor", with the four malting gates (protein 9–12.5%, moisture ≤13.5%, germination ≥95%, cumulative quality ≥0.75) as a checklist.
- **Protein gauge.** A band chart with feed below, malting in the green, and overshoot above; the nitrogen rate is shown as the input that moves it.
- **Nitrogen planner.** Rate slider with a projected protein readout, a "too much N can cost you the premium" warning and a split-timing hint.
- **Heading spray card.** Weather-driven Fusarium risk, the spray window, cost and expected DON reduction.
- **Field card.** Stage timeline, nitrogen/water stress, disease pressure, projected protein and a DON risk chip.
- **Harvest panel.** Moisture, test weight (48 lb/bu), germination risk, a 15% severe gate and a drydown forecast.
- **Bin card.** Moisture, temperature, days held and a "premium at risk" meter.
- **Market desk.** Malting and feed channels side by side, with the grade reason and the CONTRACT fallback.
- **Empty state.** "No barley yet" offers a "grow for a premium" lesson.

## Feedback and consequences

- The protein gauge is visible from early grain fill and explains the N connection.
- Nitrogen overshoot shows the expected grade change and the dollar loss after commitment.
- DON risk rises with humid heading weather; a fungicide decision shows the expected benefit.
- Every lot shows why it graded malting or feed: protein, moisture, germination, quality or DON.
- Storage time shows the premium melting away in days and dollars.
- The nitrogen plan ends in a receipt: rate applied, projected protein band, cost and the round spent, with "Plan another field" beside "Done".
- The planner shows current state beside the lever - protein so far, N already applied, cash after - and the malting band is drawn as a band with its edges labelled, so an overshoot is visible before the rate is committed rather than only as a red gauge afterwards.

## Progression and unlocks

- Barley unlocks after the first small-grain harvest.
- The protein gauge and malting contract unlock with the malting lesson.
- The fungicide timing card unlocks with the disease lesson.
- Advanced players can run split N-rate trials across fields.

## Failure and recovery

- **Protein overshoot:** the gauge turns red before sale, with the feed fallback and the lesson for next year.
- **Wet harvest:** the panel shows drying cost and the germination risk.
- **DON rejection:** the reason, the feed-grade sale and the storage cleanup are shown together.
- **Low germination after storage:** the bin card shows the decline and the urgency to sell.
- **Header mismatch or untrafficable field:** rollback with no charge and a next valid action.

## Workers and automation

- The heading spray can be queued as a work order with a weather-dependent trigger; the trigger is previewed.
- Harvest shares the small-grain crew with wheat and oats.
- The AI cockpit can run a "malting or feed?" job on a lot.

## Accessibility and comfort

- The protein gauge has a numeric readout and a text description ("11.2%: inside the malting band").
- Grade explanations are sentences with all four gates listed.
- Charts have table alternatives and respect reduced motion.
- Units are always shown (%, lb/bu, ¢/bu).
- The protein gauge reads its state as words and a number ("11.2%: inside the malting band") and the N-rate slider is keyboard operable with the projected protein in a live region.
- At 360 px the gauge, the four-gate checklist and the market split stack to one column with no horizontal overflow, and sliders/steppers meet 44 px.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a small grain and can read a moisture band, a test weight and a channel price.
- **Likely misconception:** more nitrogen is always more profit. The protein gauge must show the malting band and the overshoot that drops a lot to feed.
- **First success:** set an N rate, see projected protein land inside 9–12.5%, and route a lot to malting with the grade reason shown.
- **Teaching order:** two markets, the four malting gates, N as the protein lever, DON and heading weather, harvest moisture, storage risk, channel routing.
- **Safe practice:** the nitrogen planner previews protein and malting risk before the rate is committed, and the feed channel is always a fallback.

## Usability risks

- **Pushing N until protein overshoots** - prevention: the gauge turns red and the planner warns "too much N can cost you the premium" before commitment; recovery: the feed fallback and next-year lesson are shown.
- **Ignoring humid heading weather** - prevention: the DON risk chip rises with the weather and the spray card shows expected benefit; recovery: a DON rejection explains the grade and storage cleanup.
- **Storing malting barley too long** - prevention: the bin card has a "premium at risk" meter in days and dollars; recovery: it recommends routing to malting before germination drops.
- **Expecting malting without all four gates** - prevention: the guide's checklist lists protein, moisture, germination and quality; recovery: the market desk names the failing gate.
- **The expected premium read as banked before the gates are checked** - prevention: the malting premium is shown as a potential with each failing gate marked, and the routing screen shows the feed price beside it; recovery: a feed grade explains which gate failed in a sentence.
- **A projected protein number read as settled** - prevention: the gauge labels projections as estimates until the lot is graded; recovery: the lot card shows the measured protein beside the projected band.
- **A missing germination test treated as passing** - prevention: an untested gate shows "not tested" rather than a green tick; recovery: the desk holds the malting route until the test is done and says so.

## Emotional experience and pacing

- **Before:** optimistic - barley looks like easy money next to corn.
- **During:** a precise, slightly tense juggle of N, heading weather and harvest timing.
- **After:** pride at a malting premium, or a fair explanation of why it went feed.
- **Peak and ending:** the protein gauge settling in the green band is the peak; the malting-or-feed routing is the ending. Remove the feeling that the premium is a lottery.

## Juice and feedback moments

- **Protein gauge moves** (level 1): the needle tracks the N rate against feed, malting and overshoot bands; reduced motion: numeric readout only; sound: none.
- **Malting lot accepted** (level 3): the grade stamp lands and the premium line fills; reduced motion: stamp and premium highlighted; sound: opt-in stamp thunk.
- **Premium-at-risk meter** (level 2): the storage meter drains in amber as days pass; reduced motion: static days and dollars; sound: none.

## Open questions

- Can a student feel the protein ceiling in one season, or does it need a split-field N trial?
- Is DON best taught as weather plus spray, or as a storage surprise?
- Does the four-gate checklist overwhelm, or does it make malting feel earned?

## Acceptance criteria

- [ ] A student can list the four malting gates after one season.
- [ ] The protein gauge visibly responds to the nitrogen rate before commitment.
- [ ] A DON event is explained and changes the lot's grade.
- [ ] Storage time visibly threatens the malting premium.
- [ ] Feed and malting channels show their grade reason and net price.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or lot id appears on a player surface; grades read as words ("feed: protein 13.1% above the malting band").
- [ ] The N rate is bounded, unit-labelled (lb/ac) and defaulted, and the protein outcome is marked as an estimate until graded.
- [ ] The planner shows current protein, N applied and cash after beside the rate, and the N plan ends in a receipt.
- [ ] The malting route is disabled with a visible reason when a gate fails or a test is missing ("not tested", never a pass).
- [ ] The gauge and checklist are axe-clean, keyboard complete, and fit 360 px with 44 px controls.
- [ ] A test names the behaviour: raising N past the band shows the overshoot warning and the feed fallback before commitment.

## Core dependencies (out of scope)

- The nitrogen-to-protein conversion and malting grade model.
- Fusarium/DON disease pressure and the 48 lb/bu grain profile.
- The storage and spoilage model.
- Malting and feed market pricing.
