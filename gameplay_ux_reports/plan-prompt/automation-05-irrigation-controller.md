# Irrigation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-05-irrigation-controller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk already shows pivot uniformity, soil moisture and a guided irrigation pass, but the controller itself is a generic automation record, the timer's threshold/amount inputs live only in a raw tool form, and the work order it creates has no card, no status chip and no activation path anywhere in the UI.

## What the prompt asks for

- Two unmistakable, separate effects: pivot tuning (uniformity improves each night) and the irrigation timer (threshold + amount create a work order).
- Thresholds taught with defaults: trigger at 40% soil moisture, apply 6 mm.
- The work order shown with its status: `needs_activation`, activated, completed.
- Water respected: a run competes with water rights, well capacity and the pivot.
- Upkeep: 2 kW, condition wear, a 90,000¢ service.
- An Irrigation card in Holdings, a field moisture strip on the map, an Automation panel with two sub-cards and a work-order chip in the plan queue.
- Purchase, bind `irrigation_timer`, set threshold/amount, activate the run, service, sell - each with a preview; the 40-acre minimum and cap enforced.
- Warnings for no pivot, no water, unbound rule, no power and worn condition, each with an enabling action.
- Honesty: never merge the two effects into one vague "irrigation improved" message.
- Crew panel: 0.5 h/day saved, 0.25 h/day still required; the work order binds worker and machine capacity.
- AI cockpit visibility of the model's threshold choice, the work order it created and the uniformity change.
- Keyboard path, unit-bearing inputs, tabular percent/mm, text summaries for charts, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Irrigation card | partial | partial | partial | generic automation rows in `equipment-desk.tsx:1334-1396`; `automationPlan` (`automation-plan.ts:193-237`) |
| Pivot uniformity shown | yes | yes | no | `water-desk.tsx:377-388,834-870`; wizard gauge `irrigation-pass-wizard.tsx:513` |
| No-pivot warning | partial | partial | no | pivot list empty state `water-desk.tsx:834-838`; no controller-specific warning |
| Soil moisture | yes | yes | no | field card metric (`field-desk.tsx:84-85`); irrigation estimate (`water-plan.ts:250`) |
| Timer threshold/amount UI | partial | partial | partial | `set_automation` inputs `triggerPct`/`amount` (`operations.ts:422-443`); engine defaults 40% / 6 mm (`automation.ts:549,650`) |
| Timer sub-card with hints | no | no | no | no component reads the rule's `triggerPct`/`amount` |
| Work-order chip in the plan queue | no | no | no | `plan-tray.tsx:35-121` is the player's chore plan, not engine work orders |
| Work-order status and activation | no | no | no | engine creates `WO-AUTO-…` with `needs_activation` (`automation.ts:671-682`); `activate_work_order` appears nowhere in `_astro` |
| Two effects kept separate | no | no | no | one generic rule line only (`automation-plan.ts:218`) |
| Water availability note | partial | partial | no | water sources and rights shown in `water-desk.tsx:570`; no run-specific volume check |
| Buy with preview | partial | partial | partial | `buy_automation` returns only `costCents` (`operations.ts:691-696`) |
| Service with fee confirm | partial | partial | partial | `service_automation` (`operations.ts:746-774`) |
| Sell and NAV update | partial | partial | partial | `sell_automation` (`operations.ts:721-741`) |
| 2 kW chip / power card | partial | partial | no | `power-panel.tsx:112-285`; `automation-plan.ts:220-222` |
| Nightly log | no | no | no | `lastAutomationNight` (`automation.ts:57-61,814`) only via `get_power_status` (`operations.ts:929-930`) |
| Crew labour saved/required | no | no | no | `workforce-panel.tsx`; `crew-plan.ts:573-585` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The Water desk presents pivot uniformity and irrigation passes (`water-desk.tsx:377-388,834-870`) but has no controller concept: no timer, no armed chip, no work order and no link to the automation asset.
- `set_automation` is a specialist form; `triggerPct` and `amount` render as bare numeric fields with no unit, no hint and no default (`action-dialog.tsx:447-535`).
- Engine-created irrigation work orders (`automation.ts:517-690`) are only inspectable through the equipment booking board when a machine is bound (`equipment-desk.tsx:1145-1191`); the auto-created `proposed` order has no machine yet, so it appears nowhere.
- `activate_work_order` has no action-catalog entry and no UI at all, so a `needs_activation` order is a dead end for the player.
- There is no plan-queue chip for work orders; `PlanTray` holds only the player's own queued chores (`plan-tray.tsx:14-121`).
- The timer's moisture threshold is invisible: nothing shows the current field moisture against the 40% trigger before the night runs (`water-desk.tsx` has the moisture but no threshold line).
- The two effects are collapsed into the generic rule line; there is no pivot-tuning sub-card and no timer sub-card (`automation-plan.ts:193-237`).
- Water availability is not checked per run in the UI; the engine checks capacity when the work order is activated, not when it is proposed.
- `WorkforcePanel` has no automation hours line and no work-order capacity line (`workforce-panel.tsx`).

