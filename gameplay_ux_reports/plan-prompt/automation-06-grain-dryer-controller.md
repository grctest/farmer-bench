# Grain dryer controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-06-grain-dryer-controller.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the persisted dryer asset is shown with throughput, fuel rate, condition and tank, and a generic "Dry stored grain" action exists, but there is no batch planner, no moisture gauge with the 15% target, no bushel cap or heat-limit feedback, no cost preview in gallons, and no wet-grain alert tied to spoilage.

## What the prompt asks for

- Moisture as the number that matters: wet grain in, a 15% target out, and the drying cost shown in fuel and delivery.
- The limits taught: a maximum bushels per call and a maximum air temperature, so not everything at once and not too hot.
- The danger of skipping it: wet grain held too long risks spoilage and mycotoxin.
- Honest economics: only published fuel and delivery figures, never an invented per-night rate or per-point fee.
- Upkeep: 8 kW, condition wear, a 70,000¢ service.
- A Grain handling card, a Dryer batch planner in the action catalog, and a wet-grain alert on the storage card.
- A planner with a lot picker, a moisture gauge with the wet band and the 15% target line, a bushels slider capped at the per-call maximum, and a cost preview.
- A heat note presenting the maximum drying air temperature as a safety limit, with an explanation when exceeded.
- Purchase, bind, plan batch, service and sell verbs with previews; the 60-acre gate and cap enforced.
- Warnings: lot too wet to hold, batch over cap, air too hot, no power, worn out, rule unbound; rejections leave the lot unchanged.
- Crew panel: 0.5 h/day saved, 0.25 h/day still required; the manual dryer batch stays available.
- AI cockpit visibility of the model's batch sizing and whether it respected the moisture target and temperature limit.
- Keyboard path, gauge paired with a number, icon + text warnings, tabular units, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dryer asset card | yes | yes | no | `equipment-desk.tsx:1440-1486`; `desks.equipment.dryer` (`protocol.ts:996-1000`, `observation.ts:746-767`) |
| Dryer batch planner | no | partial | no | only the generic `dry-grain` action (`action-catalog.ts:579-586`) with `lot_id` / `target_moisture` |
| Moisture gauge with 15% target | no | no | no | no gauge anywhere; storage rows show a moisture number only (`storage-desk.tsx:419-423`) |
| Wet band / wet-grain alert | partial | partial | no | storage wet flag at 15.5% (`storage-desk.tsx:23,193-198`); bin-heating suggestion (`suggestions.ts:195-220`) |
| Bushels slider capped at the per-call maximum | no | no | no | cap exists engine-side (`drying.ts:375-376`); the form has no slider or cap note |
| Cost preview in gallons and delivery cost | no | partial | no | `dry-grain` review shows only server `details`; fuel cost is engine-side (`automation-effects.ts:677-679`) |
| Heat note / max air temperature | partial | partial | no | `airTemperatureC` is on the dryer view (`protocol.ts:996-1000`); no limit note in the UI |
| Controller card (8 kW, rule, condition) | partial | partial | partial | `automation-plan.ts:193-237`; `equipment-desk.tsx:1334-1396` |
| Bind overnight continuation | partial | partial | partial | `set_automation` (`operations.ts:387-522`); read-only rule drawer (`equipment-desk.tsx:1405-1435`) |
| Buy with preview | partial | partial | partial | `buy_automation` returns only `costCents` (`operations.ts:691-696`) |
| Service with fee confirm | partial | partial | partial | `service_automation` (`operations.ts:746-774`) |
| Sell and NAV update | partial | partial | partial | `sell_automation` (`operations.ts:721-741`) |
| Nightly drying log | no | no | no | `lastAutomationNight` (`automation.ts:57-61,814`) only via `get_power_status` (`operations.ts:929-930`) |
| Crew labour saved/required | no | no | no | `workforce-panel.tsx`; `crew-plan.ts:573-585` |
| AI batch decisions | no | no | no | `RunDetail.tsx:607-620` lists tool names only |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The dryer section is a read-only definition list and explicitly admits it ("Batch queue is not persisted yet, so only the asset is shown", `equipment-desk.tsx:1482-1484`); there is no lot queue, no planned batch and no history.
- `dry-grain` is one generic catalog action (`action-catalog.ts:579-586`); its inputs are raw `lot_id` and `target_moisture` fields with no lot picker, no moisture context and no 15% default hint (`action-dialog.tsx:447-535`).
- No moisture gauge, wet band or target line exists; the storage desk prints `moisturePct` in a risk table (`storage-desk.tsx:419-423`) and the safe-moisture constant 15.5 is local to that file (`storage-desk.tsx:23`).
- The per-call bushel cap and heat limit are published engine values (`drying.ts:375-376,1159-1189`) but never shown; a rejected batch explains nothing before confirmation.
- There is no cost preview: fuel gallons and delivery cost are computed in the engine (`automation-effects.ts:677-679`, `storage.ts:556-560`) and only appear after the fact.
- The wet-grain alert is a generic storage hint and a bin-heating suggestion (`suggestions.ts:195-220`); no alert names a lot's moisture or links to drying, and no spoilage clock is surfaced.
- `WorkforcePanel` has no automation labour line (`workforce-panel.tsx`).
- `PlanTray` has no place for a dryer batch; the planner has no home beyond the generic action dialog (`plan-tray.tsx:35-121`).

