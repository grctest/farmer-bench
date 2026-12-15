# Grain dryer controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-06-grain-dryer-controller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dryer asset and its controller exist (900,000¢ capital, 70,000¢ annual maintenance, 8 kW, 0.5 h saved, 0.25 h kept, 60-acre gate, `overnight_work_continuation` rule), the Equipment desk shows the dryer's throughput, fuel rate, condition and fuel on hand, and a `Dry stored grain` catalog action exposes a target-moisture field; but there is no batch planner, no moisture gauge with the 15% target or wet band, no bushels cap or air-temperature control on screen, and the desk itself says the batch queue is not persisted - so the overnight drying story has no surface of its own.

## What the prompt asks for

- Moisture as the number that matters: wet grain in, a 15% target out, and the cost of drying shown in fuel and delivery.
- Drying shown as limited: a maximum bushels per call and a maximum air temperature.
- The danger of skipping it: wet grain held too long risks spoilage and mycotoxin.
- Honest economics from published fuel and delivery figures, never invented rates.
- Upkeep: 8 kW, condition wear, 70,000¢ service.
- A Grain-handling card, a Dryer batch planner in the action catalog, and a wet-grain alert on the storage card.
- A manual dryer batch tool with its schema form.
- The planner's controls: a lot picker carrying moisture and bushels, a bushels slider capped at the per-call maximum, a bounded air-temperature field defaulted to the safe value, and the 15% target as a read-only gauge line.
- A moisture gauge with a wet band, a heat note for the maximum air temperature, a wet-grain alert naming the lot, and an empty state.
- A preview: bushels, moisture before -> after, fuel gallons, delivery cost, cash after; derived lines marked "(estimate)".
- A receipt: bushels dried, moisture before -> after, fuel and delivery settled, and where the lot is stored; a rejected batch leaves the lot unchanged.
- Journal and inbox lines after the batch, and warnings for over-cap, too hot, no power, worn out and rule unbound.
- The 60-acre minimum, cap, labour saved/remaining, and resale updating cash and NAV once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Controller card: condition + 10% marker, 8 kW, rule chip, last run | partial | partial | no | asset card `equipment-desk.tsx:2175-2272`; gauge `:2204-2215`; power badge `:2195-2197` |
| Dryer asset facts (throughput, fuel rate, condition, fuel on hand) | partial | partial | no | dryer block `equipment-desk.tsx:2488-2534`; view `protocol.ts:2913-2922` |
| Batch planner with lot picker, moisture gauge, wet band and 15% line | no | no | no | no planner anywhere; desk note "Batch queue is not persisted yet, so only the asset is shown." `equipment-desk.tsx:2530-2532` |
| Bushels slider capped at the per-call maximum | no | no | no | engine cap `drying.ts:1124-1133`, `:375-381`; not in the UI |
| Air-temperature field with a safety limit | no | no | no | `airTemperatureC` is projected (`protocol.ts:2919`) but never rendered; heat plan `drying.ts:1194-1210`, `:1085-1095` |
| 15% target visible | partial | partial | no | target-moisture input min 8 / max 25 / default 15 `action-fields.ts:719-726`; `dry-grain` catalog `action-catalog.ts:830-837` |
| Wet-grain alert on the storage card | partial | partial | no | wet-lot table with moisture and wet hours `storage-desk.tsx:815-885`; wet-holding watch `:128-145`, `:752`; no alert with a lot CTA |
| Spoilage danger explained | partial | partial | no | sale-gate moisture rows with a `manage_storage action:dry_batch` remedy `sale-estimate.ts:237-276` |
| Dryer-blocked reason (broken dryer) | partial | partial | no | engine `storage.ts:1200-1212`; block warning `equipment-desk.tsx:2525-2529` |
| Cost preview (fuel gallons + delivery) | no | partial | no | generic preview ticket `preview-ticket.tsx:145-200` over `dryBatch` data; no dedicated cash-after line |
| Receipt of bushels, moisture, gallons, cost, storage | partial | partial | no | generic receipt stage `action-dialog.tsx:880-960`; no moisture-before/after rows |
| Nightly drying log with cap and fuel | partial | partial | partial | notice text `automation-effects.ts:790-796`; log `automation-plan.ts:374-418`; day recap `day-recap-dialog.tsx:91-140` |
| No-op reported honestly (no dryer, no fuel, unserviced) | partial | partial | no | codes `automation-plan.ts:334-343`; messages `automation-effects.ts:594-607`, `:686-705` |
| 8 kW against supply | partial | partial | no | badge `equipment-desk.tsx:2195-2197`; `power-panel.tsx:182-247` |
| Condition wear and 70,000¢ service | partial | partial | no | `equipment-desk.tsx:2198-2215`, `:2241-2255`; prorated fee `automation-assets.ts:533-590` |
| 60-acre gate and cap visible before buying | no | no | no | refusal data only `operations.ts:700-730`; cap header `equipment-desk.tsx:2136-2141` |
| Buy verb with preview and confirmation | no | partial | no | no catalog entry; tool index over `buy_automation` `operations.ts:674-735` |
| Labour saved / still required in the crew panel | partial | partial | no | automation header `equipment-desk.tsx:2154-2159`; not in the People desk |
| Empty state naming cost and acre requirement | no | no | no | generic `equipment-desk.tsx:2009-2012` |
| AI batch sizing and moisture respect | no | no | no | trace names tools only `decision-trace-panel.tsx:70-90,135` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- There is no batch planner. The dryer block is a read-only definition list (`equipment-desk.tsx:2493-2524`) and explicitly says the batch queue is not persisted (`:2530-2532`), so no screen can show a queued or completed batch, the bushels slider, the wet band or the 15% target line.
- The manual drying form is thin: the `Dry stored grain` catalog action carries only `action`, `structureId`, `lotId` and `targetMoisturePct` (`action-fields.ts:715-726`, `action-catalog.ts:830-837`), while the engine's `dryBatch` also accepts `availableHours` and applies the per-call cap, heat-damage plan and moisture bands (`storage.ts:1143-1233`, `drying.ts:1097-1140`). Bushels and air temperature are unreachable from the UI.
- The dryer's air temperature is published (`protocol.ts:2919`) but never displayed, and the maximum safe drying temperature is not shown anywhere; the heat-damage math lives only in the engine (`drying.ts:1194-1210`, `:1085-1095`).
- The wet-grain alert is a table, not a call to action: the storage desk lists wet lots with moisture and wet hours (`storage-desk.tsx:815-885`) but does not name the lot in a warning, does not pre-select it in the dryer form, and does not say it risks spoilage or mycotoxin.
- No receipt reports the drying outcome in the prompt's shape: the generic receipt prints money lines only (`action-dialog.tsx:880-960`), so bushels dried, moisture before -> after, gallons used and where the lot is stored are missing.
- The nightly controller log prints one engine sentence with the cap and metered fuel (`automation-effects.ts:790-796`); it does not say per lot what was dried or what remains wet.
- The no-op codes are classified in the client (`automation-plan.ts:334-343`) but the execution reason for maxed or empty runs stays raw (`automation.ts:761-766`), and the day recap prints it (`day-recap-dialog.tsx:127-130`).
- The 60-acre gate, cap and 8 kW load appear only after a refusal (`operations.ts:700-730`); nothing previews the drying economics before buying.
- The dryer block's condition is a bare percentage with the out-of-service warning (`equipment-desk.tsx:2506-2529`); it has no gauge or 10% service marker like the automation asset card.
- Labour split is in the automation header only (`equipment-desk.tsx:2154-2159`), not the crew panel.
- No empty state or tutorial beat mentions drying (`tutorial.ts`, `hints.ts`, `suggestions.ts`).

