# Grain dryer controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-06-grain-dryer-controller.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine has a complete dryer story: 900,000¢ capital, 70,000¢/yr service, 8 kW, a 60-grain-acre gate, `overnight_work_continuation`, and a nightly receipt-style notice "Dryer controller accepted N bu across M lot(s) within Bh (cap X bu) for Yc metered fuel" (`src/farmbench/engine/automation-profiles.ts:118-127`, `src/farmbench/engine/automation-effects.ts:994-995`). The frontend classifies those notices (`src/_astro/src/game/automation-plan.ts:354-364`, `:391-397`) and renders installed automation cards and a nightly log (`src/_astro/src/components/game/equipment-desk.tsx:2310-2452`, `:2585-2647`), with storage/processing desks elsewhere. Missing are the player-facing planner and the honesty rails: no lot picker carrying moisture and bushels, no bounded bushels slider with a per-call cap, no 15% target line on a gauge, no maximum-air-temperature limit, no wet-grain alert, and no statement that derived fuel lines are estimates until the batch settles. The generic rule summary for `overnight_work_continuation` does not mention drying at all (`automation-plan.ts:717-718`).

## What the prompt asks for

- Moisture as the number that matters: wet grain in, 15% target out, fuel and delivery cost shown.
- Drying is limited: per-call bushel cap and maximum air temperature; cannot dry everything at once or too hot.
- Skipping drying risks spoilage and mycotoxin; a wet-grain alert names the lot and moisture.
- Costs come only from published fuel and delivery figures; derived lines marked "(estimate)", never invented rates.
- Upkeep: 8 kW, condition wear, 70,000¢ service, 10% marker, 60-acre gate.
- Controllers card, dryer batch planner (lot picker, moisture gauge, bushel slider, cost preview), heat note, wet-grain alert.
- Buy/bind/plan batch/service/sell verbs with previews and receipts; rejected batch leaves the lot unchanged.
- AI cockpit: batch sizing, moisture target and temperature-limit respect.
- Accessibility: gauge paired with a number, icon+text warnings, tabular units, Escape with discard guard, 360 px stacking, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Installed controller card (condition/10%/8 kW/rule/last run) | partial | partial | no | `equipment-desk.tsx:2310-2452`; gauge `target={10}` `:2379-2390`; kW `:2370-2372` |
| Dryer batch notice with bushels and fuel | partial | partial | no | engine notice `automation-effects.ts:994-995`; log passthrough `automation-plan.ts:406-409` |
| Dryer batch planner (lot, moisture, bushels, cost) | no | no | no | no `dry_batch` form in `action-catalog.ts`; storage/processing desks are read-mostly |
| 15% target on a moisture gauge | no | no | no | `MetricGauge` supports a target `components/common/game-ui.tsx:138-202`; no dryer use |
| Per-call bushel cap / temperature limit | no | no | no | `MAX_DRYER_BUSHELS_PER_CALL` in engine notice `automation-effects.ts:995`; no UI bound |
| Wet-grain alert on storage card | no | no | no | no wet-grain projection; `storage-desk.tsx` has no such alert |
| Published fuel/delivery rates only | no | partial | no | metered fuel cents published `automation-effects.ts:995`; no preview line |
| Estimate vs settled cost labelling | partial | partial | no | generic estimate key `preview-ticket.tsx:56`; no batch-specific "(estimate)" |
| No-dryer / no-fuel no-op honesty | partial | partial | no | no-op codes `automation-plan.ts:341-344`; messages `automation-effects.ts:791-792`, `:890-891` |
| Service 70,000¢ / 60-acre gate / cap | no | partial | no | profile `automation-profiles.ts:118-127`; gate on refusal only |
| Nightly ran / did-not-run log | partial | partial | no | `automationLogEntries` `automation-plan.ts:381-421`; rendered `equipment-desk.tsx:2585-2647` |
| Rejected batch leaves lot unchanged | no | partial | no | engine idles with notice (`automation-effects.ts:790-902`); no UI rejection copy |
| Empty state with cost and acre gate | no | no | no | generic `equipment-desk.tsx:2184-2187` |
| AI batch sizing / target / temperature | no | no | partial | tool-name trace `decision-trace-panel.tsx:86-103` |

## Gaps

