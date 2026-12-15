# Ration and feed efficiency - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/49-ration-fcr-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd Feed tab already shows ration completeness with the missing components named, an active switch-penalty countdown, ration lines, feed and water reserve meters with an estimate badge, and mineral safety with withdrawal and sale gate, while Manual offers the feed and mix_tmr forms; but there is no TMR mixer builder, no bunk gauge, no delivery preview with lots consumed and switch penalty, no growth curve, no FCR or margin, no water panel and no hazard state beyond minerals.

## What the prompt asks for

- Read the herd: phase, weight, condition, feed and water cover, reserve days, winter ration and the next feeding action.
- Build the mix: acquire feed lots, mix a TMR from at least two lots, and set phase, quantity, transition days and bunk space with the cost in view.
- Adjust for weather: size water for the heat, handle frozen troughs and repair a failed water system.
- Deliver discipline: feed integer kilograms from a real lot, watch allocation across the herd, hunger and thirst tiers, sorting waste and the switch penalty.
- Follow growth: compare the growth curve with persisted weight and condition after the herd tick.
- Catch hazards: moldy feed, mineral deficiency, copper toxicity, treatment and withdrawal.
- Judge the margin: reconcile feed, loss, treatment, mortality and sale value across a season and a second cycle.
- Screens: Cattle card and Feed Desk with Herd, Mix, Water, Deliver, Growth, Hazards and History tabs; bunk gauge; feed-lot shelf; suggestion cards; journal and inbox.
- Feedback: kg, lots consumed, cost, transition effect and expected gain before commitment; bunk and reserve gauges, weight and condition, journal and cash after; warnings for reserve below 3 days, short bunk, heat stress, frozen water, mold risk, mineral deficiency, copper toxicity and withdrawal.
- Never hide which lot was consumed, the switch penalty, whether a hazard was assessed for this ingredient, or the difference between projected and settled weight.
- In-dialog receipt for every feed, mix and water repair, with a "Feed another"; the deal block and receipt repeat the same numbers.
- Accessibility: full keyboard path, no colour-only hazard or adequacy, units everywhere, chart text summaries and table toggles, reduced motion, 8th-grade copy, 360 px stacking, and a bunk gauge accessible name carrying its number and word.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd read: phase, weight, condition, reserves, next action | partial | partial | no | Condition gauge (`animals-desk.tsx:565-592`); reserve meters with Estimate/Reported badge (`:424-461`); batch finish rows (`:1240-1285`); Feed herd button (`:479-494`) |
| Mix a TMR from lots with shares and adequacy | no | partial | no | `mix_tmr` is a schema field mapping (`action-fields.ts:1285`); no builder, share total or adequacy meter in the UI |
| Water sizing, frozen troughs, repair | partial | partial | no | Water reserve meter only (`animals-desk.tsx:424-461`; `herdReserveMeters` at `herd-plan.ts:497-546`); no trough flow, temperature, frozen fraction or repair on the feed surface |
| Feed delivery: kg, lot, transition, bunk, switch penalty | partial | partial | no | Ration switch countdown with days left and health penalty (`animals-desk.tsx:544-556`); feed action (`action-catalog.ts:388-395`); no lots-consumed preview or bunk score |
| Growth curve: projected versus persisted | partial | partial | no | Average weight row (`animals-desk.tsx:1243-1245`); grade forecast and finish curve explicitly not published (`:1279-1282`) |
| Hazards: mold, mineral deficiency, copper, withdrawal | partial | partial | no | Mineral safety with copper band, dose, toxic threshold, margin, deficiency flags, withdrawal and sale gate (`animals-desk.tsx:704-860`); no mold or "not assessed" state |
| FCR / margin over a season and a second cycle | no | no | no | No feed-to-gain aggregation anywhere; `season-recap.ts` has no feed efficiency section |
| Feed Desk with seven tabs | no | no | no | Feeding is one tab per herd (`animals-desk.tsx:1952-1966`), not a desk with Herd, Mix, Water, Deliver, Growth, Hazards and History |
| Delivery preview and receipt | no | no | no | The feed action is a generic form (`action-catalog.ts:388-395`); no receipt repeats kg, lots, bunk adequacy, switch penalty and cost |
| Feed suggestions | partial | partial | no | Generic "Feed a herd" card (`suggestions.ts:147-153`); nothing for a short bunk, heat stress or a hazard |
| Empty state | yes | yes | no | "No ration recorded yet. Feed this herd or mix a TMR to record one." (`animals-desk.tsx:499-501`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Feed Desk. Feeding is a tab on one herd (`animals-desk.tsx:1952-1966`) plus a generic action; there is no screen with Herd, Mix, Water, Deliver, Growth, Hazards and History.
- No TMR builder. `mix_tmr` is only a field mapping (`action-fields.ts:1285`), so component lot pickers, bounded shares that total 100%, the remainder and the default split from the current ration are never laid out.
- No bunk gauge or sorting readout. The feed tab shows reserves and ration completeness, but no bunk score, intake discount, refusal or waste.
- The switch penalty is a warning only (`animals-desk.tsx:544-556`); the delivery preview does not show transition days, the expected gain dip or the lots consumed.
- No growth curve. The batch panel shows average weight and market readiness (`animals-desk.tsx:1240-1285`) and states the grade forecast and finish curve are not published (`:1279-1282`); projected and persisted weight are not visually distinguished.
- No FCR or margin: nothing shows kg fed versus kg gained, feed cost per unit of gain, or a cycle close-out.
- Hazards are minerals only. `MineralsPanel` covers copper and deficiency flags (`animals-desk.tsx:704-860`), but mold risk has no state and "not assessed" is not distinguished from "clear".
- Water is a reserve meter (`animals-desk.tsx:424-461`); there is no trough count, flow, temperature, frozen fraction or repair action.
- No feed receipt: the action is a generic form (`action-catalog.ts:388-395`) and nothing repeats the delivered kg, lots, bunk adequacy, switch penalty and cost.
- No feed suggestion for a short bunk, heat stress or a hazard; the card is generic (`suggestions.ts:147-153`).

## Proposed UX

- **Feed Desk (from the Cattle card)** with seven tabs - Herd, Mix, Water, Deliver, Growth, Hazards, History - and a persistent header: phase, average weight, condition, feed reserve days, water reserve, bunk score, heat index, withdrawal chip.
- **Herd tab:** the phase need card (energy, protein, fibre), condition trend, hunger and thirst tiers, and a plain "what the herd needs today" line.
- **Mix tab:** a ration builder with available lots, component shares as bounded percentages that must total 100% with the remainder shown, an adequacy meter and a missing-component warning; the TMR lot appears on the shelf with its cost.
- **Deliver tab:** kilograms as a bounded whole number from 0 to what the lots hold, defaulted from phase need and bunk space; the lot it will draw from; bunk cm/head bounded by measured space; transition days bounded 0-21. The preview puts kg, lots consumed, cost, bunk discount, switch penalty and expected gain side by side.
- **Growth tab:** the growth curve with the persisted point, phase bands and a projected finish that is explicitly an estimate; the persisted weight replaces the projection after the herd tick.
- **Hazards tab:** mold risk, mineral deficiency, copper toxicity, treatment records and withdrawal, each with a three-state chip - clear, hazard or not assessed - and the lot's ingredients behind it.
- **Water tab:** trough count, flow, temperature, frozen fraction and repair actions for a failed system.
- **History tab:** every feed, switch, water event and treatment as a filterable table.
- **Receipt:** every feed, mix and water repair ends on a receipt with the lots consumed, kg, bunk adequacy, switch penalty, cost and herd response, plus "Feed another".
- **Primary flow:** buy -> mix -> feed -> water -> read growth -> manage a transition -> handle a hazard.
- **Empty state:** "No feed on hand. Buy an ingredient lot and mix a TMR before the herd can be fed."

## Data and server needs

- Project a feed-desk view per herd: phase needs (energy, protein, fibre), intake, bunk score, water state, hazard states, transition clock and growth persisted versus projected.
- Expose the mix preview (component lots, shares, total %, cost, adequacy, missing components); `mix_tmr` already maps its fields (`action-fields.ts:1285`).
- Expose the feed preview (kg, lots consumed, cost, bunk discount, switch-penalty days, expected gain); the switch clock is already read (`herd-plan.ts:1474-1556`).
- Expose hazard assessment as three explicit states with the ingredient list per lot; a blank must never read as safe.
- Expose water trough count, flow, temperature, frozen fraction and repair state, or an honest "not measured".
- Add a cycle aggregation of kg fed, kg gained, feed cost, treatment, mortality and sale value for the close-out and a second cycle.
- If the engine cannot produce a herd-level FCR or margin, the close-out must show an unavailable line instead of a UI estimate.

## Accessibility

- Keyboard path: map -> Feed Desk -> tab -> dialog -> confirm; focus is trapped and restored.
- No colour-only hazard or adequacy: each has a number, an icon and a word.
- Units everywhere: kg, cm/head, L/min, days reserve, MJ, % CP, ppm copper.
- The growth curve, condition trend and intake chart have text summaries and table toggles.
- Reduced motion removes the bunk fill animation; the numbers are final. Sound is opt-in.
- 8th-grade copy; TMR, FCR, bunk, phase, transition, copper toxicity and withdrawal are explained on first use (TMR already at `glossary.ts:223`).
- At 360 px the ration builder, bunk gauge and delivery preview stack without horizontal overflow, sliders and steppers keep 44 px targets, and axe reports no serious/critical violations with the feed dialog open.
- The bunk gauge's accessible name carries its number and word ("bunk 92%, good"), not a colour fill alone.

## Player mental model and learnability

- **Prerequisites:** animals need energy, protein, fibre, minerals and water; a mix must be complete; sudden changes upset the rumen; a herd eats what the bunk allows.
- **Likely misconception:** a cheaper ration is always more efficient, and the herd eats everything delivered. The delivery preview must show the bunk intake discount and the switch penalty, and the growth tab must show the response flattening.
- **First success:** mixing a complete TMR and seeing the herd hold condition through a week.
- **Teaching order:** buy -> mix -> feed -> water -> read growth -> manage a transition -> handle a hazard.
- **Safe practice:** practice mode with a forgiving pen; a ration can be previewed without feeding; a switch is warned before it is confirmed.

## Usability risks

- **A switch is made without the penalty** - prevention: the switch dialog shows transition days and the expected gain dip; recovery: the history marks the switch and the recovery.
- **A delivered ration is assumed eaten** - prevention: the bunk score shows sorting and refusal; recovery: reduce quantity or raise frequency.
- **Heat is ignored** - prevention: the heat index and adjusted intake sit on the header; recovery: shade, water and a cooler feeding time.
- **A hazard is assumed safe because nothing is shown** - prevention: the hazard chip distinguishes clear, hazard and not assessed; recovery: the lot card lists the ingredients and the assessment.
- **Trust risk: the projected finish weight looks settled** - prevention: the growth chip marks the projection as an estimate; recovery: the persisted weight after the tick.
- **A component is disabled with no visible reason** - prevention: the row stays listed with "no stock - order more" or "not assessed for mold"; recovery: the shelf links to buy or assess.

## Emotional experience and pacing

- **Before:** analytical appetite - the herd as a puzzle with a feed bill.
- **During:** small, frequent adjustments; a hot week or a short bunk creates urgency.
- **After:** satisfaction when reserves hold and the margin improves; a lesson when a switch costs gain.
- **Peak and ending:** the first phase change that visibly improves FCR is the peak; the cycle close-out is the ending, showing kg fed, kg gained and the margin. Remove fiddliness - the common feed should be one action, not ten.

## Juice and feedback moments

- **Feeding** (level 2): the bunk gauge fills and the reserve days settle; reduced motion: final numbers; sound: a soft auger, opt-in.
- **Phase transition complete** (level 2): the phase chip flips and the gain band updates; reduced motion: static chip; sound: none.
- **Water repaired** (level 1): the trough chip returns to normal; reduced motion: static chip; sound: a short water gurgle, opt-in.
- **Cycle close-out** (level 3, milestone): the fed-versus-gained summary appears with the margin; reduced motion: static summary; sound: one warm chime, opt-in.

## Open questions

- How much ration chemistry can a student hold - component percentages or a "balanced / short protein" verdict?
- Is the bunk a per-pen number or a visual scene?
- Should the player ever see FCR as a single number, and does it teach or mislead?
- How do we make a quiet efficiency gain feel as rewarding as a calf being born?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Feeding shows the lots consumed, kilograms, bunk adequacy and a switch penalty when relevant.
- [ ] An incomplete ration is refused with the missing component named.
- [ ] Water shortfall or freezing is visible with its effect on intake.
- [ ] A hazard is shown as clear, hazard or not assessed - never a blank that reads as safe.
- [ ] Copper toxicity and treatment withdrawal persist and block the relevant outcomes.
- [ ] The growth curve distinguishes projected from persisted weight.
- [ ] A second feeding cycle reconciles feed cost and gain.
- [ ] Lots, phases and mineral mixes are pickers; no raw lot id or tool name appears on the Feed Desk.
- [ ] kg, shares, transition days and bunk space are bounded and unit-labelled, with defaults taken from the herd state.
- [ ] The delivery preview shows lots consumed, bunk discount, switch penalty and cost before confirm, and the receipt repeats them.
- [ ] At 360 px there is no horizontal overflow, axe reports no serious/critical violations, and a test names the switch-penalty preview.

## Core dependencies (out of scope)

- Ration evaluation, heat intake, water sizing, bunk assessment, feed-for-gain and mortality are engine models; the UI displays their outputs.
- Feed ingredient prices, nutrient composition and mineral toxicity limits are catalog/engine truth.
- Night herd passes and the sale gate are engine rules; the UI surfaces the results and the reasons.
- If the engine cannot produce a herd-level FCR or margin, the close-out shows an honest unavailable line instead of a UI estimate.
