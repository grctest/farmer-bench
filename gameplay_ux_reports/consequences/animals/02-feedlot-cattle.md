# Feedlot cattle - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/02-feedlot-cattle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk gives a pen a generic herd page with reserves, condition, weight, withdrawal and alerts, and the engine already publishes pen condition and thermal stress, but the ration card, pen-pressure card, respiratory spread, processor slot queue, mortality and disposal have no guided surface at all.

## What the prompt asks for

- See the pen baseline: head, average weight, days on feed, phase, ration components, bunk and trough space, water, pen condition, density against the cap, manure load, thermal band, programme coverage, withdrawal and quarantine.
- Name the trigger: a short or wrongly mixed ration, an abrupt phase switch, a frozen or empty trough, an overdense pen, heat or cold with no mitigation, skipped manure removal, a missed health task, an untreated sick steer.
- Feel the first effect visibly: intake factor, reserve share, pen condition, health, respiratory severity and treatment stamps - before any death.
- Watch it compound: gain loss, worse feed conversion, condition drift, pen and manure decay, disease progression and withdrawal days under clear bounds.
- See spread: one respiratory case reaching pen-mates through the shared bunk, water point, manure and crew; a sick pen stalling the processing load.
- Find records after the year boundary: health, weight, disease severity, quarantine, withdrawal, pen and manure state, test results and removal history.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- Recover at a real cost: correct the ration, restore water, thin, clean, mitigate heat or cold, treat with withdrawal, quarantine, dispose - charged once and bounded, with residual damage kept.
- Face the processor: an underweight, sick, withdrawn or late load is refused or discounted, and a double-booked slot is a coded refusal, not a silent overwrite.
- Reconcile exactly once: head removed, graded-carcass lot provenance, commission and yardage, cash, receivables, disposal cost and NAV.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pen header (head, weight, phase, condition, health, reserves) | partial | partial | no | `HerdPage` `animals-desk.tsx:552-756`; `herdSections` `herd-plan.ts:128-235`; `productionCard` `herd-plan.ts:332-341`; no days-on-feed or phase field |
| Feed and water reserve meters | yes | partial | no | `herdReserveMeters` `herd-plan.ts:371-420`; `ReserveMeters` `animals-desk.tsx:315-353` |
| Ration components against phase need, switch penalty | no | partial | no | `rationSummary` reads linked ration records only `herd-plan.ts:557-562`; the ration model is engine-side `livestock-ration.ts` |
| Pen condition and manure load | partial | partial | no | `penConditionBand` is published `observe-views.ts:3629-3636` and unread; the band maps to a gain factor `livestock-husbandry.ts:1843-1850`; manure lives in a separate desk `office-dialog.tsx:202` |
| Thermal band and mitigation | partial | partial | no | `thi`, `windChillC`, `heatDanger` are published `observe-views.ts:3548-3571`; the UI reads only boolean flags `entity-choices.ts:92-93` and generic warnings `season-plan.ts:193-198` |
| Density against the pen cap | partial | partial | no | Housing occupancy gauge `animals-desk.tsx:999-1034`; capacity from `observe-views.ts:3510-3520`; no per-pen density or disease pressure |
| Respiratory severity, treatment, quarantine, spread | partial | partial | no | `flagList` collapses disease to "sick" `entity-choices.ts:97-109`; severity and quarantine are in `HerdCareObservation.disease` `observe.ts:1634-1638`; `herdAlerts` `herd-plan.ts:573-600` |
| Care-due card with deadline and enabling action | no | no | no | `readiness.herdCare` `observe.ts:3929` is unread by any component |
| Processor queue: slots, capacity, late window, discount | no | partial | no | Capacity gate and slot ledger exist in `livestock-processing.ts:110-171`; `processing-desk.tsx` has no livestock rows |
| Sale gate with refusal codes | partial | partial | partial | `saleBlock` reads withdrawal only `herd-plan.ts:625-652`; engine codes `livestock-sale-gate.ts:72-93`; `language.ts:25` has one code in words |
| Disposal and cull economics | no | partial | no | `culls` and `disposal` slices `observe.ts:2003-2012` dumped as `EngineSlice` in the Market desk `market-desk.tsx:725-726` |
| Year-boundary carry-over | no | no | no | No frontend reads prior-year pen, disease or removal history; History tab is current linked records `animals-desk.tsx:745-751` |

## Gaps

