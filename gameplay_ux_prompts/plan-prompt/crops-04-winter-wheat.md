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

## Acceptance criteria

- [ ] A student understands before planting that winter wheat harvests in the next year.
- [ ] The year-boundary recap shows the growing field, its cost so far and its expected harvest.
- [ ] The Field card survives the boundary with its stand, stage and history intact.
- [ ] Vernalization appears as a progress meter with a plain-language explanation of failure.
- [ ] The Feekes 10.5.1 spray window is discoverable and its effect on Fusarium/DON is explained.
- [ ] Straw and grain appear as separate lots and separate ledger lines.
- [ ] A wet harvest shows sprout damage and DON as grade and dollar effects.
- [ ] Every irreversible action has a preview and a confirmation.

## Core dependencies (out of scope)

- The vernalization gating and cross-year stand persistence in the engine.
- The `year_offset` harvest scheduling and Day-365 save semantics.
- The Fusarium/DON disease model and straw byproduct registration.
- The grain-handling profile and market pricing.