## Proposed UX

- **Irrigation card (Holdings > Machinery > Automation):** condition bar with a 10% marker, `2 kW` chip, rule chip (`Irrigation timer` bound / `No rule - idle`), pivot target, and two distinct sub-cards beneath it.
- **Pivot tuning sub-card:** "Uniformity +2 per night", current uniformity with a small radial gauge, the target pivot or a `No pivot assigned` warning with "Assign pivot".
- **Timer sub-card:** two labelled inputs - `Water when moisture falls below 40%` (percent) and `Apply 6 mm` - with a live line "Field F1 is at 38% - the next night will book a run", an `Armed` chip, and the last work order it created.
- **Work-order card (Home, beside the chores):** `Irrigate 6 mm · Field F1 · 12 ac · ~290,000 L` with a status chip (`Needs activation` / `Active` / `Done`), a water note (`Water right: 1.2 M L available` or `No water - see water rights`), and `Activate run` / `Cancel`.
- **Field moisture strip:** on each field tile, a thin bar with the current moisture, a tick at the configured threshold and a small droplet icon; the same strip on the field card.
- **Purchase dialog:** capital, annual upkeep, 2 kW, irrigated acres vs the 40-acre minimum, cap `n/20`, and two bullets - "Tunes pivot uniformity each night" and "Books a watering when the field is dry - you still activate it".
- **Primary flow:** Water desk -> irrigation empty state -> buy -> bind `irrigation_timer` -> set 40% / 6 mm -> the work-order card appears at 38% -> activate -> field moisture rises -> uniformity ticks up overnight -> service alert at 10%.

## Data and server needs

- Add an `automation` block to `TurnContext`: assets with condition, `serviceDue`, `serviceCostCents`, `powerKw`, bound rule and target, plus rules with `kind`, `triggerPct`, `amount`, `fieldId` and `enabled`.
- Project engine work orders that were created by automation (`WO-AUTO-…`) with `operation`, `status`, `fieldId`, `acres`, planned mm, machine/operator binding and `enablingTool` (`automation.ts:517-690`).
- Expose the timer evaluation for the coming night: current `moisturePct`, threshold, whether a run would be booked, and why not (`above_threshold`, `already_scheduled`, `power_unavailable`, `automation_stale`).
- Expose the pivot tuning result per field (`pivotUniformityPct` before/after) and the `AUTOMATION_NO_PIVOT` note.
- Return purchase preview details from `buy_automation`: capital, maintenance, kW, scale gate, hours saved/required, and the two effect descriptions.
- Surface run-specific water availability from the water-plan/rights projection (`water-plan.ts:250-330`) so activation can be blocked with a real reason.

## Accessibility

- Keyboard path: Irrigation card -> timer inputs -> work-order card -> activate; the ActionDialog traps focus (`action-dialog.tsx:64`) and Escape closes (`GameScreen.tsx:607-620`).
- Percent and mm inputs carry unit suffixes and `aria-describedby` hints; the moisture strip has a text label "38% (threshold 40%)".
- Uniformity and moisture charts have text summaries; colour is never the only signal for `Needs activation`.
- Tabular figures for %, mm, acres and litres; mm is always labelled as depth, litres as volume.
- Reduced motion disables the pivot animation and the strip fill, keeping the numeric update.

## Player mental model and learnability

