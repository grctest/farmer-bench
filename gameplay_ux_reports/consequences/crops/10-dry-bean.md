# Dry bean - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/10-dry-bean.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The harvest-readiness card already carries the 22% severe-moisture gate and the bin strip carries heating and holding windows, and the engine now both accepts a drying-air temperature and publishes the 35 °C bean ceiling with a stamped heat-damage share. But none of it reaches a player: the shatter deadline is never drawn, the dryer readout shows capacity and fuel but no dial, the ceiling/heat-damage fields are dropped before projection, and the sale gate has no splits, foreign-material or DON row. The single sharpest current defect is that the engine gap has moved — the old "engine ignores dryingTempC" finding is stale (`drying.ts:886-890,1152`); the gap is now a pure presentation/projection hole.

## What the prompt asks for

- Baseline: dry-bean field id, stage/GDD, preceding crop and pathogen pressure, harvest and drying work orders, bins and opening NAV.
- Trigger in the player's words: late planting, skipped harvest, wet harvest, an overheated dryer, a hot bin or a buyer rejection, with the public action that reaches each.
- Immediate damage: the first persisted stand, disease-pressure, grain-moisture, inventory, work-order or liability change.
- Delayed degradation with bounds and integer settlement: pod shatter, moisture gain, shrink, bin spoilage, mycotoxin and sample-grade risk and dock.
- Spread: Sclerotinia from a sunflower predecessor, wet lots damaging shared bins, rejected lots reaching buyers and cash.
- Persistence across tick, phase and crop-year: failed stand, rotation pathogen pressure, hot-bin state, sample-grade lots and receivables.
- Observation: disease pressure, pod set, harvest moisture, dryer temperature and bin heat before irreversible loss.
- Recovery priced once: re-dry, aerate, recondition, re-grade, feed diversion and replant, with residual damage kept.
- Refusal and valuation: moisture dock, splits, foreign material and sample grade traced through every outlet.
- Settlement: inventory, shrink, drying, freight, cash, receivables, liabilities and NAV reconciled exactly once.
- A bounded, unit-labelled, defaulted 35 °C dryer control with a live heat-damage risk and a blocking local message, not a silent clamp.
- Honest "not tested" DON rather than an implicit zero, and a receipt that pairs final moisture, shrink and heat damage.

## Current UX support