## Proposed UX

- **Dryer batch planner** on the Grain handling / dryer card: a lot picker showing each wet lot's moisture and bushels, a moisture gauge with the wet band and a fixed 15% target line, a bushels slider capped at the engine maximum with the cap printed beside it, an air-temperature stepper bounded to the dryer's safe range and defaulted to it, and a cost block: fuel gallons, delivery cost, cash after - derived lines marked "(estimate)".
- **Wet-grain alert** on the storage card: "Lot G-14 at 22% moisture - dry it before it spoils", with the lot pre-selected when the planner opens.
- **Heat note** beside the temperature control: "Above 60°C risks heat damage - the engine will cap and mark the grade", and the blocked over-limit entry explained rather than silently clamped.
- **Preview and receipt**: "22% -> 15% on 1,200 bu - N gal fuel + delivery X¢ - cash after Y¢", then a receipt with bushels dried, moisture before -> after, gallons and cost settled, and the storage location; a rejected batch leaves the lot unchanged and says why.
- **Nightly line per lot**: "Day 12 · dryer controller dried 1,200 bu from 22% to 15% · 34 gal · 12,400¢" and "Lot G-20 still at 18% - next call" or "did not run - no fuel".
- **Controller card** with the condition gauge and 10% marker, 8 kW chip, rule chip in player words and last run; **empty state**: "No dryer controller. Wet grain can spoil; a controller costs 900,000¢ and needs 60+ grain acres."
- **Buy dialog**: capital, 8 kW against supply, live 60-acre check, cap, and what the controller does and does not do (it dries toward each crop's safe ceiling; it does not grade or sell).

## Data and server needs

- Persist and publish the drying batch queue so the planner and the receipt can read a finished batch (`equipment-desk.tsx:2530-2532` says it is not persisted).
- Publish the per-call bushel cap, dryer capacity, effective air temperature and the safe-temperature band on the dryer view so controls can be bounded (`protocol.ts:2913-2922` carries only some of them).
- Publish the fuel price and delivery cost inputs the preview needs, so the estimate is computed from catalog values, not a client guess.
- Publish per-lot drying results (bushels, moisture before/after, gallons, cost) in the nightly notice or a dedicated slice.
- Add `buy_automation` and richer `set_automation` catalog actions, and expose the 60-acre gate, cap and 8 kW as current state.
- Give the dryer card a real 10% condition gauge and service action, or link the dryer asset to the automation asset card.
- Surface the automation labour split where the crew panel reads labour.

## Accessibility

- Keyboard path: Office -> Equipment -> Grain handling -> lot picker -> bushels slider -> temperature -> Review -> Confirm; the action dialog traps focus and restores it (`action-dialog.tsx:217-230`).
- The moisture gauge is paired with a number and a unit (%; `storage-desk.tsx:36` already formats moisture); the 15% target is text, not a colour band alone.
- Bushels, gallons and money use tabular figures with units; the card mixes `money()` with bare kW and h/day today (`equipment-desk.tsx:2253`, `:2196`, `:2223`).
- Warnings use icon + text (`RiskBadge` `equipment-desk.tsx:2526-2528`).
- Reduced motion: no dryer animation; the moisture gauge jumps to the settled value.
- At 360 px the gauge, slider and cost lines stack in one column; sliders and steppers keep 44 px targets.
- Axe: the bushels slider needs `aria-valuetext` with the cap; a disabled Review must announce which limit blocked it.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils, dry grain stores, and drying costs fuel.
- **Likely misconception:** more heat and more bushels always dry faster and better. Both are capped - per-call bushels and maximum air temperature - and the planner states both before the batch is set.
- **First success:** dry one wet lot from 22% to 15% and read the fuel and delivery cost on the journal line.
- **Teaching order:** wet-grain risk -> the 15% target -> the bushel cap -> the temperature limit -> cost and storage.
- **Safe practice:** it appears with the first wet harvest, and the manual dryer batch stays available beside the controller.

## Usability risks

- **Overloading a batch** - prevention: the bushels slider is capped with the limit shown; recovery: "Review batch" explains the split.
- **Drying too hot** - prevention: the heat note marks the maximum temperature as a safety limit; recovery: a blocked over-limit entry explains heat damage and resets to safe.
- **Inventing costs** - prevention: only published fuel and delivery figures; recovery: when no rate exists, "cost estimated from fuel price" instead of a made-up fee.
- **Leaving wet grain to spoil** - prevention: the wet-grain alert names the lot and moisture; recovery: the planner opens with that lot selected.
- **An estimated cost dressed as settled** - prevention: every derived line marked "(estimate)" until the batch settles; recovery: the receipt and journal show what was charged.
- **A batch blocked with an invisible reason** - prevention: over cap, over heat, unpowered or worn - Review states which and the fix; recovery: split the load or lower the temperature.
- **A missing moisture reading read as dry** - prevention: "not available" and never "safe"; recovery: the storage card keeps the wet warning (`sale-estimate.ts:239-247` already treats a missing moisture as not published).

## Emotional experience and pacing

- **Before:** urgency - the harvest is wet and the clock is running.
- **During:** focused planning - bushels, moisture, cost.
- **After:** relief as the moisture gauge reaches safe storage.
- **Peak and ending:** the moisture gauge landing on 15% is the peak; the safe-storage confirmation is the ending. Remove panic - the spoilage warning comes before the loss.

## Juice and feedback moments

- **Moisture drop** (level 2): the gauge eases from the wet band to the 15% line while the fuel cost posts; reduced motion: instant values; sound: low dryer hum, opt-in.
- **Batch preview** (level 1): bushels, before/after moisture and gallons appear together; reduced motion: same; sound: none.
- **Wet-grain alert** (level 1): an amber storage-card warning, not alarm red; reduced motion: same; sound: none.

## Open questions

- Do students understand moisture percentage as water content or as a quality score?
- Is the temperature limit a real player choice or only a guardrail?
- Should the dryer ever run overnight unattended, or does that remove the planning?

## Acceptance criteria

- [ ] A student can buy, bind and dry a lot without reading JSON or a tool name.
- [ ] Drying shows a preview of bushels, moisture change and cost, and requires confirmation.
- [ ] The result appears in the journal and the lot's moisture updates.
- [ ] The 15% target is visible on the gauge.
- [ ] The per-call bushel cap is enforced and explained.
- [ ] The temperature safety limit is enforced with an explanation.
- [ ] Fuel and delivery costs come from published values, never invented rates.
- [ ] Power loss and worn condition stop drying with a next action.
- [ ] Wet grain left undried is warned about before spoilage.
- [ ] Resale updates cash and NAV once.
- [ ] The planner's bushels field is capped at the per-call maximum and the air temperature at the dryer's limit, both unit-labelled, with the 15% target visible.
- [ ] The preview shows moisture before and after, bushels, fuel gallons and delivery cost, with every derived figure marked as an estimate.
- [ ] The receipt reports the settled moisture, gallons and cost, and a rejected batch leaves the lot unchanged.
- [ ] A lot with a missing moisture reading reads "not available", never dry or 0%.
- [ ] At 360 px the planner does not overflow horizontally, and axe is clean with it open.

## Core dependencies (out of scope)

- Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules.
- Grain moisture, lot values and storage capacity come from the grain and storage systems.
- Fuel prices are catalog values.
- Power comes from the power system.
- Persisting the batch queue is an engine/state change before the planner can show history.