- **Prerequisites:** the student knows fields need water, a pivot waters a field, and soil can be wet or dry.
- **Likely misconception:** the controller does one thing, or waters automatically. It has two effects - pivot tuning and the timer - and activation is still a player step; the UI must never merge them into "irrigation improved".
- **First success:** set 40% and 6 mm, see a work order appear at 38%, activate it and watch the field moisture rise.
- **Teaching order:** the two effects -> threshold and amount -> the work order and `needs_activation` -> water availability -> power and service.
- **Safe practice:** it appears only after the player owns an irrigated field and a pivot, so manual watering is already familiar.

## Usability risks

- **Assuming water will be applied automatically** - prevention: the work-order card says `Needs activation` and shows the Activate button; recovery: the card explains that activation applies the water.
- **Tuning without a pivot** - prevention: the tuning sub-card shows `No pivot assigned`; recovery: "Assign pivot" links to machinery.
- **A threshold that never triggers or always triggers** - prevention: hints under each input ("water when below 40%") and the moisture tick shown against it; recovery: the strip previews the effect before the next night.
- **Ignoring water rights (trust risk)** - prevention: the run preview shows volume and availability before activation; recovery: `See water rights` when unavailable.

## Emotional experience and pacing

- **Before:** hope for set-and-forget.
- **During:** trust building as the timer books runs and uniformity ticks up.
- **After:** satisfaction when the field moisture holds without hand-watering.
- **Peak and ending:** the first automatic work order is the peak; the season moisture summary is the ending. Remove complacency - `Needs activation` must stay visible.

## Juice and feedback moments

- **Work order created** (level 1): the plan-queue chip appears with amount and moisture; reduced motion: instant chip; sound: none.
- **Uniformity tick** (level 1): the pivot score nudges up one point per night; reduced motion: numeric update; sound: none.
- **Activation** (level 2): the field moisture strip rises after the run; reduced motion: instant strip; sound: opt-in sprinkler patter.

## Open questions

- Will students activate a work order every time, or does the timer need an opt-in auto-activate mode?
- Is uniformity understandable as a concept, or does it need a visual before/after?
- Do two sub-cards confuse more than one card with two labelled rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, bind, set a threshold and activate a run without opening More tools.
- [ ] Pivot tuning and the timer work order are shown as separate effects.
- [ ] A missing pivot is surfaced instead of silently doing nothing.
- [ ] The 40% / 6 mm defaults are visible and editable with units.
- [ ] Water unavailability blocks the run with a reason and an enabling action.
- [ ] Power loss and worn condition stop the controller with a next action.
- [ ] The 40-acre minimum and cap are enforced with clear messages.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- Uniformity gain, condition decay, power gating and the timer's exact behavior are engine rules (`automation-effects.ts:411-463`, `automation.ts:517-690`).
- Water rights, well capacity and pivot state come from the water and machinery systems.
- Soil moisture and weather come from the environmental systems.
- Work-order scheduling and operator qualification are scheduler truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - automation asset cards
  - nightly log
- **Still open** (this report's own Gaps):
  - The Water desk presents pivot uniformity and irrigation passes (`water-desk.tsx:377-388,834-870`) but has no controller concept: no timer, no armed chip, no work order and no link to the automation asset. - _likely addressed - verify_ (wave: "automation asset cards")
  - `set_automation` is a specialist form; `triggerPct` and `amount` render as bare numeric fields with no unit, no hint and no default (`action-dialog.tsx:447-535`). - still open
  - Engine-created irrigation work orders (`automation.ts:517-690`) are only inspectable through the equipment booking board when a machine is bound (`equipment-desk.tsx:1145-1191`); the auto-created `proposed` order has no machine yet, so it appears nowhere. - still open
  - `activate_work_order` has no action-catalog entry and no UI at all, so a `needs_activation` order is a dead end for the player. - still open
  - There is no plan-queue chip for work orders; `PlanTray` holds only the player's own queued chores (`plan-tray.tsx:14-121`). - still open
  - The timer's moisture threshold is invisible: nothing shows the current field moisture against the 40% trigger before the night runs (`water-desk.tsx` has the moisture but no threshold line). - still open
  - The two effects are collapsed into the generic rule line; there is no pivot-tuning sub-card and no timer sub-card (`automation-plan.ts:193-237`). - still open
  - Water availability is not checked per run in the UI; the engine checks capacity when the work order is activated, not when it is proposed. - still open
  - `WorkforcePanel` has no automation hours line and no work-order capacity line (`workforce-panel.tsx`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