- Pen condition is published but never shown, so the player cannot see that a muddy pen cuts gain to 85% and a frozen pen to 75% (`observe-views.ts:3629-3636`, `livestock-husbandry.ts:1843-1850`).
- The thermal card is a pair of booleans. `thi`, `windChillC`, `thermalThreshold` and `heatDanger` are all in the observation (`observe-views.ts:3548-3571`) but no component renders them beyond a flag and a warning sentence.
- The ration card is a list of linked records, not a balance sheet: no component, bunk centimetres per head, phase need or abrupt-switch penalty is previewed (`herd-plan.ts:557-562`, `season-plan.ts:168-189`).
- Processor capacity is invisible. `processorCapacityGate` and the per-processor slot ledger (`livestock-processing.ts:110-171`) are only touched inside a tool call, and `processing-desk.tsx` is a generic record desk.
- The housing gauge is farm-wide occupancy (`animals-desk.tsx:999-1034`); it never says "this pen is 12 head over its cap and disease pressure is rising".
- Mortality is not in the herd observation; the only death trace is the deadstock deadline in the sales slice (`observe.ts:2005-2012`), which the Animals desk does not render.
- `readiness.herdCare` carries the due chores, neglect flag, disease severity, bedding age, housing headroom and enabling tool (`observe.ts:1629-1648`) and is unread (`observe.ts:3929`).
- The journal feedback is global only - cash, inbox, alerts, deadlines, day, phase (`feedback.ts:13-21`) - so intake or pen-condition losses never appear as their own line.
- There is no feedlot empty state or teaching copy; the herd board just says "No herds on the farm yet." (`animals-desk.tsx:934-935`).

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the feedlot pen card -> Pen page. The card shows head, average weight, a pen-condition chip ("Muddy"), a reserve chip in days and one care badge.
- **Pen header:** head, average weight, days on feed, phase, health, feed and water days, pen condition, withdrawal and quarantine chips, each icon + text.
- **Bunk and water card (Home):** feed and water reserve meters with days remaining, frozen-water share from `frozenFraction`/`drinkableWaterL`, and a Thaw water action when frozen.
- **Ration card (Feed):** one horizontal bar per component against the phase band, bunk cm per head, and a switch-penalty preview in the confirm dialog ("switch now: gain -X% for N days"). The balanced state is calm, not celebratory.
- **Pen pressure card:** density against the cap, manure load, and the gain factor the band implies ("Muddy pen: gain 85% of clean"). One Clean pen action with cost, one Thin action with head.
- **Thermal card:** today's band from THI and wind chill, what mitigation is active, and one action when it is not ("Shade and water: heat load eased").
- **Health board:** respiratory cases with severity, treatment log, withdrawal countdown, quarantine state and a spread panel naming pen-mates, bunk, water point and crew.
- **Processor queue (Sell):** booked slots, remaining capacity, the late-sale window, a discount preview and a coded refusal that never overwrites an existing booking.
- **Sale gate:** the engine refusal in plain words with the release action, the quote with grade and discounts, and an "estimate until settlement" label.
- **Disposal card:** uncollected carcasses, tonight's charge, the next compounding step, and disposal options with costs.

## Data and server needs

- Publish `penConditionBand`, `beddingConditionPct` and the derived gain factor into the herd detail; the band is already computed (`observe-views.ts:3629-3636`).
- Render `thi`, `windChillC` and `thermalThreshold` from the observation, not a new computation (`observe-views.ts:3548-3571`).
- Add a ration projection (components, phase need, bunk space, switch penalty) from `livestock-ration.ts` rather than parsing records in the client.
- Expose the processor slot ledger and daily capacity (`livestock-processing.ts:143-171`) through a `desks.processing` projection.
- Project `readiness.herdCare` into `TurnContext` for the care-due card and severity chips.
- Put sale-gate codes and the enabling tool in a typed herd field (`livestock-sale-gate.ts:72-93`).
- Move mortality and deadstock into a pen-level slice so disposal is inspectable from the Animals desk.

## Accessibility

