# Winter wheat - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-04-winter-wheat.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the patience of a winter crop: sowing in autumn, watching the field go quiet under snow, then bringing the combine in the following summer and finally understanding why the game kept that field on the books for a whole extra year.

## Goals

- Teach the two things that make winter wheat special: it must overwinter to vernalize, and its harvest belongs to the *next* year.
- Make the long commitment visible and safe to manage: the player always knows what is in the ground, what it has cost so far and when it will pay back.
- Turn the Day-365 boundary into a clear, non-scary transition with a carry-over recap rather than a silent reset.
- Show the Fusarium spray window at heading as a real, timed decision.
- Give the straw byproduct its own visible lot instead of letting it vanish.

## Where it appears

- **Guided Farm:** the autumn plan board ("Winter wheat: plants now, harvests next summer"), the Field card through dormancy, the year-boundary recap card and the summer harvest banner.
- **Manual:** the Crop guide, the vernalization panel, the Feekes growth-stage strip, the Field drawer and the action palette for plant, top-dress, spray, harvest, store and sell.
- **AI cockpit:** a Winter Wheat job card that spans two years, with vernalization progress, the Fusarium window and the model's cross-year reasoning in plain language.

## Core loop

1. **Notice.** In late summer the plan board offers winter wheat as a field-filler after an early crop, with a note that it will occupy the field through the year boundary.
2. **Choose.** The player picks a field that drains well and has good autumn establishment, a variety and a nitrogen split plan.
3. **Confirm.** The planting dialog shows the autumn window, the two-year commitment, the expected harvest window next summer and the cash flow split across two years.
4. **See.** The stand emerges, goes dormant, accumulates vernalization hours through winter, and the Field card clearly says "Still growing next year".
5. **Do next.** The player top-dresses in spring, times the Feekes 10.5.1 fungicide, harvests next summer, manages straw and grain separately, and stores and sells.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the wheat guide | Records → Crops → Winter wheat | none | Window, vernalization explainer, two-year note, straw note |
| Plant in autumn | Field card → Plant | Field, variety, population, depth | Work order queued with the Aug 25 – Oct 5 window |
| Check vernalization | Field card → Growth | none | Cold-hours progress and a plain "will it flower?" status |
| Spring top-dress | Field card → Fertilize | Product, rate, timing | Split-N preview against the uptake curve |
| Time the Fusarium spray | Field card → Spray | Product, rate | Feekes 10.5.1 window and expected suppression |
| Harvest next summer | Field card → Harvest | Header, combine, speed, moisture target | Moisture and sprout-damage preview |
| Handle straw | Harvest result → Straw lot | Bale or leave, channel | Separate straw lot with its own quantity and sale |
| Store and sell | Storage tab / Market desk | Bin, lot, channel | Grade, DON and settlement preview |
| Set the N split | Planting dialog → Nitrogen plan | Autumn/spring split with a total rate bounded to the crop's band and a default split | Review shows each top-dress amount, its date window and its cost |
| Choose the harvest moisture target | Harvest panel → Moisture target | Slider bounded to the harvest band, defaulted to the market band | The dockage or drying cost for the chosen target appears beside the slider |

## Screens and panels

- **Two-year commitment banner.** On the Field card and the planting dialog: "Planted this autumn, harvested next July. Costs now, revenue next year." A compact cash-flow strip shows the split.
- **Vernalization panel.** A simple cold-hours meter with three states (needs more cold, satisfied, at risk after a warm winter) and a plain explanation of what happens if it is not met.
- **Feekes growth strip.** Named stages from emergence through tillering, dormancy, stem elongation, boot, heading, anthesis and grain fill, with the spray window highlighted at heading.
- **Year-boundary recap card.** When the season rolls over, a modal or inbox card lists winter wheat still growing, its accumulated cost, expected harvest window and what happens next; the player dismisses it and the field stays on the map.
- **Field card.** Dormant-state art and copy, winterkill/frost-heave risk, vernalization progress, spring stress chips and harvest readiness.
- **Harvest panel.** Moisture against the 18–23% band, a 16% severe gate, a sprout-damage warning in a wet year, and the straw toggle.
- **Straw lot card.** Quantity, channel and price, clearly separate from the grain lot.
- **Market desk.** Grain channels with DON/protein/test-weight notes.

## Feedback and consequences

- Before planting: the player sees that the harvest lands in the next year and that cash out and cash in fall in different years.
- At the boundary: the recap card counts the field as an asset, not a loss, and the farm ledger shows the carried cost.
- If vernalization is not met: the field card explains the failure in plant terms ("the stand never got enough winter cold to head") and offers the salvage options.
- At harvest: sprout damage, moisture and DON are shown as grade effects with dollars attached.
- Straw income is never double-counted with grain; the two lots show separately in the ledger.
- The planting dialog ends in a receipt that repeats the two-year cash-flow split: spent this autumn, expected next summer, plus the round, and "Plant another field" beside "Done".
- The deal block before Review shows the total cash out this year against expected harvest cash next year, with the year boundary named, so the two-year commitment is visible before the seed is bought.

## Progression and unlocks

- Winter wheat appears once the player has completed one full summer crop year, framed as "a crop that spans two years".
- The vernalization lesson and the Feekes guide unlock at first planting.
- Straw marketing unlocks after the first wheat harvest.
- Advanced players can compare a winter wheat year against a cover crop on the same ground.

## Failure and recovery

