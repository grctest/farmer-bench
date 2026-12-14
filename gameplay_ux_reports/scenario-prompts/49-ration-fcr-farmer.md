# Ration and FCR - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/49-ration-fcr-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already models the whole enterprise (TMR mixing, feed delivery with bunk space and transition days, water freezing and repair, growth curve, minerals, mould risk, winter ration, condition trend), and the herd page shows reserve meters, a condition gauge and linked ration records, but there is no Feed Desk: no bunk gauge, feed-lot shelf, water card, growth curve, hazard tab or margin close-out, and the feed action is a generic schema form.

## What the prompt asks for

- Read the herd: phase, weight, condition, feed and water cover, reserve days, winter ration and the next feeding action.
- Build the mix: acquire feed lots, mix a TMR from at least two lots, set phase, quantity, transition days and bunk space with the cost in view.
- Adjust for weather: size water for heat, handle frozen troughs, repair a failed water system.
- Deliver with discipline: feed integer kilograms from a real lot, watch allocation, hunger and thirst tiers, sorting waste and the switch penalty.
- Follow growth: compare the growth curve with persisted weight and condition after the herd tick.
- Catch hazards: mouldy feed, mineral deficiency, copper toxicity, treatment and withdrawal.
- Judge the margin: reconcile feed, loss, treatment, mortality and sale value across a season and a second cycle.
- Guided Farm gets a Cattle card and a Feed Desk with Herd, Mix, Water, Deliver, Growth, Hazards and History tabs; Manual is brief; the AI cockpit is a herd view of ration calls, intake deltas and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header (phase, weight, condition, reserves, water, bunk, heat, withdrawal) | partial | partial | no | Herd page Home shows condition gauge and reserve meters (`animals-desk.tsx:687-700`, `herd-plan.ts:371-420`, `:486-555`); `get_herd_status` reports bunk space, frozen fraction, BCS trend and ration status (`foundation.ts:379-490`); no heat index |
| Today's need line and hunger/thirst tiers | partial | partial | no | Feed and water reserve days with an estimate flag (`herd-plan.ts:371-420`); no need card or tiers |
| Mix a TMR from lots | partial | yes | no | `mix_tmr` exists with component lots and a mixer wagon (`inputs.ts:610-700`); no mixing UI or adequacy meter |
| Deliver feed with kg, lot, bunk cm and transition | partial | partial | no | Feed action (`action-catalog.ts:215-221`) forwards `components`, `rationId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk` (`livestock.ts:97`) through the generic `ActionDialog`; no preview of consumed lots, bunk discount or switch penalty |
| Water sizing, frozen troughs and repair | partial | partial | no | Water action (`action-catalog.ts:226-232`); frozen fraction in `get_herd_status` (`foundation.ts:415-420`); no water card or repair path beyond the generic tool |
| Growth curve versus persisted weight | partial | partial | no | `growth_curve` action exists (`livestock.ts:97`); average weight and condition on the herd page (`herd-plan.ts:332-341`, `:486-555`); no curve, phase bands or projection label |
| Hazards (mould, mineral, copper, withdrawal) | partial | partial | no | `minerals` and `manage_feed_safety` actions (`livestock.ts:97`); mineral status in `get_herd_status` (`foundation.ts:448`); withdrawal clocks in the health tab (`animals-desk.tsx:711-721`); no hazard card |
| Winter ration per head | partial | yes | no | `get_winter_ration` returns hay, silage, bedding and frozen-water needs (`field-work.ts:1842-1905`); only a generic tool |
| Bunk gauge and sorting waste | no | no | no | No bunk gauge; bunk adequacy is only inside `get_herd_status` (`foundation.ts:379-386`, `:483-485`) |
| Feed-lot shelf with cost | partial | partial | no | Inventory table in the Market desk (`market-desk.tsx:641-668`); no feed-specific shelf with nutrient context |
| Margin close-out (fed vs gained) | no | no | no | No component; `season-recap.tsx:50-120` is generic money rows |
| AI cockpit herd view with intake deltas | no | no | partial | Log and timeline only (`AIScreen.tsx:98-101`, `:806-840`); decision trace by domain (`decision-trace.ts`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Feed Desk: `office-dialog.tsx:53-188` has an Animals tab but no Feed screen, and the herd page feed tab is two linked blocks (`animals-desk.tsx:701-710`).
- No bunk gauge: bunk adequacy and intake discount exist in the engine (`foundation.ts:379-386`) but are not shown as a gauge or as sorting waste.
- The feed form (`action-dialog.tsx:23+`) cannot show the lots it will consume, the bunk adequacy, the heat-adjusted intake or the switch penalty before confirming; the arguments exist (`livestock.ts:97`) but the preview is generic.
- `mix_tmr` (`inputs.ts:610`) has no interface: a player must know lot ids and kilogram amounts and cannot see an adequacy meter or a missing component.
- No water card: trough count, flow, temperature and frozen fraction are never assembled, and a failed system has no guided repair path.
- No growth curve: `growth_curve` is a tool action, average weight is a fact (`herd-plan.ts:332-341`), and no projection is labelled as an estimate.
- No hazards tab: minerals, mould risk and copper toxicity are tool arguments (`livestock.ts:97`) with no verdict chip that distinguishes clear, hazard and not assessed.
- No margin close-out or second-cycle reconciliation; FCR is never shown as either a number or a deliberate unavailable line.
- The herd feed suggestion (`suggestions.ts:152-161`) only counts herds; it never points at a short bunk or a reserve below three days.
- `language.ts:3-46` has no ration, bunk or mineral refusal codes, so rejections read mechanically.

## Proposed UX

- **Feed Desk** opened from the Cattle card: a herd header with phase, average weight, condition, feed and water reserve days, bunk score, heat index and withdrawal chip, plus tabs Herd, Mix, Water, Deliver, Growth, Hazards, History.
- **Herd tab:** the phase need card (energy, protein, fibre), the condition trend, hunger and thirst tiers and one plain line: "What the herd needs today".
- **Mix tab:** a ration builder listing available lots with component shares, an adequacy meter, a warning when a component is missing and the TMR lot cost; the finished ration appears on the shelf.
- **Water tab:** trough count, flow, temperature, frozen fraction and repair actions, each with the intake effect stated.
- **Deliver tab:** kilograms, the lot it draws from, bunk cm/head, transition days, and a preview of consumed lots, bunk adequacy, heat-adjusted intake and the switch penalty in days and expected gain.
- **Growth tab:** the growth curve with the persisted point, phase bands and projected finish, with the projection explicitly marked as an estimate.
- **Hazards tab:** mould risk, mineral deficiency, copper toxicity, treatment records and withdrawal, each as clear, hazard or not assessed - never a false safe.
- **History tab:** every feed, switch, water event and treatment as a filterable table.
- **Cycle close-out:** kilograms fed, kilograms gained, feed cost, loss, treatment, mortality and sale value, with FCR or an honest "not available" line.
- **Empty state:** "No feed on hand. Buy an ingredient lot and mix a TMR before the herd can be fed."
- Primary flow: open Feed -> read the need line -> mix a two-component TMR -> feed with a transition preview -> check water -> read the growth point -> handle a hazard -> close the cycle.

## Data and server needs

- Add a typed `desks.feed` projection (`protocol.ts:931-962`) from `get_herd_status` (`foundation.ts:130-490`): bunk code and intake discount, ration status, water quality and frozen fraction, mineral status, BCS trend, feed and water reserves with cover days.
- Project feed-lot inventory with nutrient composition and cost for the mix builder, and the TMR lot composition from `mix_tmr` (`inputs.ts:610-700`).
- Project a delivery preview from the same engine pass that settles the feed, so consumed lots, bunk adequacy, heat-adjusted intake, transition penalty and expected gain are engine numbers, not UI guesses.
- Project the growth curve and the persisted point with an `estimated` flag on any projection.
- Project hazard verdicts per ingredient (clear, hazard, not assessed) and the copper and withdrawal state.
- Project a cycle summary with fed kg, gained kg, cost and margin, or an explicit unavailable line when the engine cannot produce an FCR.
- Map ration refusal codes (`INSUFFICIENT_FEED`, `MISSING_MINERAL`, `BUNK_SHORT`, `TRANSITION_ACTIVE`, `MOLD_RISK`, `COPPER_TOXICITY`, `WITHDRAWAL_ACTIVE`) in `language.ts` with the next valid action.

## Accessibility

- Full keyboard path: map -> Feed Desk -> tab -> dialog -> confirm; focus is trapped and restored.
- No colour-only hazard or adequacy: each has a number, an icon and a word.
- Units everywhere: "kg", "cm/head", "L/min", "days reserve", "MJ", "% CP", "ppm copper".
- The growth curve, condition trend and intake chart have text summaries and table toggles.
- Reduced motion removes the bunk fill animation; the numbers are final.
- 8th-grade copy; TMR, FCR, bunk, phase, transition, copper toxicity and withdrawal are explained on first use.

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
- **A hazard is assumed safe because nothing is shown** - prevention: the hazard chip distinguishes clear, hazard and not assessed; recovery: the lot card lists ingredients and the assessment.
- **Trust risk - projected finish weight looks settled** - prevention: the growth chip marks the projection as an estimate; recovery: the persisted weight after the tick.

## Emotional experience and pacing

- **Before:** analytical appetite - the herd as a puzzle with a feed bill.
- **During:** small, frequent adjustments; a hot week or a short bunk creates urgency.
- **After:** satisfaction when reserves hold and the margin improves; a lesson when a switch costs gain.
- **Peak and ending:** the first phase change that visibly improves FCR is the peak; the cycle close-out is the ending - kg fed, kg gained and the margin. Remove fiddliness: the common feed should be one action, not ten.

## Juice and feedback moments

- **Feeding** (level 2): the bunk gauge fills and the reserve days settle; reduced motion: final numbers; sound: a soft auger, opt-in.
- **Phase transition complete** (level 2): the phase chip flips and the gain band updates; reduced motion: static chip; sound: none.
- **Water repaired** (level 1): the trough chip returns to normal; reduced motion: static chip; sound: a short water gurgle, opt-in.
- **Cycle close-out** (level 3, a milestone): the fed-versus-gained summary appears with the margin; reduced motion: static summary; sound: one warm chime, opt-in.

## Open questions

- How much ration chemistry can a student hold - component percentages, or a "balanced / short protein" verdict?
- Is the bunk a per-pen number or a visual scene?
- Should the player ever see FCR as a single number, and does it teach or mislead?
- How do we make a quiet efficiency gain feel as rewarding as a calf being born?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Feeding shows the lots consumed, kilograms, bunk adequacy and a switch penalty when relevant.
- [ ] An incomplete ration is refused with the missing component named.
- [ ] Water shortfall or freezing is visible with its effect on intake.
- [ ] A hazard is shown as clear, hazard or not assessed - never a false safe.
- [ ] Copper toxicity and treatment withdrawal persist and block the relevant outcomes.
- [ ] The growth curve distinguishes projected from persisted weight.
- [ ] A second feeding cycle reconciles feed cost and gain.

## Core dependencies (out of scope)

- Ration evaluation, heat intake, water sizing, bunk assessment, feed-for-gain and mortality are engine models; the UI displays their outputs.
- Feed ingredient prices, nutrient composition and mineral toxicity limits are catalog and engine truth.
- Night herd passes and the sale gate are engine rules; the UI surfaces the results and the reasons.
- If the engine cannot produce a herd-level FCR or margin, the close-out shows an honest unavailable line instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Feed Desk: `office-dialog.tsx:53-188` has an Animals tab but no Feed screen, and the herd page feed tab is two linked blocks (`animals-desk.tsx:701-710`).
  - No bunk gauge: bunk adequacy and intake discount exist in the engine (`foundation.ts:379-386`) but are not shown as a gauge or as sorting waste.
  - The feed form (`action-dialog.tsx:23+`) cannot show the lots it will consume, the bunk adequacy, the heat-adjusted intake or the switch penalty before confirming; the arguments exist (`livestock.ts:97`) but the preview is generic.
  - `mix_tmr` (`inputs.ts:610`) has no interface: a player must know lot ids and kilogram amounts and cannot see an adequacy meter or a missing component.
  - No water card: trough count, flow, temperature and frozen fraction are never assembled, and a failed system has no guided repair path.
  - No growth curve: `growth_curve` is a tool action, average weight is a fact (`herd-plan.ts:332-341`), and no projection is labelled as an estimate.
  - No hazards tab: minerals, mould risk and copper toxicity are tool arguments (`livestock.ts:97`) with no verdict chip that distinguishes clear, hazard and not assessed.
  - No margin close-out or second-cycle reconciliation; FCR is never shown as either a number or a deliberate unavailable line.
  - The herd feed suggestion (`suggestions.ts:152-161`) only counts herds; it never points at a short bunk or a reserve below three days.
  - `language.ts:3-46` has no ration, bunk or mineral refusal codes, so rejections read mechanically.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
