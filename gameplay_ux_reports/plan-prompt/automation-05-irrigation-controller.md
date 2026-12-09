# Irrigation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-05-irrigation-controller.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the controller, threshold and work-order tools exist and Manual mode can list work orders, but there is no Irrigation card, pivot-tuning sub-card, moisture strip or two-effect display.

## What the prompt asks for

- Two unmistakable effects: **pivot tuning** (uniformity improves each night the controller runs) and **the irrigation timer** (threshold + amount create an irrigation work order).
- Editable defaults: trigger at 40% soil moisture, apply 6 mm, with plain hints ("water when the field falls below 40%").
- Show the work order the timer creates and its status: `needs_activation`, activated, completed.
- Respect water: a run competes with water rights, well capacity and the pivot.
- Upkeep: 2 kW, condition wear, 90,000¢ service; 40+ irrigated acres; a pivot is required.
- An Irrigation card in Holdings, a field moisture strip on the farm map, an Automation panel with two sub-cards, and a work-order chip in the plan queue.
- A pivot-tuning sub-card: "Uniformity +2 per night", current score, and a "no pivot" warning when none is assigned.
- A timer sub-card with threshold/amount inputs, an armed chip and the last work order created.
- A work-order card with amount, field, status chip, activate button and water-availability note.
- Warnings: no pivot, no water, rule unbound, no power, worn out; the UI never merges the two effects into a vague "irrigation improved".
- 0.5 h/day saved / 0.25 h required; the work order binds worker and machine capacity and appears in the plan queue.
- AI cockpit shows the threshold chosen and whether the run was activated.
- Keyboard path, unit hints, tabular %, moisture/uniformity chart text alternatives, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy controller with preview | partial | partial | partial | `buy_automation` specialist tool; generic preview, no acre check or two-effect explanation |
| Bind `irrigation_timer` to field/pivot | partial | partial | partial | `set_automation` accepts the rule and fieldId; no rule drawer or bound state |
| Threshold/amount inputs with hints | partial | partial | partial | `schema-form.tsx` renders `triggerPct`/`amount` as raw numbers; defaults only appear if the schema declares them |
| Pivot tuning vs timer as separate effects | no | no | no | No sub-cards; `get_automation_status` returns them as one asset row |
| Missing-pivot warning | no | no | no | No pivot state is shown; a failure would only be a tool code |
| Work order status and activation | partial | partial | partial | Work orders list exists in `PlayScreen`; no `needs_activation` chip, activate button or pond/field link in Guided Farm |
| Field moisture strip | no | partial | no | `PlayScreen` `FarmMap` shows fields, not moisture; `Hud` has no moisture |
| Water availability note | partial | partial | partial | Water tools exist; no note on the irrigation work order |
| Service with cost confirm | partial | partial | partial | `service_automation`; fee not previewed |
| Power card | partial | partial | partial | `get_power_status` exists; no power card |
| Crew labour saved/remaining | partial | partial | no | `workforce-panel.tsx` has no automation hours |
| AI threshold/activation decisions | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `TurnContext` has no automation block, and fields are projected without soil moisture in `view-model.ts` (`fieldTiles` keeps crop/stage/acres only).
- `holdings-card.tsx` has no Irrigation card or two sub-cards; `plan-tray.tsx` shows planned player chores but not a controller-created work order.
- `action-catalog.ts` has no irrigation-controller verbs; tools are specialists with raw names in More tools.
- `schema-form.tsx` has no unit hints ("% moisture", "mm") beyond the field name, and no armed state.
- `preview-results.tsx` cannot show the water volume or cost that a run implies.
- `journal-panel.tsx` has no uniformity line or timer work-order card.
- `suggestions.ts` has no "soil moisture below threshold" nudge.

## Proposed UX

- **Irrigation card (Holdings):** condition bar with 10% marker, 2 kW chip, rule chip, last run, and two clearly separated sub-cards.
  - **Pivot tuning:** "Uniformity 82% -> +2 per night", with a "No pivot assigned" warning and an Assign pivot action.
  - **Timer:** threshold and amount inputs with hints ("Water when the field falls below 40%", "Apply 6 mm"), an armed chip and "Last created: Irrigate 6 mm at 38% - needs activation".
- **Work-order card:** field, amount, status chip (`needs_activation` / activated / completed), Activate button and water note ("Water available: 12 mm from well" or "No water - see water rights").
- **Field moisture strip:** on the farm map, a small moisture bar per field with the threshold marker.
- **Activation confirm:** water volume and estimated cost before applying.
- **Honest separation:** the journal always shows two separate lines - "Pivot uniformity +2" and "Timer created irrigation work order" - never a merged "irrigation improved".
- **Flow:** buy -> bind field/pivot -> set threshold/amount -> work order appears -> activate -> moisture updates -> uniformity ticks up nightly.

## Data and server needs

- Add a `pivot` / `irrigation` block to `TurnContext`: per-field soil moisture, threshold, uniformity, armed state, controller asset, last work order.
- Add automation assets and power to the context.
- Link work orders to the creating controller/field in the work-order projection and expose `needs_activation`.
- Add water availability (rights, well capacity) to the work-order view.
- Return purchase, threshold-change and activation previews (water volume, cost) in `PreviewResult.details`.
- Emit uniformity and timer events as inbox entries.

## Accessibility

- Keyboard path to the card and dialogs; inputs have units and hints.
- Percent and mm use tabular figures.
- Moisture and uniformity charts have text summaries.
- Reduced motion disables the pivot animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Pivot tuning and the timer work order are shown as separate effects.
- [ ] A missing pivot is surfaced instead of silently doing nothing.
- [ ] The threshold and amount defaults are visible and editable.
- [ ] Water unavailability blocks the run with a reason and an enabling action.

## Core dependencies (out of scope)

- Uniformity gain, condition decay, power gating and the timer's exact behavior are engine rules.
- Water rights, well capacity and pivot state come from the water and machinery systems.
- Soil moisture and weather come from the environmental systems.
