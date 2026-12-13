# TMR ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-10-tmr-ration.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Needs core work** - the engine already scores ration completeness per species, mixes real TMR lots from four components, applies a seven-day switch penalty and reports missing components, but the game has no ration builder, no completeness display, no response card and no visible switch warning; the only ration surface is a generic linked-record list that is usually empty.

## What the prompt asks for

- Let the player buy or mix a ration whose components are visible, not a mystery bag.
- Show ration completeness against the species' needs and name every missing component specifically.
- Show expected gain and milk response before feeding and compare it with what actually happened after.
- Make ration switches costly for the published transition days and prevent relabelling from dodging the penalty.
- Keep the feed lot, consumption and cost honest across the tick and the year boundary.
- Guided Farm: `Feed` card on the herd group, `Ration incomplete` chip, `Mix TMR` action in the feed barn, milk/gain response card.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Mix ration` / `Feed herd`, ration builder with component rows, feed inventory.
- AI cockpit: a nutrition trace with components, completeness, expected and actual performance.
- Warnings: `Ration incomplete - missing mineral`, `Switch penalty active for 4 more days`, `This lot is already reserved for another group`.
- Refusals: missing component, no feed storage, no cash, switch penalty still active (offer postpone), consumed lot - none of which consume a lot or post a cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy TMR feed | partial | partial | no | Flat product list with `Order` and no quantity (`shop-dialog.tsx:149-190`); `tmr-ration` is a catalog feed SKU (`feed.json:101-116`) |
| Mix a ration from components | no | partial | no | `mix_tmr` requires hay, silage, grain and mineral lots plus a serviceable `tmr_mixer` (`inputs.ts:86-125, 610-760`) and appears only under `All farm tools` (`tool-index-dialog.tsx:24-52`) |
| Show components of a ration | no | partial | no | Persisted composition on the mixed lot (`inputs.ts:940-1000`); herd page shows generic linked ration records (`animals-desk.tsx:701-710`; `herd-plan.ts:557-562`) |
| Completeness against species needs, missing named | no | no | no | Engine `evaluateRation` (`livestock-ration.ts:201-310`); feed result returns `rationComplete`, `rationCompleteness`, `missingComponents` (`registry-livestock.ts:1040-1080`) |
| Expected gain or milk before feeding | no | no | no | `outputMultiplier` and `gainCreditedKg` are in the feed result (`registry-livestock.ts:1080-1110`); no UI reads them |
| Expected versus actual response card | no | no | no | Dairy desk shows product units, dump share and tank temperature only (`dairy-desk.tsx:143-203`) |
| Switch penalty for the transition days | no | no | no | `RATION_TRANSITION_DAYS = 7` and `rationSwitchPenalty` (`livestock-ration.ts:454-479`), applied in husbandry (`livestock-husbandry.ts:366-380`); no days-on-ration display |
| Prevent relabelling from dodging the penalty | no | no | no | Persisted mix is authoritative over the `tmr-ration` label (`livestock-ration.ts:258-283`; `registry-livestock.ts:599-611`) |
| Feed lot inventory card | partial | partial | no | Generic storage lots (`storage-desk.tsx`); no feed-specific lot card with age, cost and `Feed` |
| Herd feed tab | partial | partial | no | Ration summary plus reserve meters (`animals-desk.tsx:701-710`); most ration state is not projected so rows are usually absent |
| AI nutrition trace | no | no | no | Trace groups tool names by domain (`decision-trace.ts:187-210`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- `mix_tmr` has no guided action: it is a specialist tool reachable only through `All farm tools` or Manual, labelled `Mix tmr` (`action-catalog.ts:1250-1265`; `tool-index-dialog.tsx:24-52`).
- The feed action is a bare form: `feed` fixes `action: 'feed'` and offers no component list, quantity, lot, transition days or bunk space (`action-catalog.ts:215-223`), even though the handler accepts `components`, `inventoryLotId`, `quantityKg`, `transitionDays`, `bunkCmPerHead` and `moldRisk` (`registry-livestock.ts:513-620, 689-815`).
- The herd observation does not project `nutrition`, `minerals` or `feedLot`, although the observation type declares nutrition and mineral (`observe.ts:1310-1323`; projection `observe-views.ts:3427-3760`). The herd page's condition score, feed days remaining and copper band are therefore always absent.
- Nested herd state does not survive the record walker as readable rows: only objects with an `id` become records and fields are capped at 14 (`records.ts:125, 178-231`), so `feedLot.components` and `minerals` never reach the Feed tab.
- No completeness ring, no missing-component names and no `Ration incomplete` chip before feeding; the engine's evaluation is only visible in the tool result.
- No expected milk or gain line before feeding and no after-the-night comparison with a gap sentence.
- The seven-day switch penalty is invisible: there is no days-on-ration, no penalty banner, no dates and no `Postpone`.
- The persisted-mix rule (a label-only TMR is a 0.75 substitute) is honest but unexplained; a student cannot see why a `tmr-ration` lot still reads incomplete (`livestock-ration.ts:258-283`).
- Bunk space, mold risk and the wagon calibration debit are inputs and outcomes the UI never asks for or shows (`registry-livestock.ts:805-815, 940-1000`).
- Feed lots have no dedicated card with age, quantity, cost and a `Feed` action; they are generic storage rows.
- The dairy desk never links the ration to the milk result it drives; the tank shows temperature and dump share but not expected-versus-actual yield.
- The AI cockpit cannot show components, completeness or the expected performance.

## Proposed UX

- **Herd page > Feed tab**: a Ration card at the top - completeness ring with `80%`, missing chips in text (`mineral missing`), `Expected +1.2 L/head/day · cost $3.40/head/day`, days on ration and a `Feed` button. Below it the reserve meters and the feed-lot rows.
- **Ration builder dialog** (from `Feed` or the feed barn):
  1. Component rows (`hay`, `silage`, `cattle-grain`, `mineral-mix`) with on-hand kg, a kg input, share percent and a min/max share hint.
  2. Completeness ring updates live; missing components are named in plain text, never colour alone.
  3. Expected performance line and cost per head/day and per group/day.
  4. Switch banner when the ration changed recently: `Changing ration - production dips for 7 days (until Day 132)` with `Postpone`.
  5. Confirm reads `Feed 120 head · 480 kg · $412`.
- **Mix TMR action** in the feed barn (guided): the four lot pickers, kg per component, pad condition (water fraction, temperature), a calibration note when the wagon is overdue, and a result lot card `TMR-14 · 2,000 kg · hay 22% · silage 30% · grain 40% · mineral 3%`.
- **Response card** after the night: `Expected +1.2 L/head · actual +0.4 L/head · gap -0.8 L · protein component low?` as a sentence plus small chart, with a `Why` expander.
- **Feed lot card** in storage: lot id, quantity, age, cost, `Reserved for H-1` when applicable and `Feed`.
- **Primary flow**: herd card shows `Ration incomplete: mineral missing` -> open Feed -> add the missing component -> read completeness and expected line -> confirm -> next morning read the response card -> adjust.

## Data and server needs

- Project `feedLot` (rationId, components, lastRationChange day/year, phase, bunkCmPerHead, rationOutputDebitPct) and `nutrition` (conditionScore, feedDaysRemaining, waterDaysRemaining) into the herd observation, matching the declared type (`observe.ts:1310-1323`).
- Project a ration evaluation per herd - completeness, missing components, substitute-only flag, output multiplier - from `evaluateRation` (`livestock-ration.ts:201-310`), not recomputed in the client.
- Include the feed dry-run details (cost, components consumed, hazards, bunk adequacy, copper) in a typed preview; the tool returns them today (`registry-livestock.ts:1040-1110`).
- Expose `mix_tmr` as a typed preview: component shares against the min/max bands, total kg, cost, mixer capacity and calibration debit (`inputs.ts:86-125, 680-760, 940-1000`).
- Project the transition penalty (active, days left, end date) from the persisted last-ration-change clock (`livestock-ration.ts:454-479`; `livestock-husbandry.ts:366-380`).
- Provide an expected milk/gain figure from the engine so the response card compares engine values rather than UI arithmetic.
- Project feed lots with age, quantity, value and reservation from `state.inventory` (`foundation-seams.ts:282-300`).
- For the AI trace, expose the feed arguments and a one-line summary (`decision-trace.ts:97-138`).

## Accessibility

- Completeness is a percentage plus the missing-component names, never colour alone.
- Costs show per head per day and per group per day with units.
- The response chart has a text equivalent and a delta in the herd's unit (L or kg).
- Component rows are a keyboard-navigable table with headers.
- Reduced motion: the ring updates instantly (`global.css:216-230`).
- The switch banner states dates in text, and `Postpone` is a real button, not a timer.

## Player mental model and learnability

- **Prerequisites:** the student knows a herd group eats feed and that milk or gain responds to the diet.
- **Likely misconception:** any feed fills the herd; the completeness ring and the missing-component names must show that a ration is a recipe with required parts.
- **First success:** add the missing mineral, watch the ring fill and the expected milk line rise before feeding.
- **Teaching order:** read a ration card -> fix an incomplete ration -> preview cost and response -> feed -> read the response card.
- **Safe practice:** mix and preview rations in the feed barn without feeding until the ration is complete.

## Usability risks

- **Feeding an incomplete ration** - prevention: missing components are named before feeding and the ring shows the gap; recovery: the error offers the component picker and keeps the ration.
- **Switching rations without noticing the dip** - prevention: the switch banner shows the seven days and dates before confirmation; recovery: `Postpone` is offered until the window passes.
- **Comparing expected with actual too casually** - prevention: the response card puts them together with a gap sentence; recovery: the gap names the suspected component so the next mix can change.
- **Trust risk: a label-only TMR reads complete** - prevention: the card says `Mixed lot without a recorded composition - treated as a 75% ration`; recovery: `Record the components` opens the builder with the persisted mix.

## Emotional experience and pacing

- **Before:** the herd is lowing and the milk line dipped.
- **During:** hands-on mixing - a recipe coming together with a visible ring.
- **After:** the evening tank either vindicates the mix or teaches what the gap means.
- **Peak and ending:** the wagon running is the working peak; the response card is the ending. Remove the feeling that feeding is a blind form.

## Juice and feedback moments

- **Completeness ring fills** (level 1, decision surface): the missing item clears and the expected line updates; reduced motion: instant ring; sound: none.
- **Feeding runs** (level 2): the feed lot is consumed and the herd card shows the ration and day count; reduced motion: instant values; sound: none.
- **Switch penalty banner** (level 1): dates and `Postpone` are visible; reduced motion: same; sound: none.
- **Response card** (level 2): expected and actual draw together with a plain delta; reduced motion: final chart and sentence; sound: none.

## Open questions

- Should the response card blame a component, or only describe the gap until evidence is stronger?
- Is the switch penalty best shown in days, in litres, or in dollars?
- How much of a ration should a student save and repeat before it feels like a spreadsheet?
- Does a completeness ring teach better than a simple checklist of required components?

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

- The species ration requirements, component list, completeness evaluation, gain and milk response and the switch penalty are engine-owned (`livestock-ration.ts:58-103, 201-310, 454-479`).
- Feed storage capacity and lot identity are engine state (`foundation-seams.ts:282-300`).
- Whether an incomplete ration is refused or merely priced lower is an engine rule; the UI must show which happens and why (`livestock-ration.ts:286-307`).
- The TMR mixer requirement, calibration debit and fuel/wear settlement are engine-owned (`inputs.ts:610-1000`).
