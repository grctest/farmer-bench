# TMR ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-10-tmr-ration.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the herd card already publishes a real ration readout (completeness, named missing components, the 7-day switch clock, feed cover, mixer calibration) and the engine prices incomplete rations, but TMR mixing has no guided action or component builder, the expected-versus-actual response card does not exist, and the switch penalty is shown only after the ration has already changed.

## What the prompt asks for

- Let the player buy or mix a ration whose components are visible, not a mystery bag.
- Show ration completeness against the species' needs, naming any missing component specifically.
- Show expected gain and milk response before feeding, and compare it with what actually happened after.
- Make ration switches costly for the published transition days, and prevent relabelling from dodging the penalty.
- Keep the feed lot, consumption and cost honest across the tick and the year boundary.
- Guided Farm: a `Feed` card on the herd group, a `Ration incomplete` chip, a `Mix TMR` action in the feed barn, and a milk or gain response card.
- Manual: `Buy feed` / `Mix ration` / `Feed herd`, a ration builder with component rows, and feed inventory.
- AI cockpit: a nutrition trace with components, completeness, expected and actual performance.
- Feedback: pre-feed completeness, cost per head per day, expected response and switch-penalty dates; one expense and one lot per purchase; the lot consumed once; the night's actual compared with the expectation.
- Warnings: incomplete ration, switch penalty active, lot reserved for another group.
- Failure states: missing component, no storage, no cash, penalty window, consumed lot - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ration card with completeness and missing items | yes | yes | no | Badge `Complete`/`Ration incomplete`, percent, progress bar and `Missing: ...` (`animals-desk.tsx:506-543`) from the observation (`herd-plan.ts:1502-1553`, `observe.ts:1531-1560`) |
| Components visible | partial | partial | no | `Components: ...` row in the line table (`herd-plan.ts:1557-1568`); no per-component shares, amounts or sources |
| Mix TMR action | no | partial | no | The `mix_tmr` tool requires hay, silage, grain and mineral lots and a TMR wagon (`inputs.ts:610-960`), but it has no action catalog entry; only its product categories are mapped (`action-fields.ts:1334`) |
| Ration builder with component rows | no | no | no | The expert form is raw lot-id and kg arguments (`inputs.ts:620-660`); no rows, steppers or on-hand readout |
| Buy TMR / feed inventory | yes | yes | no | Generic feed product rows (`shop-dialog.tsx:541-575`, `feed.json:101-115`); feed cover and value in the ration readout (`herd-plan.ts:1600-1615`) |
| Feed herd | yes | yes | no | `Feed a herd` action targets a herd (`action-catalog.ts:388-396`); button on the ration card (`animals-desk.tsx:479-494, 558-560`) |
| Switch-penalty warning before the switch | no | no | no | The banner appears only after the change, with days left and settle day (`animals-desk.tsx:544-558`); the 7-day clock is engine-side (`livestock-ration.ts:453-470`) |
| Expected versus actual response | no | no | no | The card shows output multiplier and feed days (`herd-plan.ts:1570-1615`); milk shows only fat/protein from the last test (`herd-plan.ts:1225-1253`) |
| Cost per head per day | partial | partial | no | Feed value per kg and feed days (`herd-plan.ts:1608-1615`); no per-head-per-day line |
| Bunk and mixer context | yes | yes | no | `Mixer calibration` and `Bunk cm/head` rows (`herd-plan.ts:1589-1598, 1622-1627`) |
| AI nutrition trace | no | no | partial | The cockpit is a job runner (`AIScreen.tsx:895`); the trace names tool calls only (`decision-trace-panel.tsx:40-160`) |

Legend: yes = the flow exists end to end in that mode; partial = some evidence or a generic form exists but the flow is incomplete; no = not present.

## Gaps

- `mix_tmr` exists only as an expert tool with raw lot-id fields (`inputs.ts:610-960`); there is no guided `Mix TMR` action in the catalog, so the feed barn has no mixing entry point.
- The ration card reads a persisted ration; it cannot build one. Component shares, on-hand amounts, sources and the species requirement default are not shown (`herd-plan.ts:1556-1601`).
- No expected milk or gain line before feeding and no response card after: the engine has a milk response curve (`livestock-breeding.ts:195`) but the observation publishes no expected-versus-actual pair.
- The switch penalty is retrospective: the banner appears after the ration changed (`animals-desk.tsx:544-558`); the feed form's `transitionDays` argument (`registry-livestock.ts:686-694`) is a raw number with no dates, cost or postpone.
- The completeness display is a linear progress bar, not the ring plus missing chips the prompt describes (`animals-desk.tsx:531-536`).
- The ration id is printed raw in the card header (`animals-desk.tsx:519-521`), and feed lots appear by id in the expert form.
- No per-head-per-day cost line; the player sees $/kg and days of cover, not the daily bill.
- No empty-state action beyond `Feed herd`: `No ration recorded yet` does not offer `Buy TMR` or `Mix one` (`animals-desk.tsx:495-505`).
- No saved ration per group, no substitution comparison, and no `Herd nutrition` badge.
- No tutorial covers rations; objectives stop at feed as a generic tend action (`tutorial.ts:100-172`).
- The AI trace has no components, completeness, expected or actual performance (`decision-trace-panel.tsx:40-160`).

## Proposed UX