- No batch planner. `action-catalog.ts` has no `dry_batch` chore; the storage and processing desks do not expose a lot picker with moisture, a before/after gauge, a capped bushel slider or a cost preview. The engine already settles batches (`automation-effects.ts:994-995`), so this is a pure presentation gap.
- The 15% target is not drawn. `MetricGauge` accepts a `target` marker (`components/common/game-ui.tsx:138-202`, `:171`) but no moisture gauge exists; the prompt's central number is absent.
- Cap and heat limit are invisible. The engine reports a cap in its notice (`automation-effects.ts:995`) but no slider bound or safe air-temperature default appears in the UI; a "Drying air above 60°C risks heat damage" gate cannot be shown.
- No wet-grain alert on the storage card, so spoilage cannot be taught before the loss.
- Cost honesty is split. The gate computes a metered fuel figure (`automation-effects.ts:995`) but the UI has no preview that marks derived lines "(estimate)" until settlement; the generic estimate matcher (`preview-ticket.tsx:56`) is not wired to a batch surface.
- No-op accuracy: `AUTOMATION_DRYER_UNSERVICED` is in the frontend no-op set (`automation-plan.ts:344`) but the engine idles with `AUTOMATION_NO_DRYER`/`AUTOMATION_NO_DRYER_FUEL` (`automation-effects.ts:791-792`, `:890-891`); the label mapping is partial and the enabling action is not surfaced.
- The `overnight_work_continuation` summary says only "Keeps a bound work order running through the Night" (`automation-plan.ts:717-718`) — no drying-specific meaning.
- Empty state is generic (`equipment-desk.tsx:2184-2187`); AI view is tool names only (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **Grain handling card** in Holdings with the wet-grain alert: "Lot X at 22% moisture — dry it before it spoils", a condition + 10% marker, 8 kW chip, `overnight_work_continuation` chip, last batch line with bushels and fuel, and a "Plan batch" button that opens the planner with that lot preselected.
- **Dryer batch planner** (new Manual entry + Guided Farm action): a lot picker carrying moisture % and bushels, a moisture gauge with a wet band and a read-only 15% target line, a bushels slider bounded 0 to the per-call cap with unit `bu`, an air-temperature number bounded to the dryer's min/max with the safe value defaulted and a heat note ("above the limit risks heat damage"), and a live cost preview in fuel gallons and delivery cost — every derived line marked "(estimate)".
- **Deal before the button**: "22% → 15% on 1,200 bu — N gal fuel + delivery X¢ (estimate) — cash after Y¢ — cap Z bu beside slider."
- **Receipt stage** (reuse `action-dialog.tsx:115`, `:493`): bushels dried, moisture before → after, settled gallons and cost, and storage destination; kept on the planner until dismissed and posted to the journal.
- **Warnings/chips**: over cap → "Review batch" splits; over heat → "Lower temperature" resets; no power → "Check power"; worn → "Service"; missing moisture → "not available" and the planner never calls it safe.
- **Buy/Service/Sell dialogs**: capital 9,000.00, 70,000¢ service, 8 kW, 60 grain acres, cash before → after, receipts; resale unbinds the rule.
- **Empty state**: "No dryer controller. Wet grain can spoil; it costs 9,000.00 and needs 60+ grain acres."
- **AI cockpit**: job card with batch size, target moisture, temperature respect and resulting fuel cost, at level 0-1.

## Data and server needs

- Publish a `dry_batch` chore with the lot picker, moisture/bushels facts, bounded slider and air-temperature limit; the engine already computes the result (`automation-effects.ts:994-995`).
- Publish the 15% target and per-call bushel cap as structured fields so `MetricGauge` can draw the target and the slider can clamp.
- Publish the maximum drying air temperature (and safe default) as a projectable field; do not invent a threshold in the UI.
- Publish a wet-grain alert with lot id/name and moisture on the storage projection.
- Publish fuel gallons and delivery cost as published constants; where only a rate exists, project "estimated from fuel price" rather than a fabricated per-point fee.
- Align `automation-plan.ts:341-344` no-op codes with engine idle codes (`automation-effects.ts:791-792`, `:890-891`, `:902`) and attach enabling actions.
- Publish the 60-acre gate, 8 kW and service fee to the buy form from `automation-profiles.ts:118-127`, not only on refusal.
- Redaction: lot ids are hover titles; labels are "Wet lot — 22% moisture, 1,200 bu."

## Accessibility

- Keyboard path: Office → Grain handling card → planner → dialog; focus starts on the lot picker, Escape closes with a discard guard naming unsaved bushels, focus returns to the wet-grain alert (`action-dialog.tsx:264`, `:312-314`).
- Moisture gauge is paired with a number; `MetricGauge` `aria-valuetext` (`components/common/game-ui.tsx:192`) should read "22% of 100 (target 15%)" plus the wet band.
- Warnings use icon + text; bushels, %, gallons and money use `tabular-nums` with units.
- Reduced motion disables dryer animation; at 360 px the gauge, slider and cost lines stack in one column with no horizontal overflow, slider/steppers keep 44 px targets, axe clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils, dry grain stores, and drying costs fuel.
- **Likely misconception:** more heat and more bushels always dry better. Both are capped — per-call bushels and max air temperature — and the planner must state both before the batch is set.
- **First success:** dry one wet lot from 22% to 15% and read the fuel/delivery cost on the journal line.
- **Teaching order:** wet-grain risk → 15% target → bushel cap → temperature limit → cost and storage.
- **Safe practice:** appears with the first wet harvest; the manual dryer batch action stays available beside the controller (it must be added to the catalog).

## Usability risks

- **Overloading a batch** - prevention: capped slider with the limit shown; recovery: "Review batch" explains the split.
- **Drying too hot** - prevention: heat note marks the max as a safety limit; recovery: blocked entry explains heat damage.
- **Inventing costs** - prevention: show only published fuel/delivery figures; recovery: when no rate exists say "cost estimated from fuel price."
- **Leaving wet grain to spoil** - prevention: wet-grain alert names lot and moisture; recovery: planner opens with that lot preselected.
- **Trust risk — estimated fuel dressed as settled** - prevention: every derived line marked "(estimate)" until settlement; recovery: journal shows what was actually charged.
- **A batch blocked with an invisible reason** - prevention: Review states cap/heat/power/worn and the fix; recovery: split or reset to safe temperature.
- **A missing moisture reading read as dry** - prevention: "not available," never 0% or safe; recovery: storage card keeps the warning.

## Emotional experience and pacing

- **Before:** urgency — the harvest is wet and the clock is running.
- **During:** focused planning of bushels, moisture and cost.
- **After:** relief as the gauge reaches safe storage.
- **Peak and ending:** the gauge landing on 15% is the peak; the safe-storage confirmation is the ending. Remove panic — the spoilage warning must come before the loss.

## Juice and feedback moments

- **Moisture drop** (level 2): the gauge eases from the wet band to the 15% line while fuel cost posts; reduced motion: instant values; sound: low dryer hum, opt-in.
- **Batch preview** (level 1): bushels, before/after moisture and gallons appear together; reduced motion: same; sound: none.
- **Wet-grain alert** (level 1): an amber storage-card warning, not alarm red; reduced motion: same; sound: none.

## Open questions

- Do students read moisture % as water content or a quality score?
- Is the temperature limit a real choice or just a guardrail?
- Should the dryer ever run overnight unattended, or does that remove the planning?

## Acceptance criteria

- [ ] A student can buy, bind and dry a lot without reading JSON or a tool name.
- [ ] Drying shows a preview of bushels, moisture change and cost, and requires confirmation.
- [ ] The result appears in the journal/inbox and the lot's moisture updates.
- [ ] The 15% target is visible on the gauge; per-call cap and temperature limit enforced with explanations.
- [ ] Fuel and delivery costs come from published values, never invented rates.
- [ ] Power loss and worn condition stop drying with a next action; wet grain warned before spoilage.
- [ ] The planner's bushels and air-temperature fields are bounded and unit-labelled; derived figures marked estimates.
- [ ] The receipt reports settled moisture, gallons and cost; a rejected batch leaves the lot unchanged.
- [ ] A lot with missing moisture says "not available."
- [ ] At 360 px the planner does not overflow and axe is clean with it open.
- [ ] A test would fail if the 15% target or bushel cap disappeared from the planner.

## Core dependencies (out of scope)

- Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules (`automation-effects.ts:663-995`).
- Grain moisture, lot values and storage capacity come from the grain/storage systems; fuel prices are catalog values.
- Power comes from the power system; the UI reads the seam (`power-panel.tsx:130-285`).
