# TMR ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-10-tmr-ration.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the herd observation now publishes a ration readout (components, completeness, missing lines, output multiplier, forbidden lines, mixer debit, bunk space, feed days, feed value and the switch clock) from the same `evaluateRation` authority the nightly husbandry uses, and the herd Feed tab renders it as a card with a board chip, but the interactive ration builder, the pre-feed expected response, the expected-vs-actual response card, the Postpone control, the guided `mix_tmr` wizard and the feed-lot inventory card are still absent, so the player can read a ration but cannot mix, fix, preview or compare one.

## What the prompt asks for

- Components visible on a ration, never a mystery bag, with source lots and on-hand amounts.
- Completeness against the species' needs, with every missing component named specifically.
- Expected gain and milk response before feeding, compared with what actually happened after.
- Ration switches costly for the published transition days, with relabelling unable to dodge the penalty.
- Feed lot, consumption and cost honest across the tick and the year boundary.
- Guided Farm: `Feed` card on the herd group, `Ration incomplete` chip, `Mix TMR` action in the feed barn, milk or gain response card after feeding.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Mix ration` / `Feed herd`, a ration builder with component rows and a feed inventory.
- AI cockpit: a nutrition trace with components, completeness, expected and actual performance.
- Core loop: notice -> open the ration -> fix it -> preview -> feed -> check tonight.
- Actions: Buy TMR, Mix ration, Add component, Feed herd, Switch ration, View response, View components.
- Screens: ration card, switch-penalty banner with dates and postpone, feed lot inventory, response card, herd group card, `No ration yet` empty state.
- Warnings and refusals: missing mineral, switch penalty active, lot reserved, no storage, no cash, consumed lot - none consuming a lot or posting a cost.
- Workers and automation: feeding as a work order, a saved ration queued for the week, `Ration running low` and `Switch window open` alerts, the AI model's component choices in the cockpit.
- Accessibility: percentage plus names, per-head and per-group costs with units, a text equivalent for the response chart, a keyboard-navigable component table, reduced motion.
- Progression: unlocks with the first herd; tutorials to read a card, fix a ration, read the response card; later a saved ration per group and a `Herd nutrition` badge.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy TMR feed | partial | partial | no | Shop lists every product with one `Order` button and no quantity (`shop-dialog.tsx:82, 513-553`); `tmr-ration` is a feed SKU at 45 cents/kg (`feed.json:101-115`) |
| Mix a ration from components | no | partial | no | `mix_tmr` appears only as a raw specialist row in All farm tools (`action-catalog.ts:1480-1496`; `tool-index-dialog.tsx:22-40`), requiring four feed lots and a serviceable wagon (`registry/inputs.ts:610-615, 675-696`) |
| Show a ration's components | partial | partial | no | `RationReadout.components` joined as text (`herd-plan.ts:1260, 1293-1301`; `animals-desk.tsx:523`); ids only, no shares or source lots |
| Completeness vs species needs, missing named | partial | partial | no | Meter, percent and `Missing: ...` line (`animals-desk.tsx:472-509`) fed by `evaluateRation` on the persisted mix (`observe-alerts.ts:3896-3902`); shown only after a ration is recorded |
| Expected gain or milk before feeding | no | no | no | The feed result carries `outputMultiplier` and `gainCreditedKg` (`registry-livestock.ts:1092, 1101`); nothing reads them as a forecast |
| Expected vs actual response card | no | no | no | No milk or gain history is persisted, only a running `productUnits` (`herd-state.ts:134-138`); the dairy desk shows tank temperature, dump share and units (`dairy-desk.tsx:147-193`) |
| Switch penalty for the transition days | partial | partial | no | Banner with days left and an end day while active (`animals-desk.tsx:510-522`) from `rationSwitchPenalty` (`livestock-ration.ts:454-472`); no dates on a confirmation step and no Postpone |
| Prevent relabelling from dodging the penalty | partial | partial | no | Persisted mix is authoritative over the label (`livestock-ration.ts:255-271`; `registry-livestock.ts:603-609`); the card shows an unexplained `Substitute only` badge (`animals-desk.tsx:491-493`) |
| Feed lot inventory card | partial | partial | no | The storage lot passport is written for grain (`storage-desk.tsx:168-176`); no feed lot age, cost or `Feed` |
| Herd Feed card | partial | partial | no | `RationCard` heads the Feed tab (`animals-desk.tsx:1743-1750`) above the reserve meters and the linked ration summary (1751-1758) |
| `Ration incomplete` chip | yes | partial | no | Herd board badge names the missing lines (`animals-desk.tsx:2052-2060`); display only, not a link to a fix |
| `Mix TMR` action in the feed barn | no | no | no | There is no feed-barn surface; `mix_tmr` is a generic tool row (`action-catalog.ts:1480-1496`) |
| AI nutrition trace | no | no | no | The trace groups tool names by domain and counts calls (`decision-trace.ts:85-94, 175-230`) |
| Postpone a ration switch | no | no | no | No postpone control or engine argument exists anywhere in `src` |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The guided feed form asks only for the herd target: `feed` declares no `extraInputs` and `deriveInputs` hides optional keys, so quantity, lot, components, bunk, transition days and mold risk never appear (`action-catalog.ts:256-264, 1386-1415`) even though the handler needs `quantityKg` above zero (`registry-livestock.ts:538, 578-588`).
- Completeness and missing components arrive only after a submitted feed: the `RATION_INCOMPLETE` rejection names them (`registry-livestock.ts:653-677`), but the card cannot warn before commitment.
- The card offers no path to fix an incomplete ration - no builder, component picker or `Mix TMR` entry (`animals-desk.tsx:430-529`); its empty state points at mixing a TMR the Animals desk does not offer (`animals-desk.tsx:466`).
- No expected milk or gain line before feeding and no after-the-night compare; `outputMultiplier` and `gainCreditedKg` stay in the tool result (`registry-livestock.ts:1092, 1101`).
- The switch penalty is visible only once active, as days left plus one end day (`animals-desk.tsx:510-522`); there is no pre-switch warning, no full date range and no Postpone.
- `transitionDays` is a hidden argument (`registry-livestock.ts:691-698`), so the player cannot choose a gradual switch; any ration change without it stamps the acidosis clock (698, 985-993).
- The `Substitute only` badge and the `Ration output 75%` row are unexplained: the label-only TMR rule (`livestock-ration.ts:258-267`) is never stated, and 75% versus 50% is not distinguished.
- Bunk space is a bare number with no species requirement or adequacy verdict (`herd-plan.ts:1358-1363`), although `assessBunkSpace` already decides `BUNK_OK` / `BUNK_CROWDED` (`livestock-ration.ts:743-768`).
- Feed value is shown per kg (`herd-plan.ts:1352-1357`), not per head per day or per group per day as the prompt requires.
- Feed days uses the flat alert default draw rather than species intake (`observe-alerts.ts:2807-2811`) and the card shows it with no estimate marker (`herd-plan.ts:1340-1351`).
- `mix_tmr` has no guided surface; its validations (grain share 40-85%, per-component share bands, pad trafficability, calibration debit) surface only as errors after submission (`registry/inputs.ts:746-765, 900-970`).
- The observation publishes `tmrMixing` (pad condition, grain share, calibration) (`observe.ts:2487-2505, 3683-3705`) but no frontend reads it.
- The `Ration incomplete` chip is a dead end: it is a Badge, not a button, and does not open the herd page (`animals-desk.tsx:2052-2060`; the herd page is reached from `animals-desk.tsx:2097-2107`).
- The review step cannot carry the ration detail: `PreviewResult.details` is scalar-only (`protocol.ts:2124-2132`) while the feed result carries arrays (`registry-livestock.ts:1067, 1079-1090`).
- The AI cockpit cannot show components, completeness or expected performance; `manage_livestock` is just an `animals` call count (`decision-trace.ts:85-94`).

## Proposed UX

- **Ration card (extend the existing one):** keep the meter and `Missing: ...` line; add an adequacy verdict to the bunk row, a per-head/day and per-group/day cost beside `Feed value/kg`, and an inline sentence for the substitute rule (`Mixed lot without a recorded composition - treated as a 75% ration`).
- **Ration builder dialog** opened from the card, the chip or the feed barn:
  1. Component rows for the species' required lines (`SPECIES_RATIONS`, `livestock-ration.ts:58-95`) with on-hand kg from the lots, a kg field, share percent and the min/max band.
  2. Live completeness meter plus named missing lines in text.
  3. Expected line `Expected +1.2 L/head/day · $3.40/head/day` and the group total.
  4. Switch banner with the full window `Changing ration - dips until Day 132 (year 2)` and `Postpone` / `Gradual (7 days)` choices.
  5. Confirm reads `Feed 120 head · 480 kg · $412`.
- **Mix TMR card** in the feed barn: four lot pickers with kg, live grain share against 40-85%, per-component share bands, pad water/temperature with the trafficability verdict, a calibration note when the wagon is overdue, and the result lot `TMR-14 · 2,000 kg · hay 22% ...`.
- **Response card** after the night: `Expected +1.2 L/head · actual +0.4 L/head · gap -0.8 L` as a sentence with a small paired chart and a `Why` expander; until history exists, show one-night compare only and label it as such.
- **Feed lot card** in storage: lot id, product, quantity, age, value, `Reserved for H-1` when a reservation seam exists, and `Feed`.
- **Chip as entry point:** make it a button that opens the herd page Feed tab, carrying the missing component names in its accessible label.
- **Primary flow:** chip or card shows `Ration incomplete: mineral missing` -> open Feed -> add the missing component -> read completeness and expected line -> confirm -> next morning read the response card -> adjust.

## Data and server needs

- Already published: `ration` on the herd observation and detail (`observe.ts:1374-1397, 1482`; `observe-views.ts:3586`), typed as `RationView` (`protocol.ts:1741-1764`), with the switch end date (`observe-alerts.ts:3925-3926`) and feed value per kg (3930-3935).
- Already published but unread: `tmrMixing` lot condition and calibration (`observe.ts:2487-2505`); the feed handler's `consumedComponents`, `outputMultiplier` and `gainCreditedKg` (`registry-livestock.ts:1079-1101`).
- Expose the feed action's real keys as form inputs: add `extraInputs` for `inventoryLotId`, `quantityKg`, `components`, `bunkCmPerHead`, `transitionDays`, `moldRisk` to the `feed` definition, the way `order-input` does (`action-catalog.ts:492-501`).
- Publish a typed expected-response figure from the engine (milk L/head or gain kg/head for the chosen ration) so the card compares engine values, not UI arithmetic; today only the multiplier is returned (`registry-livestock.ts:1092`).
- Persist a per-night actual response (expected, actual, ration id) beside the herd, or state that no compare is possible: the herd keeps only `productUnits` (`herd-state.ts:134-138`).
- Add bunk adequacy to the projection: `assessBunkSpace` returns the required cm and code (`livestock-ration.ts:743-768`), but `RationView` carries only the raw `bunkCmPerHead` (`protocol.ts:1753`).
- Widen the preview envelope or add a typed preview for feed: `PreviewResult.details` is scalar-only (`protocol.ts:2124-2132`), so missing components and consumed lots cannot reach the review step.
- Provide a Postpone/window seam: the switch clock is derived from `lastRationChange` stamped on an abrupt change (`registry-livestock.ts:985-993`; `observe-alerts.ts:3903-3929`); there is no scheduled switch to postpone.
- Feed lot card data: `InventoryLotState` has id, product, quantity, value and the `tmrMix` record (`storage-state.ts:40-71`) but no received day for age and no reservation field.
- A guided `mix_tmr` preview should return component shares against the spec bands and total cost; the handler computes them (`registry/inputs.ts:755-765`) but only reports violations.

## Accessibility

- Completeness is text: the `{pct}%` label and the `Ration completeness N%` Progress name (`animals-desk.tsx:494, 496-500`), with missing components in words (`501-509`).
- The ration rows are a semantic table with a caption and row headers (`animals-desk.tsx:217-256`).
- The switch banner is `role="status"`, so the days-left sentence is announced (`animals-desk.tsx:511-514`).
- Reduced motion is already global for transitions (`global.css:216-230`), which covers the meter fill.
- Gaps: no per-head or per-group cost with units; no response chart (so its text equivalent is still owed); no keyboard path into a component editor because no editor exists; the board chip is not focusable and has no link to the herd page.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd eats feed and that milk or gain responds to the diet.
- **Likely misconception:** any feed fills the herd; the meter and the `Missing:` names must show that a ration is a recipe with required parts.
- **First success:** today it is reading the card and spotting a missing line; the intended first success - add the mineral, watch the meter fill - is not possible.
- **Teaching order:** read a ration card -> fix an incomplete ration -> preview cost and response -> feed -> read the response card; only step one exists.
- **Safe practice:** mix and preview without feeding until complete; there is no builder, so the only practice is the dry run through the raw tool form.

## Usability risks

- **Feeding an incomplete ration unaware** - prevention: none before submit, because the form has no completeness preview; recovery: the banner names `missingComponents` and offers the opt-in, but `allowIncompleteRation` is not a form field, only raw JSON (`registry-livestock.ts:653-677`; `action-dialog.tsx:198-210`).
- **Switching rations without noticing the dip** - prevention: the banner appears only after the switch; recovery: no `Postpone`, only waiting out seven days (`animals-desk.tsx:510-522`; `livestock-ration.ts:454-472`).
- **Trust risk: a label-only TMR reads incomplete with no reason** - prevention: explain 0.75 in the card; recovery: a `Record the components` path that does not exist.
- **Trust risk: feed days looks settled** - it is the default 5 kg/head/day estimate (`observe-alerts.ts:2807-2811`) shown without a marker, next to the reserve meter that does mark estimates (`herd-plan.ts:448, 459`).

## Emotional experience and pacing

- **Before:** the chip and the red `Missing:` line create a small worry the player can act on.
- **During:** the current interaction is reading a table; there is no hands-on mixing, so the intended "recipe coming together" beat is missing.
- **After:** the card updates only on the next observation refresh; no evening tank moment closes the loop.
- **Peak and ending:** the banner is the only dramatic beat; the response card that should be the ending does not exist. Remove the feeling that the ration is a static audit.

## Juice and feedback moments

- **Completeness meter** (level 1): a static bar and percent, appropriate at a decision surface; reduced motion: unchanged; sound: none.
- **Switch banner** (level 1): text status, static; reduced motion: unchanged; sound: none.
- **Feeding runs** (level 2, owed): the lot is consumed and the card should show the new ration and day count after the turn; reduced motion: instant values; sound: none.
- **Response card** (level 2, owed): expected and actual drawing together with a plain delta; reduced motion: final chart and sentence; sound: none.

## Open questions

- Does a linear meter teach "ration as recipe" as well as the ring the prompt imagines, or does the ring carry the metaphor?
- Without persisted response history, is a one-night expected-vs-actual compare honest enough, or should the card wait for a multi-night average?
- Is the switch penalty best shown in days, litres of forgone milk, or dollars?
- Should the card blame a component for a gap, or describe it neutrally until the evidence is stronger?
- How much of a ration should a student save and repeat before it feels like a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what makes a ration complete and fix one that is not.
- [ ] Missing components are named before feeding, not discovered after.
- [ ] Expected and actual performance are shown together with a plain explanation of gaps.
- [ ] A ration switch shows the transition penalty and its dates before it is confirmed.
- [ ] Feed lots are consumed once and cost posts once.
- [ ] Rejections leave the ration and the lot intact.

## Core dependencies (out of scope)

- Species requirements, completeness, gain and milk response and the switch penalty are engine-owned (`livestock-ration.ts:58-103, 210-309, 454-472`).
- Feed storage capacity and lot identity are engine state (`storage-state.ts:40-71`; `foundation-seams.ts:282-305`).
- Whether an incomplete ration is refused or merely priced lower is an engine rule; strict mode and the opt-in live in the handler (`registry-livestock.ts:648-677`).
- The TMR mixer requirement, calibration debit and fuel/wear settlement are engine-owned (`registry/inputs.ts:610-615, 900-970`).
- A persisted expected-vs-actual history and a reservation seam for feed lots need new engine state.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The guided feed form asks only for the herd target: `feed` declares no `extraInputs` and `deriveInputs` hides optional keys, so quantity, lot, components, bunk, transition days and mold risk never appear (`action-catalog.ts:256-264, 1386-1415`) even though the handler needs `quantityKg` above zero (`registry-livestock.ts:538, 578-588`). - still open
  - Completeness and missing components arrive only after a submitted feed: the `RATION_INCOMPLETE` rejection names them (`registry-livestock.ts:653-677`), but the card cannot warn before commitment. - still open
  - The card offers no path to fix an incomplete ration - no builder, component picker or `Mix TMR` entry (`animals-desk.tsx:430-529`); its empty state points at mixing a TMR the Animals desk does not offer (`animals-desk.tsx:466`). - still open
  - No expected milk or gain line before feeding and no after-the-night compare; `outputMultiplier` and `gainCreditedKg` stay in the tool result (`registry-livestock.ts:1092, 1101`). - still open
  - The switch penalty is visible only once active, as days left plus one end day (`animals-desk.tsx:510-522`); there is no pre-switch warning, no full date range and no Postpone. - still open
  - `transitionDays` is a hidden argument (`registry-livestock.ts:691-698`), so the player cannot choose a gradual switch; any ration change without it stamps the acidosis clock (698, 985-993). - still open
  - The `Substitute only` badge and the `Ration output 75%` row are unexplained: the label-only TMR rule (`livestock-ration.ts:258-267`) is never stated, and 75% versus 50% is not distinguished. - still open
  - Bunk space is a bare number with no species requirement or adequacy verdict (`herd-plan.ts:1358-1363`), although `assessBunkSpace` already decides `BUNK_OK` / `BUNK_CROWDED` (`livestock-ration.ts:743-768`). - still open
  - Feed value is shown per kg (`herd-plan.ts:1352-1357`), not per head per day or per group per day as the prompt requires. - still open
  - Feed days uses the flat alert default draw rather than species intake (`observe-alerts.ts:2807-2811`) and the card shows it with no estimate marker (`herd-plan.ts:1340-1351`). - still open
  - `mix_tmr` has no guided surface; its validations (grain share 40-85%, per-component share bands, pad trafficability, calibration debit) surface only as errors after submission (`registry/inputs.ts:746-765, 900-970`). - still open
  - The observation publishes `tmrMixing` (pad condition, grain share, calibration) (`observe.ts:2487-2505, 3683-3705`) but no frontend reads it. - still open
  - The `Ration incomplete` chip is a dead end: it is a Badge, not a button, and does not open the herd page (`animals-desk.tsx:2052-2060`; the herd page is reached from `animals-desk.tsx:2097-2107`). - still open
  - The review step cannot carry the ration detail: `PreviewResult.details` is scalar-only (`protocol.ts:2124-2132`) while the feed result carries arrays (`registry-livestock.ts:1067, 1079-1090`). - still open
  - The AI cockpit cannot show components, completeness or expected performance; `manage_livestock` is just an `animals` call count (`decision-trace.ts:85-94`). - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Animals desk renders the ration readout (`animals-desk.tsx:705,1157-1158`), but the guided feed form still exposes no quantity/components and there is no TMR builder entry in the desk; the switch-penalty pre-warning and bunk adequacy verdict were not found.
