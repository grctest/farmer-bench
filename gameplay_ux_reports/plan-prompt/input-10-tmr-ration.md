# TMR ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-10-tmr-ration.md` against the current FarmBench dashboard.

## Verdict

Partially supported - a TMR can be mixed and fed through generic forms and the winter ration can be read from the inbox, but there is no ration builder, completeness ring, switch-penalty banner or expected-vs-actual response card.

## What the prompt asks for

- Let the player buy or mix a ration whose components are visible, not a mystery bag.
- Show ration completeness against the species' needs, naming any missing component specifically.
- Show expected gain and milk response before feeding, and compare it with what actually happened after.
- Make ration switches costly for the published transition days, and prevent relabelling from dodging the penalty.
- Keep the feed lot, consumption and cost honest across the tick and the year boundary.
- Guided Farm: `Feed` card on the herd group, `Ration incomplete` chip, `Mix TMR` action in the feed barn, milk/gain response card after feeding.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Mix ration` / `Feed herd`, a ration builder with component rows, and feed inventory.
- AI cockpit: a nutrition trace with components, completeness, expected and actual performance.
- Ration card, switch-penalty banner, feed lot inventory, response card, herd group card, empty state.
- Warnings, specific failures, work-order handling, keyboard and unit support.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy feed / TMR | partial | partial | partial | `order_input` (`inputs.ts`) through the generic shop list; no feed-specific card or price detail |
| Mix a ration from components | partial | partial | partial | `mix_tmr` (`inputs.ts`) requires hay, silage, grain and mineral-mix lots plus a `tmr_mixer`; it is a specialist form, not a Guided chore |
| See completeness and missing components | partial | partial | no | The engine refuses with `INSUFFICIENT_INVENTORY` and names missing components in the result text; no pre-check ring exists |
| Feed a herd | partial | partial | partial | Guided chore `Feed a herd` -> `manage_livestock` with `action=feed`; the form has raw fields |
| Expected milk/gain before feeding | no | no | no | No preview of performance; `action-dialog.tsx` shows only a dry-run summary |
| Switch penalty warning | no | partial | no | The engine may apply a transition penalty; no UI states it before a switch |
| Response card expected vs actual | no | no | no | No response card; journal only records tool results |
| Feed inventory and lot consumption | partial | partial | no | `holdings-card.tsx` aggregates inventory rows by product and unit, hiding lot identity and age |
| AI nutrition trace | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no `Mix TMR` chore; `mix_tmr` is hidden in the specialist bucket with eight-plus lot and kilogram fields.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show a completeness ring, missing components, cost per head per day or the switch penalty.
- The engine's own refusal text (`TMR needs hay, silage, grain and mineral-mix lots`) is the only completeness feedback, and it arrives after submission.
- `src/_astro/src/components/game/selected-entity.tsx` shows a herd as `species · head`; there is no herd group card with ration, days on ration or milk trend.
- `src/_astro/src/game/view-model.ts` `herdTiles` drops milk, feed and health fields from the observation.
- Feed lots are aggregated away, so the player cannot see lot age, quantity or which group reserved it.
- There is no response card, no switch banner and no AI nutrition trace.

## Proposed UX

- **Herd group card:** head count, current ration, days on ration, milk or gain trend and a `Feed` action. An incomplete ration shows a `Ration incomplete: mineral missing` chip.
- **Ration builder (feed barn):** component rows (component, share, amount, source), a completeness ring with a percentage, missing items in red text and the expected performance line. Adding a component updates the ring and cost live.
- **Switch-penalty banner:** `Changing ration - production dips for 7 days` with the dates and `Postpone` before any confirm.
- **Preview before feeding:** `Expected: +1.2 L/head/day, cost $3.40/head/day`, plus the penalty if the ration changed recently.
- **Feed flow:** choose herd -> choose ration lot -> preview -> confirm -> the wagon work order runs, the lot is consumed once and the herd card shows the ration and day count.
- **Response card (next morning):** expected vs actual milk or gain as a small chart plus a sentence (`Milk 2% below expected - protein component low`), with a text equivalent and a unit.
- **Feed lot inventory:** lot id, quantity, age, cost and `Feed`; a reserved lot says which group holds it.
- **Empty state:** `No ration yet. Buy TMR or mix one.`
- **Warnings:** `Ration incomplete - missing mineral`, `Switch penalty active for 4 more days`, `This lot is already reserved for another group`.
- **Failure copy:** `No feed storage space` offers feeding a lot or selling; `No cash for this purchase` shows the gap; `This feed lot has already been consumed` shows the herd and day.
- **AI cockpit:** a nutrition trace with the components chosen, completeness, expected and actual performance.

## Data and server needs

- Expose the ration composition and completeness on the herd or feed-lot projection in `TurnContext` (`protocol.ts`); the engine already persists composition on the tmr-ration lot.
- Add feed lot rows (id, quantity, age, cost, reserved group) rather than only the aggregated inventory.
- Extend `PreviewResult.details` for `mix_tmr` and `manage_livestock` feed calls: completeness, missing components, cost per head per day, expected milk/gain, switch penalty days.
- Add a response projection (expected vs actual) from the daily result data, or surface it through the run report.
- Add `Mix TMR` to `action-catalog.ts` with component inputs ordered by lot availability.
- `suggestions.ts` rule: `Ration incomplete` or `Milk line dropped - check the ration`.
- Machine binding already exists (`machine_id`, `operator`); project `tmr_mixer` capability in the machine list.

## Accessibility

- Completeness is a percentage plus missing-component names, not colour alone.
- Costs show per head per day and per group per day, with units.
- The response chart has a text equivalent and a delta in the herd's unit (L or kg).
- Component rows are a keyboard-navigable table.
- Reduced motion keeps the ring update instant.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what makes a ration complete and fix one that is not.
- [ ] Missing components are named before feeding, not discovered after.
- [ ] Expected and actual performance are shown together with a plain explanation of gaps.
- [ ] A ration switch shows the transition penalty and its dates before it is confirmed.
- [ ] Feed lots are consumed once and cost posts once, and rejections leave the ration and lot intact.

## Core dependencies (out of scope)

- Species ration requirements, the component list, completeness evaluation, gain and milk response and the switch penalty are engine-owned.
- Feed storage capacity and lot identity are engine state.
- Whether an incomplete ration is refused or merely priced lower is an engine rule; the UI must show which happens and why.
- Expected-vs-actual attribution requires engine result data.