Legend: yes = a dedicated, named surface exists today; partial = reachable through a generic gauge, form or record dump; no = nothing in the dashboard reads it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: id, stage/GDD, stand, work orders, NAV | partial | partial | no | `fieldStress` `src/_astro/src/game/crop-plan.ts:73`, stage/GDD chips `:117,168-172`; NAV only on the Money desk `src/_astro/src/components/game/office-dialog.tsx:134` |
| Shatter deadline: day, pods standing, loss/day, harvest action | no | partial | no | The window primitive documents shatter `src/_astro/src/game/work-window.ts:3` but only Perennials renders it `src/_astro/src/components/game/perennial-desk.tsx:480`; no crop card calls it |
| Harvest moisture card with the 22% severe gate | yes | yes | no | `harvestReadiness` `src/_astro/src/game/crop-plan.ts:780`; gate from `cropHandlingProfile` `:698`; rendered `src/_astro/src/components/game/crop-desk.tsx:2089-2123` |
| Dryer panel: 35 °C air ceiling, heat-damage risk, batch plan | partial | partial | no | Grain dryer readout shows id/capacity/fuel/condition `src/_astro/src/components/game/equipment-desk.tsx:2657-2696`; curated `dry-grain` exposes only target moisture `src/_astro/src/game/action-catalog.ts:834`, `src/_astro/src/game/action-fields.ts:392` |
| Engine accepts `dryingTempC` and enforces 35 °C | n/a | n/a | n/a | `src/farmbench/engine/drying.ts:886-890,1152,1902` (read-only core context — the UI still never sends it) |
| Heat damage itemised on lot and receipt | no | no | no | Ceiling/share stamped `drying.ts:1738,1841` but absent from `STORAGE_LOT_KEYS` `src/_elysia/app/src/sessions/observation.ts:505-534`; receipt shows only settled details `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| Bin heat page with aeration | partial | yes | no | Bin strip `src/_astro/src/game/crop-plan.ts:985`; clamp/heating passport `src/_astro/src/components/game/storage-desk.tsx:242-312`; `aerate` is a storage action `src/_astro/src/game/action-fields.ts:193` |
| Sclerotinia rotation note from sunflower predecessor | no | no | no | `rotationHint` names only a generic previous crop `src/_astro/src/game/crop-plan.ts:516`; history row carries rotation text only `src/_astro/src/game/crop-plan.ts:1040-1104` |
| Buyer gate: splits, foreign material, moisture, sample, DON, fallback | partial | partial | no | `grainSaleGate` `src/_astro/src/game/sale-estimate.ts:189`; engine docks splits/FM `src/farmbench/engine/market-sale-paths.ts:174,443,671`; mycotoxin renders only above zero `src/_astro/src/game/lot-quality.ts:151-156` |
| Recovery: re-dry, aerate, recondition, re-grade, feed, replant | partial | yes | no | `collect_waste` `src/_astro/src/game/action-catalog.ts:830`; `sample_lot` `:919`; no recondition/regrade verb on the desk |
| Persistence across the year boundary | partial | partial | no | Rotation timeline `src/_astro/src/components/game/crop-desk.tsx:1818`; no hot-bin or sample-lot carry line in the record projection `src/_elysia/app/src/sessions/records.ts:167,221` |
| Estimates labelled vs settled stamped | partial | partial | no | Moisture estimate tag `src/_astro/src/components/game/crop-desk.tsx:2089`; settled receipt lines `src/_astro/src/components/game/action-dialog.tsx:1006` |
| Settlement: inventory, shrink, freight, cash, NAV once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |
| Sale family routes a `lb` lot correctly | no | no | no | `saleFamily` sends any `lb`/`cwt` lot to "Sell livestock" `src/_astro/src/components/game/grain-sale-wizard.tsx:21-40` |

## Gaps

- The shatter deadline is absent. The date-window arithmetic exists and explicitly names shatter (`work-window.ts:3`, `workWindowState` `:58`, `workWindowText` `:121`) and a rendered strip exists (`work-window-strip.tsx:15,46`), but only the Perennial desk places one (`perennial-desk.tsx:480`). Nothing on the Crops desk draws the Sep–Oct bean harvest window, pods standing or per-day loss.
- The dryer dial is engine-ready but UI-absent. `dryingTempC` is now consumed (`src/farmbench/engine/drying.ts:886-890,1152`) and the 35 °C bean ceiling is published on the lot (`:1738,1841,1902`), yet the curated `dry-grain` form requires only `targetMoisturePct` (`action-catalog.ts:834`, `action-fields.ts:392`) and `manage_storage` exposes a bounded target-moisture input of 8–25% default 15% (`action-fields.ts:751-764`). The previous "engine ignores temperature" finding is stale; this is a presentation and projection gap.
- The ceiling and heat-damage stamp are dropped on the wire: `STORAGE_LOT_KEYS` (`observation.ts:505-534`) and `StorageLotView` (`src/_elysia/app/src/protocol.ts:1550`) omit `heatDamageShare` and `maxDryingAirTempC`, so no receipt can itemise them.
- Harvest readiness repeats the 22% gate but not the cost of waiting — no pods-standing figure, no loss-per-day and no "harvest now" action beside the gauge (`crop-desk.tsx:2089-2123`, `crop-plan.ts:780`).
- DON is dishonest by omission: `mycotoxinRiskIndex` renders only when it is above zero (`lot-quality.ts:151-156,504-505`), so "not tested" and "tested clean" look identical and there is no test action on the gate.
- Splits and foreign material are settlement inputs (`market-sale-paths.ts:174,443,671`) with no player-facing row; `grainSaleGate` (`sale-estimate.ts:189`) covers moisture, sample grade, PHI and traceability only.
- `saleFamily` misroutes a pound dry-bean lot to "Sell livestock" (`grain-sale-wizard.tsx:21-40`), because `lb` is treated as a livestock unit before crop identity is considered.
- Sclerotinia has no pre-harvest visibility: `rotationHint` (`crop-plan.ts:516`) names only a generic previous crop and `fieldHistoryRow` (`:1040-1104`) carries no pathogen band.
- The receipt is a generic settled-details list (`action-dialog.tsx:984-1007,1043`) — final moisture, shrink and heat damage are never grouped as a drying trio.

## Proposed UX

- **Entry:** Crops desk → Dry-bean field → a dry-bean panel with Shatter, Moisture, Dryer and Bin-heat cards, reached from the field card rather than a new top-level desk. Reuse the existing crop desk (`office-dialog.tsx:86,277`) and its readiness gauge (`crop-desk.tsx:2089`).
- **Shatter card:** place a `WorkWindowStrip` (`work-window-strip.tsx:15`) for the harvest window, add pods-standing and estimated loss per day from the engine window, and a primary "Harvest now" that opens the harvest form with the field prefilled. The strip is currently a static `role="img"` bar (`:46`); the card must add text-first copy beside it.
- **Moisture card:** keep the existing severe-gate gauge (`crop-desk.tsx:2089-2123`) and add the 15–16% ideal band, estimated dry-down days and a shrink warning. Above 22% the gate reads "elevator may reject", not just a coloured bar.
- **Dryer panel:** show batch lot, batch moisture → target, and an air-temperature dial bounded to 35 °C with the unit in its accessible name ("Dryer air temperature, degrees Celsius, maximum 35"), a live heat-damage risk line, hours × fuel cost, and cash before → after. Because the engine now consumes `dryingTempC`, this can be a real control; if a given crop resolves to a different ceiling, show the engine's published ceiling rather than a hard-coded 35.
- **Bin-heat page:** temperature, spoilage to date, ventilation state, days held and Aerate with a cost preview, reusing the storage passport (`storage-desk.tsx:242-312`).
- **Rotation note:** "After sunflower — Sclerotinia host" with the pressure band and the in-window spray action; if pressure is not published before harvest, say "pressure settles at harvest" rather than hiding the host link.
- **Buyer gate:** outlet rows carrying splits, foreign material, moisture, sample grade and DON ("not tested" with a Test action, never 0), each failing gate in text while disabled, and the fallback factor on its row — built on `grainSaleGate` (`sale-estimate.ts:189`).
- **Receipt:** final moisture, shrink charged, heat damage % and the grade sheet together with "Do another", using the existing receipt stage (`action-dialog.tsx:1043,1129`).
- **Empty state:** "No dry beans yet. Plant from the Crops desk; harvest before the pods shatter."

## Data and server needs

- Add `heatDamageShare` and `maxDryingAirTempC` to `STORAGE_LOT_KEYS` (`observation.ts:505-534`) and `StorageLotView` (`protocol.ts:1550`) so the receipt can pair them with final moisture and shrink.
- Project a shatter-deadline block — window start/end, pods standing, estimated loss per day and the enabling harvest tool — from the catalog window and stand; the arithmetic is already at `work-window.ts:58`.
- Publish splits and foreign material on the saleable lot next to the dock they cause (`market-sale-paths.ts:174,671`), plus a DON test state of `not-tested | result` rather than a silent zero.
- Surface the Sclerotinia predecessor and pressure band from the harvest settlement or as a pre-harvest field projection, so the host link is visible before the loss.
- Keep the drying batch plan on the wire with its final moisture, shrink and heat share; the engine already computes it (`drying.ts:1152-1185`).
- Fix `saleFamily` to read product and crop before unit (`grain-sale-wizard.tsx:21-40`).
- Redaction: none of these are operator secrets; the only privacy care is not to expose a named buyer's confidential bid in the public outlet comparison.

## Accessibility

- Keyboard path: Crops desk → dry-bean field → Shatter/Moisture/Dryer/Bin card → action → confirm; the dryer dial follows the moisture field in focus order.
- Shatter, moisture, heat damage and DON are icon plus text, never colour alone (`global.css:216` reduced-motion seed; `ui-state.ts:91` persist).
- Numbers in %, °C, bu/ac, lb and ¢/bu with tabular figures; the dryer ceiling is always written with its unit.
- The dial is arrow-adjustable with a 44 px target; its accessible name carries unit and maximum ("Dryer air temperature, degrees Celsius, maximum 35").
- At 360 px the field page, dryer panel and buyer gate have no horizontal overflow.
- Reduced motion freezes the pod-shatter animation; sound is opt-in (`ui-state.ts:85`); axe is serious/critical clean with the dryer dialog open. Focus returns to the dryer card on Escape.

## Player mental model and learnability

- **Prerequisites:** beans mature in pods that drop seed; drying too hot damages them; some diseases share hosts.
- **Likely misconception:** "harvest is harvest — moisture only matters at sale." The field card must show that the shatter deadline and the harvest moisture both set the grade before the buyer sees the lot.
- **First success:** a clean harvest just before the deadline and a dryer run at 34 °C with a clean grade sheet.
- **Teaching order:** planting window → pod set → shatter deadline → harvest moisture → dryer temperature → bin heat → buyer grade.
- **Safe practice:** Practice mode with a shatter event and an overheated dryer, both reversible only at a cost.

## Usability risks

- **The shatter deadline is missed silently** - prevention: pin the deadline on the field card from pod set; recovery: itemise the dropped seed on the lot.
- **The dryer is set too hot** - prevention: the 35 °C maximum is visible and the heat-damage risk updates as the dial moves; recovery: lower the temperature, and the heat-damage discount stays visible on the receipt.
- **An untested DON value reads as zero** - prevention: the gate says "DON not tested" with a Test action; recovery: the grade sheet prints the result once tested.
- **A sample lot is shopped to another buyer** - prevention: every outlet reads the same moisture, splits, FM and DON truth; recovery: the ticket shows the same result everywhere.
- **The 35 °C cap looks like a disabled value with no reason** - prevention: mark the cap and state what happens above it; recovery: the receipt shows the damage the over-temperature run caused.

## Emotional experience and pacing

- **Before:** the specialty-premium promise — this crop is worth the care.
- **During:** deadline pressure at harvest, then the patient, careful dryer watch.
- **After:** relief at a clean grade, or the specific frustration of heat damage the player caused.
- **Peak and ending:** the peak is the last pod in the tank before the deadline; the ending is the buyer's grade sheet. Remove panic, keep precision — an overheated dryer is a checklist, not a crisis.

## Juice and feedback moments

- **Shatter tick** (level 2): the pod card marks one pod fallen and the loss estimate rises; reduced motion: static count; sound: a dry pop, opt-in (`ui-state.ts:85`).
- **Dryer at the limit** (level 2): the gauge holds at 35 °C with an amber edge; reduced motion: static gauge; sound: none.
- **Buyer grade sheet** (level 3, earned): each dock lands on the ticket in sequence; reduced motion: final sheet; sound: one paper rustle, opt-in. Ceiling honoured by `juiceLevel` policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- How much Sclerotinia history should be visible before planting, and does naming the sunflower predecessor spoil a discovery the game wants to teach?
- Should the dryer be a batch plan or a continuous dial for a student now that the engine accepts a temperature?
- Does a sample-grade refusal teach more than a docked price, and should the test be bundled into the sale preview?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation, ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The shatter deadline is visible before pod set finishes.
- [ ] The 22% severe-moisture gate is shown at harvest with the cost of waiting.
- [ ] The dryer's 35 °C ceiling is visible, enforced by a local blocking message, and heat damage is itemised on the lot and receipt.
- [ ] Sclerotinia pressure from the sunflower predecessor is named before harvest.
- [ ] Every outlet consumes the same moisture, splits, foreign-material and DON truth.
- [ ] The dryer temperature is bounded, unit-labelled and defaulted, and its risk updates live.
- [ ] An untested DON value reads "not tested", never 0.
- [ ] The dryer receipt shows final moisture, shrink and heat damage together.
- [ ] A `lb` dry-bean lot is not offered as "Sell livestock".
- [ ] The dryer panel at 360 px has no horizontal overflow and no serious/critical axe violations.

## Core dependencies (out of scope)

- Pod-shatter, Sclerotinia and drying heat-damage models are engine calibration (`src/farmbench/engine/drying.ts:868-949,1902-1974`); the UI only displays them.
- The 35 °C limit, moisture gates and grade discounts are catalog and engine truth (`drying.ts:1902`; `src/farmbench/engine/market-sale-paths.ts:671`).
- Settlement, shrink, freight, receivables, liabilities and NAV are engine settlement; the UI reconciles the ticket, never recomputes it.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate — notably DON before testing and heat damage before a run.
