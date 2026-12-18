# Irrigation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-05-irrigation-controller.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and unusual in that the engine already tells the player the exact thing the prompt most wants separated. The delivered notice says "Irrigation controller improved uniformity on N pivot(s); this tuning is separate from the `irrigation_timer` work order, which still needs `activate_work_order` to deliver field water" (`src/farmbench/engine/automation-effects.ts:652-653`), and the frontend publishes a matching plain-language rule summary at `src/_astro/src/game/automation-plan.ts:709-710`. The installed-asset card carries condition + 10% marker, 2 kW, rule, target, last run and labour (`src/_astro/src/components/game/equipment-desk.tsx:2310-2452`), and an irrigation-pass wizard exists (`src/_astro/src/components/game/irrigation-pass-wizard.tsx`). What is missing is the controller-side expression: there are no two sub-cards (pivot tuning vs timer), no bounded 0-100% / 0-50 mm threshold controls with defaults 40% and 6 mm, no work-order chip in the plan queue that reads "Waiting to activate", and no receipt joining millimetres applied, water drawn and new moisture. The work-order board prints the raw engine status word (`src/_astro/src/components/game/work-orders-desk.tsx:279-281`, `:402`).

## What the prompt asks for

- Two separate effects: pivot tuning (uniformity improves each night) and the irrigation timer (threshold + amount create a work order).
- Bounded threshold (0-100%, default 40%) and amount (0-50 mm, default 6 mm) with unit chips and a live sentence.
- Work-order status in words ("Waiting to activate"), not the raw `needs_activation` code; activate applies the water.
- Respect water: runs compete with water rights, well capacity and the pivot.
- Upkeep: 2 kW, condition wear, 90,000¢ service, 10% marker, 40 irrigated-acre gate with pivot required.
- A controller card, pivot tuning sub-card, timer sub-card, work-order card and power card.
- Warnings: no pivot, no water, rule unbound, no power, worn out.
- Previews: water volume, cost, threshold against current moisture; receipts: mm applied, water drawn, new moisture.
- AI cockpit: threshold chosen, work order created, uniformity change.
- Accessibility: percent/mm tabular, chart text summaries, Escape with discard guard, 360 px stacked sub-cards, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Installed controller card (condition/10%/2 kW/rule/last run) | partial | partial | no | `equipment-desk.tsx:2310-2452`; gauge `target={10}` `:2379-2390`; kW `:2370-2372` |
| Two effects kept separate in copy | partial | partial | no | `RULE_SUMMARIES.irrigation_timer` `automation-plan.ts:709-710`; engine notice `automation-effects.ts:652-653`; no UI sub-cards |
| Plain-language rule summary | partial | partial | no | `ruleSummary` `automation-plan.ts:727-732` |
| Threshold % and amount mm bounded controls | no | no | no | `ruleEditPrefill` carries `triggerPct`/`amount` `automation-plan.ts:703-704`; no form control in `action-fields.ts` |
| Defaults 40% / 6 mm and live sentence | no | no | no | no default published in UI; `action-fields.ts` has no `irrigation_timer` entry |
| Work-order chip with player-word status | no | partial | no | raw status `work-orders-desk.tsx:279-281`, `:402`; no "needs_activation" translation |
| Activate run and receipt (mm, water, new moisture) | partial | partial | no | `activate_work_order` implied in notice `automation-effects.ts:653`; irrigation wizard `irrigation-pass-wizard.tsx` |
| Pivot tuning line / uniformity score | no | partial | no | engine notice names pivots `automation-effects.ts:652-653`; no score view in desk |
| No-pivot warning | partial | partial | no | engine no-op code `AUTOMATION_NO_PIVOT` `automation-plan.ts:340`; message `automation-effects.ts:623-624`; not on card |
| Current moisture beside threshold | partial | partial | no | field moisture in `field-ops-plan.ts`/`field-desk.tsx`; no join to controller card |
| Water rights / well capacity check | partial | partial | no | water desk `water-desk.tsx`; no join to run preview |
| Power 2 kW / reserve | partial | partial | no | kW chip `equipment-desk.tsx:2370-2372`; seam `power-panel.tsx:130-285` |
| Service 90,000¢ / 40-acre gate / cap | no | partial | no | profile `automation-profiles.ts:106-116`; gate on refusal only |
| Empty state with cost and acre gate | no | no | no | generic `equipment-desk.tsx:2184-2187` |
| AI threshold / work order / uniformity | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- No threshold/amount controls. `ruleEditPrefill` can carry `triggerPct` and `amount` (`automation-plan.ts:703-704`) but `action-fields.ts` publishes no `irrigation_timer` form, so a player cannot set 40% / 6 mm with units and a live sentence.
- No sub-cards. The two effects exist in engine copy (`automation-effects.ts:652-653`) but the desk renders one generic installed card (`equipment-desk.tsx:2339-2449`); a vague "irrigation improved" message is still possible if the log is read alone.
- Work-order status is raw. `work-orders-desk.tsx:279-281` groups by engine status and `:402` prints it verbatim; no "Waiting to activate" chip and no plan-queue amount/moisture chip.
- No receipt. The engine message promises a work order but the UI has no structured `mm applied / water drawn / new moisture` record; `automationLogEntries` only carries `day`, `code`, `message`, `outcome` (`automation-plan.ts:399-415`).
- Uniformity score is invisible. The notice says it improved uniformity on N pivots (`automation-effects.ts:652-653`), but there is no score or "+2 per night" line anywhere in the frontend.
- The no-pivot warning is engine-only (`automation-plan.ts:340`, `automation-effects.ts:623-624`); the card shows "Target: none bound" (`equipment-desk.tsx:2394`) which conflates no pivot with no field.
- The generic rule drawer can say "No rule" for a bound controller (`equipment-desk.tsx:2222-2226`, `:2255-2307`; `automation-plan.ts:195-239`).
- Empty state is generic (`equipment-desk.tsx:2184-2187`); AI view is tool names only (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **Irrigation card in Holdings** with **two sub-cards**, replacing the single generic row:
  - *Pivot tuning*: "Uniformity +2 per night", current uniformity score, "no pivot — tuning cannot run" warning when none assigned, last tune line.
  - *Timer*: bounded trigger % (0-100, default 40, step 1) and amount mm (0-50, default 6, step 1) with unit chips and the live sentence "Water when the field falls below 40%; apply 6 mm." Field/pivot is a name picker.
- **Controller card**: condition + 10% marker, 2 kW chip, `irrigation_timer` summary (`automation-plan.ts:709-710`), armed chip, "Last run: tuned N pivots / no pivot" and "0.5 h/day saved · 0.25 h still needed."
- **Work-order card / plan-queue chip**: "Irrigate 6 mm on F-003 at 38% moisture — Waiting to activate", with an Activate button. Translate `needs_activation` to "Waiting to activate" everywhere (`work-orders-desk.tsx:279-281`, `:402`); the engine wording in `automation-effects.ts:653` is the model to follow.
- **Run preview**: mm, field name, approximate water units, availability against water rights/well capacity, cash before → after; receipt: mm applied, water drawn, field's new moisture — kept on the work-order card until dismissed.
- **Warnings** as persistent chips with enabling actions: "No pivot → Assign pivot", "No water → See water rights", "No rule → Bind rule", "No power → Check power", "Worn out → Service".
- **Buy/Service/Sell dialogs**: capital 12,000.00, 90,000¢ service, 2 kW, 40 irrigated acres with a pivot, cash before → after, receipts, resale unbinding the rule.
- **Empty state**: "No irrigation controller. Without one you water by hand; it costs 12,000.00 and needs 40+ irrigated acres with a pivot."
- **AI cockpit**: job card with the chosen threshold/amount, the work order it created and the uniformity change, at level 0-1.

## Data and server needs

- Publish an `irrigation_timer` schema form for `triggerPct` and `amount` with defaults and bounds; `automation-plan.ts:703-704` already carries the keys but `action-fields.ts` does not.
- Publish a per-pivot uniformity score and a structured no-pivot flag distinct from "no target" (`equipment-desk.tsx:2394`).
- Publish a player-word status mapping for work orders (`needs_activation` -> "Waiting to activate") at the wire or projection layer so both the plan queue and the work-order board use it (`work-orders-desk.tsx:279-281`, `:402`).
- Publish a run receipt with mm, field, water units and new moisture; join the water desk's rights/capacity (`water-desk.tsx`) to the preview.
- Fix the last-run join for rule-bound nights (`observe-views.ts:2731-2734`).
- Publish the 40-acre pivot-gated cap to the buy form from `automation-profiles.ts:106-116`, not only on refusal.
- Redaction: field/pivot ids are hover titles; labels are "Field F-003 · North pivot."

## Accessibility

- Keyboard path: Office → Equipment → Irrigation card → timer/service/activation dialog; Escape with discard guard, focus returns to the sub-card that opened it (`action-dialog.tsx:264`, `:312-314`).
- Percent and mm use `tabular-nums` with unit chips; moisture/uniformity charts need text summaries (the apiary desk's "readings, not projections" note is a good pattern).
- Reduced motion disables the pivot animation; at 360 px the two sub-cards, threshold, amount and work-order chip stack in one column with no horizontal overflow; slider/steppers/Activate keep 44 px targets; axe clean with the timer dialog open.
- `MetricGauge` (`components/common/game-ui.tsx:138-202`, `:192`) should announce the 10% service marker alongside condition.

## Player mental model and learnability

- **Prerequisites:** fields need water, a pivot waters a field, and soil can be wet or dry.
- **Likely misconception:** the controller does one thing. It tunes the pivot *and* books a timer work order; the UI must never merge them. The engine already separates them (`automation-effects.ts:653`) — the UI must follow.
- **First success:** set 40% / 6 mm, watch a work order appear at 38% moisture, activate it, see uniformity tick up.
- **Teaching order:** the two effects → threshold and amount → work order and "Waiting to activate" → water availability → power and service.
- **Safe practice:** appears once the player owns an irrigated field and pivot; manual watering is learned first through the irrigation pass wizard.

## Usability risks

- **Assuming water applies automatically** - prevention: chip says "Waiting to activate" and Activate is the only way water moves; recovery: card explains activation.
- **Tuning without a pivot** - prevention: pivot sub-card shows "no pivot"; recovery: "Assign pivot" links to machinery.
- **Setting a threshold that never triggers** - prevention: plain hints and current moisture beside the input; recovery: moisture strip shows effect before the next window.
- **Ignoring water rights** - prevention: run preview shows volume and availability; recovery: "See water rights."
- **Trust risk — work order read as already watered** - prevention: "Waiting to activate" chip and receipt after activation; recovery: card explains the state.
- **A missing moisture reading read as 0%** - prevention: "not available" and the timer holds rather than firing; recovery: field strip links to the scout reading.

## Emotional experience and pacing

- **Before:** hope for set-and-forget watering.
- **During:** trust building as the timer books runs and uniformity ticks up.
- **After:** satisfaction when moisture holds without hand-watering.
- **Peak and ending:** the first automatic work order is the peak; the season moisture summary is the ending. Remove complacency — the "needs activation" step must stay visible.

## Juice and feedback moments

- **Work order created** (level 1): the plan-queue chip appears with amount and moisture; reduced motion: instant chip; sound: none.
- **Uniformity tick** (level 1): the pivot score nudges up one point per night; reduced motion: numeric update; sound: none.
- **Activation** (level 2): the field moisture strip rises after the run; reduced motion: instant strip; sound: opt-in sprinkler patter.

## Open questions

- Will students activate every work order, or does the timer need an auto-activate mode?
- Is uniformity understandable as a concept, or does it need a visual?
- Do two sub-cards confuse more than one card with two rows?

## Acceptance criteria

- [ ] A student can buy, bind, set a threshold and activate a run without reading JSON or a tool name.
- [ ] Purchase, threshold change and run activation show a preview and confirmation.
- [ ] The timer work order and uniformity change appear in the journal/inbox.
- [ ] Pivot tuning and the timer work order are shown as separate effects, matching `automation-effects.ts:653`.
- [ ] A missing pivot is surfaced instead of silently doing nothing.
- [ ] Threshold/amount defaults are visible and editable; water unavailability blocks with a reason.
- [ ] Power loss and worn condition stop the controller with a next action; 40-acre gate enforced.
- [ ] The work order reads "Waiting to activate," never the raw code.
- [ ] The run preview states mm, field, water volume and availability; receipt reports what was applied.
- [ ] At 360 px the sub-cards and dialogs do not overflow and axe is clean with the timer dialog open.
- [ ] A test would fail if the two effects merged into one "irrigation improved" message.

## Core dependencies (out of scope)

- Uniformity gain, condition decay, power gating and the timer's exact behavior are engine rules (`automation-effects.ts:618-656`, `automation-profiles.ts:106-116`).
- Water rights, well capacity and pivot state come from the water and machinery systems; soil moisture and weather from environmental systems.
- Work-order activation is a scheduler authority; the UI reads and requests it, it does not settle it.