- Keyboard path: pen list -> Pen page -> tablist (already Arrow/Home/End in `animals-desk.tsx:608-626`) -> action -> confirm; the action dialog traps focus (`action-dialog.tsx:64`).
- Components, thermal band, disease and withdrawal are icon + text + tone, never colour alone (`animals-desk.tsx:55-61`).
- Units in kg, L, cm, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:89-98`); the gauges expose `aria-valuetext` (`game-ui.tsx:76-81`).
- Reduced motion: the ration bars and thermal band settle instantly; no flash on a respiratory event.
- Sound-off path: every warning is a sentence with a next action, not a tone.

## Player mental model and learnability

- **Prerequisites:** cattle need a balanced ration, clean water, space and dry footing; cattle get respiratory disease; a sale has a grade and a gate.
- **Likely misconception:** "more feed means more gain." The ration card must compare components to the phase need, because an unbalanced ration or an abrupt switch loses gain even with a full bunk.
- **First success:** mixing a correct ration and watching the pen hold condition through a week.
- **Teaching order:** ration and water -> pen density and cleaning -> heat and cold -> health programme -> respiratory treatment and withdrawal -> processor slot and grade -> disposal -> year boundary.
- **Safe practice:** practice mode; ration changes are previewed with their penalty; a delivery is previewed before confirm.

## Usability risks

- **A withdrawal block is mistaken for a bug** - prevention: the delivery button names the product, days remaining and release date; recovery: a link straight to the health board countdown.
- **The pen is read as healthy because no animal has died** - prevention: the pen card shows intake, condition and disease severity as a trend, not just mortality; recovery: the health board history shows the slope.
- **A double-booked processor slot silently overwrites** - prevention: the slot card shows the existing booking and the coded refusal; recovery: choose another slot or wait; the refusal stays in the journal.
- **Disposal fees surprise** - prevention: the carcass card shows tonight's charge and the next compounding step; recovery: disposal options with costs.
- **Trust risk: the carcass grade is an estimate until settlement** - prevention: label the quote as an estimate and show its factors; recovery: the settlement ticket shows the final grade and deductions.

## Emotional experience and pacing

- **Before:** responsibility for a pen of animals that cannot tell you what is wrong.
- **During:** tension in a heat wave or a respiratory outbreak; quiet satisfaction in a good bunk.
- **After:** relief at a clean load, or sober acceptance when a condemn is the honest result.
- **Peak and ending:** the processor ticket is the peak - grade, weight and deductions landing together - and the ending is the empty pen with its history kept. Remove shame, keep weight.

## Juice and feedback moments

- **Ration balanced** (level 1): the component bars settle into the phase band; reduced motion: static bars; sound: none.
- **Sick steer pulled** (level 2): the animal marker moves to the sick pen and the severity chip updates; reduced motion: static list update; sound: one low note, opt-in.
- **Heat mitigated** (level 2): the thermal band eases after shade and water; reduced motion: final band; sound: none.
- **Load settles** (level 3): grade and deduction lines land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.

## Open questions

- Should the player see individual steers or only the pen aggregate at herd detail?
- How much of the respiratory chain should be discoverable only through a vet call?
- Should processor capacity bite every day or only in peak season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pen card shows intake, condition and disease severity declining before mortality.
- [ ] A short ration or abrupt phase switch shows the gain penalty and persists until corrected.
- [ ] One respiratory case is traced to pen-mates and to the shared bunk and water on the spread panel.
- [ ] A withdrawn steer is refused at the processor with a coded reason and a release path.
- [ ] A double-booked processor slot refuses the second booking instead of overwriting it.
- [ ] Disposal charges are visible nightly and do not silently compound.
- [ ] Recovery is charged once and residual damage stays on the pen record.

## Core dependencies (out of scope)

- The ration, gain, disease and mortality models are engine calibration; the UI displays them.
- Carcass grading, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - Pen condition is published but never shown, so the player cannot see that a muddy pen cuts gain to 85% and a frozen pen to 75% (`observe-views.ts:3629-3636`, `livestock-husbandry.ts:1843-1850`).
  - The thermal card is a pair of booleans. `thi`, `windChillC`, `thermalThreshold` and `heatDanger` are all in the observation (`observe-views.ts:3548-3571`) but no component renders them beyond a flag and a warning sentence.
  - The ration card is a list of linked records, not a balance sheet: no component, bunk centimetres per head, phase need or abrupt-switch penalty is previewed (`herd-plan.ts:557-562`, `season-plan.ts:168-189`).
  - Processor capacity is invisible. `processorCapacityGate` and the per-processor slot ledger (`livestock-processing.ts:110-171`) are only touched inside a tool call, and `processing-desk.tsx` is a generic record desk.
  - The housing gauge is farm-wide occupancy (`animals-desk.tsx:999-1034`); it never says "this pen is 12 head over its cap and disease pressure is rising".
  - Mortality is not in the herd observation; the only death trace is the deadstock deadline in the sales slice (`observe.ts:2005-2012`), which the Animals desk does not render.
  - `readiness.herdCare` carries the due chores, neglect flag, disease severity, bedding age, housing headroom and enabling tool (`observe.ts:1629-1648`) and is unread (`observe.ts:3929`).
  - The journal feedback is global only - cash, inbox, alerts, deadlines, day, phase (`feedback.ts:13-21`) - so intake or pen-condition losses never appear as their own line.
  - There is no feedlot empty state or teaching copy; the herd board just says "No herds on the farm yet." (`animals-desk.tsx:934-935`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