- Add a `Mix TMR` guided action in the feed barn that opens a ration builder: one row per required component (hay, silage, grain, mineral) with the on-hand amount from storage, a bounded kg stepper defaulted to the species share, the source lot by name, and a completeness ring that fills live.
- A missing component row says `none in storage` with the buy price beside it and a `Buy` shortcut - never a silent zero (`livestock-ration.ts:182-304` names missing components).
- Put a switch-penalty banner on the builder before confirm: `Changing ration - production dips for 7 days (Day 120-127)` with `Postpone` and the cost in plain words (`livestock-ration.ts:453-470`).
- In the preview, show `Completeness 80%, expected +1.2 L/head/day (estimate), cost $3.40/head/day` together, with the output multiplier if the ration is incomplete.
- After the night, add a response card to the herd: expected versus actual milk or gain as a delta sentence plus a small chart, and the suspected component only when the evidence names one - otherwise say `gap unexplained yet`.
- Split the empty state into two buttons: `Buy TMR` and `Mix a ration`.
- Show the ration by name and completeness, not the raw id (`animals-desk.tsx:519-521`); keep the id in a details disclosure for advanced players.
- Feed-lot picker rows show quantity, age, cost and `Feed`, with consumed lots leaving the list.
- Add a `Herd nutrition` objective and a three-step tutorial: read the ration card, fix an incomplete ration, read the response card.
- In the AI cockpit, add components, completeness and expected performance to the feed trace row from the tool arguments.

## Data and server needs

- `ration` already carries completeness, missing, components, output multiplier, switch clock, feed days, $/kg, mixer calibration and bunk (`observe.ts:1531-1560`); the response card needs expected milk/gain and last night's actual, which the observation does not publish.
- Component on-hand amounts and prices from the feed inventory lots for the builder defaults.
- A preview for `mix_tmr` and `manage_livestock action=feed` returning completeness, cost per head and switch penalty before commit.
- The `transitionDays` effect on the switch clock (`registry-livestock.ts:686-694`, `livestock-ration.ts:453-470`).
- A saved ration per group if the player can repeat it.

## Accessibility

- Completeness stays a percentage plus the missing-component names, never colour alone (`animals-desk.tsx:536-543`).
- Costs show the unit - `$/head/day` and `$/group/day` - in every row.
- The response chart has a text equivalent and a delta in the herd's unit (L or kg).
- The component rows are a keyboard-navigable table with headers; the kg steppers keep 44 px targets.
- Reduced motion: the ring and bars update instantly.
- At 360 px the ration card, stacked component rows and response card fit one column with no horizontal overflow; axe is clean with the builder open.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd group eats feed and that milk or gain responds to the diet.
- **Likely misconception:** any feed fills the herd. The completeness ring and named missing components must show a ration as a recipe with required parts.
- **First success:** add the missing mineral, watch the ring fill and the expected milk line rise before feeding.
- **Teaching order:** read a ration card, fix an incomplete ration, preview cost and response, feed, read the response card.
- **Safe practice:** mix and preview in the feed barn without feeding until the ration is complete.

## Usability risks

- **Feeding an incomplete ration** - prevention: missing components are named before feeding and the output multiplier is shown; recovery: the error offers the component picker and keeps the ration.
- **Switching rations without noticing the dip** - prevention: the banner shows the seven days and dates before confirmation; recovery: `Postpone` stays offered until the window passes.
- **Comparing expected with actual too casually** - prevention: the response card puts them together with a gap sentence; recovery: the gap names a suspected component so the next mix can change.
- **A missing component read as zero-cost** - prevention: `none in storage` with the buy price beside the row; recovery: the row offers the shop or a substitute.
- **Trust risk: a feed lot already consumed being fed again** - prevention: consumed lots leave the picker and the herd card shows the last feeding; recovery: the refusal names the herd and the day.

## Emotional experience and pacing

- **Before:** the herd is lowing and the milk line dipped.
- **During:** hands-on mixing - a recipe coming together with a visible ring.
- **After:** the evening tank either vindicates the mix or teaches what the gap means.
- **Peak and ending:** the response card is the ending; the wagon running is the working peak.
- **Feeling to remove:** the sense that the ration is a mystery bag.

## Juice and feedback moments

- **Completeness ring fills** (level 1): the missing item clears and the expected line updates; reduced motion: instant ring; sound: none.
- **Feeding runs** (level 2): the lot is consumed and the herd card shows the ration and day count; reduced motion: instant values; sound: none.
- **Switch penalty banner** (level 1): the dates and postpone option are visible; reduced motion: same; sound: none.
- **Response card** (level 2): expected and actual draw together with a plain delta; reduced motion: final chart and sentence; sound: none.

## Open questions

- Should the response card blame a component, or only describe the gap until evidence is stronger?
- Is the switch penalty best shown in days, in litres, or in dollars?
- How much of a ration should a student save and repeat before it feels like a spreadsheet?

## Acceptance criteria

- [ ] A student can explain what makes a ration complete and fix one that is not.
- [ ] Missing components are named before feeding, not discovered after.
- [ ] Expected and actual performance are shown together with a plain explanation of gaps.
- [ ] A ration switch shows the transition penalty and its dates before it is confirmed.
- [ ] Feed lots are consumed once and cost posts once.
- [ ] Rejections leave the ration and the lot intact.
- [ ] No raw tool name, JSON or lot id appears on the feed surface; rations, components and lots are chosen by name with quantity and cost.
- [ ] Component amounts are bounded, unit-labelled and defaulted from the species requirement, and expected performance is labelled an estimate.
- [ ] The preview shows completeness, cost per head, expected response and switch-penalty dates together, and feeding ends in a receipt.
- [ ] A component with no stock shows `none in storage` plus its price, never a zero amount; a test names that.
- [ ] At 360 px the builder has no horizontal overflow, targets are 44 px, and axe is clean with it open.

## Core dependencies (out of scope)

- The species ration requirements, component list, completeness evaluation, gain and milk response and the switch penalty are engine-owned (`livestock-ration.ts`, `livestock-husbandry.ts`).
- Feed storage capacity and lot identity are engine state.
- Whether an incomplete ration is refused or merely priced lower is an engine rule; the UI must show which happens and why.