## Proposed UX

- **Grain handling card (Office > Storage, mirroring the dryer asset):** product, bushels, moisture with a wet/normal chip, holding hours against the limit, the dryer's condition and tank, and a primary `Dry this lot` button.
- **Dryer batch planner (wizard in the action catalog):** step 1 lot picker (only lots with `moisturePct > target`, each showing bushels, moisture and spoilage risk); step 2 a horizontal moisture gauge from 30% to 10% with a hatched wet band, the target line at 15%, and a draggable bushels slider capped at `MAX_DRYER_BUSHELS_PER_CALL` (the cap is printed at the end of the track); step 3 review with bushels, before/after moisture, estimated fuel gallons at the published rate, and delivery cost.
- **Heat note:** a single line under the planner - "Drying air is 55 °C; the limit for this crop is 60 °C" - turning amber and blocking the batch with "Above the heat limit - lower the air temperature" when exceeded.
- **Wet-grain alert:** an amber (not alarm-red) storage-card row: "Lot G-12 at 22% moisture - dry it before it spoils (holding window 3 days left)", with `Dry it` opening the planner preselected.
- **Nightly log:** `Dryer controller - dried 420 bu from 22% to 15% for 31 gal (12,400¢)` or `did not run - no power`, plus the no-op forms (`no wet grain`, `tank short`, `unaffordable fuel`).
- **Purchase dialog:** capital, annual upkeep, 8 kW, grain acres vs the 60-acre minimum, cap `n/20`, and "Drying costs fuel and delivery per bushel; the preview uses the published rate, never a guess."
- **Primary flow:** wet harvest -> storage card wet flag -> planner -> gauge and cap -> cost preview -> confirm -> lot moisture drops -> journal line -> store or sell.

## Data and server needs