- **Warm winter:** the vernalization meter warns early, then explains a poor heading and offers the options (salvage forage, terminate, or hope for a cold snap).
- **Late planting:** the card shows reduced autumn tillering and winter survival and suggests the next best field.
- **Day-365 confusion:** the recap card and the "carried into next year" tag prevent the player from thinking the crop was lost.
- **Sprout-damaged or low-DON lot:** the lot card shows the grade, the discount and the feed diversion.
- **Machine mismatch or wet grain:** standard rollback and recovery.

## Workers and automation

- The player can set a spring reminder for top-dress and the heading spray; automation cards show exactly what will be triggered.
- The harvest crew is shared with the summer crops; the scheduler shows conflicts.
- The AI cockpit can run a "winter wheat carry-over" job that summarizes cost-to-date and expected harvest timing.

## Accessibility and comfort

- The two-year timeline has a text summary and a table alternative.
- The vernalization meter uses a label and a number, not only a color.
- Year-boundary recaps are announced to screen readers and can be revisited from the journal.
- Dormant-state visuals respect reduced motion and remain readable in high contrast.
- The year-boundary recap card is a proper dialog: focus moves into it, Escape or "Keep farming" dismisses it, focus returns to where the player was, and the same content stays reachable from the journal afterwards.
- The vernalization meter and the Feekes strip announce stage name plus number ("Feekes 10.5.1, heading") and fit 360 px as a stacked list, with no horizontal scroll and 44 px stage targets.

## Player mental model and learnability

- **Prerequisites:** the student has finished one summer crop year, knows a season boundary exists, and can read a growth-stage strip.
- **Likely misconception:** the crop is lost at Day 365. The year-boundary recap card must count the field as an asset with its carried cost and harvest window.
- **First success:** plant in the Aug 25 – Oct 5 window, watch the vernalization meter fill through winter, and bring the field through the boundary intact.
- **Teaching order:** the two-year commitment, autumn planting, dormancy and vernalization, spring top-dress, the Feekes 10.5.1 spray, harvest, straw, DON.
- **Safe practice:** the two-year cash-flow strip and the recap card rehearse the boundary before it happens, and field history stays inspectable all winter.

## Usability risks

- **Thinking the field vanished at the year boundary** - prevention: the "Still growing next year" tag and carried-cost line stay on the Field card; recovery: the recap card is revisitable from the journal.
- **Missing the heading spray window** - prevention: the Feekes strip highlights 10.5.1 and a spring reminder can be set; recovery: a Fusarium/DON explanation shows what the miss cost.
- **Confusing straw and grain income** - prevention: the straw toggle sits in the harvest panel and the lots stay separate; recovery: the ledger shows two lines, never one blended number.
- **Trusting a warm winter** - prevention: the vernalization meter warns early with three plain states; recovery: it explains poor heading and offers salvage forage, terminate or wait for a cold snap.
- **The recap card trapping the player at the boundary** - prevention: it has a visible dismiss, Escape works and focus returns; recovery: the journal keeps a copy so nothing is lost if it is dismissed unread.
- **The two-year cash flow read as this year's loss** - prevention: the commitment banner shows "costs now, revenue next year" with the year named on each side; recovery: the ledger's carried-cost line explains where the money sits until harvest.

## Emotional experience and pacing

- **Before:** the long-game curiosity of sowing into next year.
- **During:** patience - a quiet dormant field, then a compressed spring of decisions.
- **After:** payoff or an honest lesson, with the boundary feeling like a milestone rather than a reset.
- **Peak and ending:** the summer harvest after a full year on the books is the peak; the next boundary's recap card is the ending. Remove anxiety about the Day-365 transition.

## Juice and feedback moments

- **Year-boundary recap** (level 3): the card sweeps through the field's carried cost and expected harvest, then dismisses to the field still on the map; reduced motion: static recap with the field highlighted; sound: opt-in page turn.
- **Vernalization meter** (level 1): cold hours tick up through winter with a state label; reduced motion: the same numbers; sound: none.
- **Heading spray window** (level 2): the Feekes strip pulses at 10.5.1 with the suppression estimate; reduced motion: a static marker; sound: none.

## Open questions

- Does the two-year cash-flow strip make the commitment clearer, or add a second thing to read at planting?
- Is a warm-winter failure best framed as salvage, or should the player be allowed to gamble on a cold snap by default?
- How much DON detail is useful before a wet year actually happens?

## Acceptance criteria

- [ ] A student understands before planting that winter wheat harvests in the next year.
- [ ] The year-boundary recap shows the growing field, its cost so far and its expected harvest.
- [ ] The Field card survives the boundary with its stand, stage and history intact.
- [ ] Vernalization appears as a progress meter with a plain-language explanation of failure.
- [ ] The Feekes 10.5.1 spray window is discoverable and its effect on Fusarium/DON is explained.
- [ ] Straw and grain appear as separate lots and separate ledger lines.
- [ ] A wet harvest shows sprout damage and DON as grade and dollar effects.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] The planting dialog shows the two-year cash-flow split with both years named, and ends in a receipt that repeats it; no raw tool name or id appears on any wheat surface.
- [ ] The N split is bounded and defaulted, and each top-dress amount is unit-labelled (lb/ac) with its date window.
- [ ] The boundary recap is escapable, returns focus, and a missing vernalization or DON value reads "not published", never zero.
- [ ] The vernalization meter and Feekes strip pair colour with stage text and a number, are axe-clean, and stack without overflow at 360 px.
- [ ] A test names the behaviour: a field planted in autumn survives the boundary with its carried cost and harvest window shown in the recap.

## Core dependencies (out of scope)

- The vernalization gating and cross-year stand persistence in the engine.
- The `year_offset` harvest scheduling and Day-365 save semantics.
- The Fusarium/DON disease model and straw byproduct registration.
- The grain-handling profile and market pricing.