- Extend `EquipmentDeskView.dryer` with `airTemperatureCMax`, `bushelsPerCallCap`, `fullResaleValueCents`, `serviceDue`, and the current batch queue when it becomes persisted (`protocol.ts:996-1000`).
- Return `dry_batch` preview details: accepted bushels, overflow bushels, moisture before/after, fuel gallons, delivery cost, heat-damage share and the target source (crop band vs 15%).
- Expose per-lot wet-holding data on the storage desk: `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, spoilage risk and the mycotoxin advisory (`storage-desk.tsx:193-204` already consumes some of it).
- Add an `automation` block for the dryer controller: condition, `serviceDue`, `serviceCostCents`, 8 kW, bound rule, last execution and the effect notes (`AUTOMATION_GRAIN_DRIED`, `AUTOMATION_NO_DRYER_FUEL`, `AUTOMATION_NO_CASH`).
- Publish the fuel and delivery rates used in the preview as named constants the UI reads, so it can say "cost estimated from fuel price" when a rate is absent instead of fabricating one.
- Project `lastAutomationNight` executions into the inbox.

## Accessibility

- Keyboard path: storage card -> planner -> lot picker -> slider (arrow keys, with a numeric input fallback) -> review -> confirm; the dialog traps focus (`action-dialog.tsx:64`).
- The moisture gauge is paired with a number and a text description ("22% now, target 15%"); warnings use icon + text, not colour alone.
- Bushels, %, gallons and money use tabular figures with units; the cap is announced ("420 of 400 bu - over the per-call limit").
- Reduced motion disables the dryer animation and gauge easing, keeping the final values.
- Slider and gauge expose `aria-valuetext` with units, not raw decimals.

## Player mental model and learnability

- **Prerequisites:** the student knows wet grain spoils, dry grain stores, and drying costs fuel.
- **Likely misconception:** more heat and more bushels always dry faster and better. Both are capped - per-call bushels and maximum air temperature - and the planner must state both limits before the batch is set.
- **First success:** dry one wet lot from 22% to 15% and read the fuel and delivery cost on the journal line.
- **Teaching order:** wet-grain risk -> the 15% target -> the bushel cap -> the temperature limit -> cost and storage.
- **Safe practice:** it appears with the first wet harvest, and the manual dryer batch stays available beside the controller.

## Usability risks

- **Overloading a batch** - prevention: the slider is capped with the limit printed; recovery: "Review batch" explains the split and the overflow bushels that stay wet.
- **Drying too hot** - prevention: the heat note marks the maximum as a safety limit; recovery: a blocked over-limit entry explains heat damage and the grade loss.
- **Inventing costs (trust risk)** - prevention: the preview shows only published fuel and delivery figures with their source; recovery: when no rate exists the UI says "cost estimated from fuel price" rather than a made-up fee.
- **Leaving wet grain to spoil** - prevention: the wet-grain alert names the lot, moisture and holding time; recovery: the planner opens with that lot preselected.

## Emotional experience and pacing

- **Before:** urgency - the harvest is wet and the clock is running.
- **During:** focused planning - bushels, moisture, cost.
- **After:** relief as the moisture gauge reaches safe storage.
- **Peak and ending:** the gauge landing on 15% is the peak; the safe-storage confirmation is the ending. Remove panic - the spoilage warning must come before the loss.

## Juice and feedback moments

- **Moisture drop** (level 2): the gauge eases from the wet band to the 15% line while the fuel cost posts; reduced motion: instant values; sound: low dryer hum, opt-in.
- **Batch preview** (level 1): bushels, before/after moisture and gallons appear together; reduced motion: same; sound: none.
- **Wet-grain alert** (level 1): an amber storage-card warning, not alarm red; reduced motion: same; sound: none.

## Open questions

- Do students understand moisture percentage as water content or as a quality score?
- Is the temperature limit a real player choice or just a guardrail?
- Should the dryer ever run overnight unattended, or does that remove the planning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, bind and dry a lot without opening More tools.
- [ ] The 15% target is visible on the gauge.
- [ ] The per-call bushel cap is enforced and explained.
- [ ] The temperature safety limit is enforced with an explanation.
- [ ] Fuel and delivery costs come from published values, never invented rates.
- [ ] Power loss and worn condition stop drying with a next action.
- [ ] Wet grain left undried is warned about before spoilage.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- Drying rates, fuel consumption, heat damage and mycotoxin risk are engine rules (`drying.ts:1097-1190`).
- Grain moisture, lot values and storage capacity come from the grain/storage systems.
- Fuel prices are catalog values (`fuel-pricing.ts`).
- Power comes from the power system.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - nightly log
- **Still open** (this report's own Gaps):
  - The dryer section is a read-only definition list and explicitly admits it ("Batch queue is not persisted yet, so only the asset is shown", `equipment-desk.tsx:1482-1484`); there is no lot queue, no planned batch and no history. - still open
  - `dry-grain` is one generic catalog action (`action-catalog.ts:579-586`); its inputs are raw `lot_id` and `target_moisture` fields with no lot picker, no moisture context and no 15% default hint (`action-dialog.tsx:447-535`). - still open
  - No moisture gauge, wet band or target line exists; the storage desk prints `moisturePct` in a risk table (`storage-desk.tsx:419-423`) and the safe-moisture constant 15.5 is local to that file (`storage-desk.tsx:23`). - still open
  - The per-call bushel cap and heat limit are published engine values (`drying.ts:375-376,1159-1189`) but never shown; a rejected batch explains nothing before confirmation. - still open
  - There is no cost preview: fuel gallons and delivery cost are computed in the engine (`automation-effects.ts:677-679`, `storage.ts:556-560`) and only appear after the fact. - still open
  - The wet-grain alert is a generic storage hint and a bin-heating suggestion (`suggestions.ts:195-220`); no alert names a lot's moisture or links to drying, and no spoilage clock is surfaced. - still open
  - `WorkforcePanel` has no automation labour line (`workforce-panel.tsx`). - still open
  - `PlanTray` has no place for a dryer batch; the planner has no home beyond the generic action dialog (`plan-tray.tsx:35-121`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
