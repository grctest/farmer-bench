# Irrigation and water equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/11-irrigation-and-water-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk and the Guided irrigation wizard already show sources, rights, drought, winterisation and a labelled estimate preview, but the run plan has no soil-moisture target band, no yield-benefit estimate and no well margin, a run can be opened while the water right reads unknown, and the pivot, water-system and trough cards are thin or absent.

## What the prompt asks for

- The baseline in one place: pivot and water-system condition, hours, fuel, service and uniformity; well and pump capacity; field soil moisture and water budget; water-right volume, status and expiry; drought state.
- The named limits: a T2 pivot at 12 L/h with a 100 L tank and a 28-day lead, the day-280 winterisation deadline, well flow, and the water-right status codes.
- First effects made visible: a missed run in drought, an over- or under-watered field, a burst pipe, a pump failure and an expired right.
- Compounding consequences: yield loss, drought severity, freeze and burst damage, energy cost and overdue inspection debt, found again after the year boundary.
- The spread of one shared supply: one well feeding several fields, livestock and dairy water, neighbours, and the power load.
- First warnings that carry cause, ids, a deadline and the next action: irrigation window, winterisation countdown, burst, backflow, pump or water-system failure.
- Recovery with a real, bounded cost: irrigate, winterise, service the pivot, repair a burst, repair the well or pump, heat a trough, drain or replace.
- Buyer consequences: drought-damaged crops discounted and damaged water assets sold low; one reconciliation of water, energy, repairs, fines, crop sales and NAV.
- Guided surfaces: pivot tile, irrigation plan, soil-moisture card, water-system status, well and pump cards, winterisation countdown, burst repair card and stock-water trough card.
- Manual groups for irrigation, water and infrastructure with pivot, field and asset pickers and a rate form.
- AI cockpit: the irrigation call, field-water and soil-moisture deltas, energy cost and any refused run with its code.
- The prompt's accessibility, learnability and failure-recovery requirements: both deficit and excess priced, every refusal keeping the field and pivot selected, and the next valid action named.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Irrigation run with depth, source and estimate preview | partial | partial | partial | `irrigation-pass-wizard.tsx:275-348`; `water-plan.ts:250-285` |
| Water source, well and pivot inventory | yes | yes | partial | `water-desk.tsx:565-608`; `water-plan.ts:100-171` |
| Water-right balance and renewal countdown | partial | yes | partial | `water-desk.tsx:694-827`; `water-plan.ts:494-566` |
| Refusal when the right is expired or missing | no | partial | partial | `irrigation-pass-wizard.tsx:181-207` keeps confirm enabled while the right reads unknown; codes at `water-rights.ts:1471-1472` |
| Drought band | yes | yes | partial | `water-desk.tsx:546-556`; `water-plan.ts:819-846` |
| Soil moisture against a target band | partial | no | no | field list shows `soil X mm` (`irrigation-pass-wizard.tsx:403-407`); no target or excess |
| Winterisation countdown and burst alert | yes | partial | partial | `water-desk.tsx:890-1011`, `466-482`; `water-plan.ts:366-434` |
| A burst names the fields it blocks | no | partial | partial | one global message (`water-plan.ts:422-428`); per-field gate (`water-rights.ts:1107-1121`) |
| Pivot condition, hours, fuel and service ring | no | no | no | `water-desk.tsx:830-888` shows uniformity and machine status only |
| Well and pump capacity with dependent fields | partial | partial | partial | `water-desk.tsx:485-563`; no dependency list |
| Stock-water trough card | no | partial | no | herd `water` action (`action-catalog.ts:225-232`); no trough card |
| Livestock, dairy and cooling water spread | partial | partial | no | herd `waterReserveL` (`view-model.ts:168-172`); no farm-wide view |
| Energy and water cost posted and reconciled | partial | yes | partial | `water-desk.tsx:235-268`; the journal line is generic (`language.ts:66-76`) |
| Empty state that teaches the next step | no | no | no | "No well, river or pivot sources reported." (`water-desk.tsx:568-571`) |

Legend: yes = the surface shows it with real values today; partial = only some values, a generic list or a raw record; no = absent. Evidence cites the current dashboard module and line.

## Gaps

- `IrrigationPassWizard` lets the player open the irrigation form while the water-right gate reads `unknown` or `0 ML left`; `rightOk` only drives a muted text line, not `canNext` or the confirm button (`irrigation-pass-wizard.tsx:181-207`, `365-372`). The engine already refuses with `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` (`water-rights.ts:1471-1472`).
- The plan shows the field's current `soilWaterMm` but not the target band, deficit or excess, so the prompt's central misconception - "more water is always better" - is not corrected anywhere (`irrigation-pass-wizard.tsx:403-407`; `water-plan.ts:686-754` publishes Kc, stress and stage weight but no band).
- No expected yield benefit is shown before a run; the preview prices litres, kWh and $ but not the crop outcome (`irrigation-pass-wizard.tsx:275-324`).
- The well margin is not in the preview: `wellCapacityLpm` feeds a daily-capacity gauge on the desk (`water-desk.tsx:518-538`) but the wizard's gate list shows only machine, right and field (`irrigation-pass-wizard.tsx:182-207`).
- The Pivot panel has no condition, hours, fuel, service ring or winterisation state; it reads `pivotUniformityPct` from fields plus machine LPM/status (`water-desk.tsx:830-888`), while those facts sit in the machine dossier under Equipment (`equipment-desk.tsx:758-1074`).
- A burst is one global alert with one id and one repair button (`water-desk.tsx:466-482`; `water-plan.ts:409-428`). It neither lists the blocked fields nor shows the repair window per field, though the engine models both (`water-rights.ts:951-968`, `1021-1121`).
- There is no water-system status card and no stock-water trough card. Trough freezing is represented only by the herd water action and a herd reserve number (`action-catalog.ts:225-232`; `view-model.ts:168-172`).
- The desk reads only `infrastructure.assets` and `infrastructure.winterisation` from the server projection (`water-desk.tsx:350-373`); the published `power`, `structures`, `assetWatch` and `binDustRisk` slices go unused (`observe-views.ts:2240-2352`).
- Source comparison has no caption and no unit toggle, and energy appears only for passes already posted today (`water-desk.tsx:611-692`, `539-545`).
- The empty state names the absence, not the fix: there is no "buy a pivot, secure a right" next action (`water-desk.tsx:568-571`).

## Proposed UX

- Keep one **Water & Energy** tab but restructure it into three bands: **Today** (a one-line strip), **Fields** (one irrigation row per field) and **Supply** (well, pump, pivot, water system, trough, rights, drainage).
- **Today strip:** `Drought 62% of normal` · `Tonight 1 °C` · `Winterise by day 280 · 34 days` · `Season 18.2 / 25 ML` · `Well 3,000 LPM` · `Today 1 pass · 42 kWh · $5.04`. Every number keeps its unit; the winterisation chip turns danger at day 280 and links to the burst card.
- **Field irrigation row:** field id and crop stage; a target-band bar with wilting point, current soil water and field capacity, and the deficit or excess priced in mm; pivot uniformity; right status chip; burst chip; a go/wait verdict with its reason ("window closes today", "soil too wet", "no right covers this parcel"); one primary `Irrigate` button and `Details`.
- **Irrigation run dialog (replaces the three-step wizard once a field is chosen):** the existing depth slider and numeric twin, a rate derived from well LPM, a source choice only when two sources exist, then a preview that adds **yield benefit (estimate)** and **well/right margin** to the existing volume, energy and cost lines.
- **Copy for the gates:** "12 mm on 40 ac = 1.9 ML. Right left: 1.1 ML. This run would exceed the right by 0.8 ML - reduce the depth or renew the right." and "Target band 18-26 mm; this field is at 12 mm. 40 mm would overshoot by 14 mm and buy no extra yield."
- **Confirm path:** confirm is disabled while the right gate fails, with the reason attached; a right that is `unknown` is labelled "not reported" and never reads as ok. On confirm, the form opens with field, depth and source prefilled, and the machine too when the action has a machine input (extend `irrigation-pass-wizard.tsx:226-241`).
- **Supply cards:** each of well, pump, pivot, water system and trough gets a compact card with condition gauge, due day, status, flow (LPM) and a "Fields depending on this" line of linked ids; clicking an id selects that field. A failed pump card states "Irrigation, stock water and milking are paused" with `Repair` and `Generator` buttons.
- **Winterisation card:** countdown, per-pivot checklist (already modelled in `water-plan.ts:620-676`), cost and the burst risk if missed. After a burst it becomes the **burst repair card**: affected fields, blocked work, repair cost, days left in the window, one `Repair burst` button.
- **Rights card:** keep the renewal table; add a per-right status chip (`active`, `expired`, `no right`) and a `Renew` action with its fee.
- Progressive disclosure: the six record tables stay, but behind an `All water records` disclosure; the primary surface is the three bands.

## Data and server needs

- Adopt the already-projected `desks.infrastructure` slices in the UI: `power` (`gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation`), `structures` (condition, resale, storm damage, flood protection) and `assetWatch` (`observe-views.ts:2240-2352`; typed as `unknown` at `protocol.ts:935`).
- Add a typed `WaterDeskView` to `DeskViews` (`protocol.ts:931-962`) with per field: right id/status/limit/used, burst state and repair window, pivot uniformity/condition/hours/fuel/service, soil-moisture target band and stress, well id and dependent field ids, trough temperature and state.
- Publish the target band from the engine numbers already used in `water-rights.ts` (`irrigationStageWeight` `:851`, `wellCapacityMm` `:286`) instead of a UI estimate.
- Add the machine prefill to the guided confirm (`irrigation-pass-wizard.tsx:226-241`).
- Add `PIPE_BURST_ACTIVE`, `WATER_RIGHT_EXPIRED`, `NO_WATER_RIGHT`, `PUMP_DEPENDENT_ORDER_BLOCKED` and `IRRIGATION_POWER_UNAVAILABLE` to `CODE_TEXT` (`language.ts:3-30`).
- No seed-bearing value is involved; keep the existing redaction and do not add a new route.

## Accessibility

- Keyboard path: Water tab -> field row -> depth (the range has a numeric twin, `irrigation-pass-wizard.tsx:431-454`) -> source -> Review -> form; focus returns to the field row on close.
- Drought, burst, right and freeze stay icon plus text plus number; the burst `role="alert"` is correct, but the winterisation deadline is colour-only until a label is added.
- Units: mm, ML, L, LPM, kWh, $/ML, °C and acres with tabular figures; add a L/ML and mm/in toggle.
- Reduced motion: the soil gauge settles to its final value; the pivot never animates (already true today).
- Plain-language tooltips for Kc, uniformity, deficit, wilting point and water right; `glossary.ts` currently has no water entries at all.

## Player mental model and learnability

- **Prerequisites:** crops need water inside a window; a well and a right supply it; freezing water breaks pipes; animals and the dairy need water too.
- **Likely misconception:** "more water is always better." The field row must show a target band with both deficit and excess priced, or a saturated field will look safer than a dry one.
- **First success:** saving a drought-stressed field with one well-timed run and watching the deficit close to zero.
- **Teaching order:** window and rate -> well and right -> energy cost -> winterisation and burst -> shared supply -> drought years -> stock water.
- **Safe practice:** practice mode; the run preview is labelled estimate; a burst repair is quoted before commit.

## Usability risks

- **A run is dispatched with an expired right because the pivot started** - prevention: the right chip sits inside the row and the confirm is gated; recovery: the refusal names the right and the `Renew` action.
- **A repaired burst leaves fields believed blocked** - prevention: the repair receipt lists the unblocked fields; recovery: the field row refreshes from the repaired pipe state.
- **Over-watering is done to be safe** - prevention: the band shows the excess cost and saturation risk; recovery: the row shows waterlogged soil and its crop effect.
- **Winterisation is postponed past day 280** - prevention: the countdown appears at the start of autumn with burst risk and repair cost; recovery: the burst card gives the window and affected fields.

## Emotional experience and pacing

- **Before:** the dry-week tension of a dropping soil gauge, or the calm of a full reservoir.
- **During:** focused satisfaction as the deficit closes; a spike of urgency at a burst.
- **After:** relief at a saved crop, or the slow worry of an expiring right.
- **Peak and ending:** the peak is a drought field recovering after one good run; the ending is a frozen winter with pipes intact. Remove dread: a burst should read as a solvable emergency with a window, not a punishment.

## Juice and feedback moments

- **Irrigation run settles** (level 2): the soil-moisture gauge rises to the settled value and the deficit chip closes; the numbers count up and end exactly; reduced motion: final gauge; sound: soft water patter, opt-in.
- **Winterisation complete** (level 3, a milestone): the countdown flips to `protected` and the burst risk dims; reduced motion: a static stamp; sound: a drained hiss, opt-in.
- **Burst repaired** (level 2): the blocked fields unblock one by one in the list; reduced motion: the final list; sound: one clamp click, opt-in.
- **Right expired** (level 1): an amber chip with the expiry day, no animation, no sound; the gated run button is the emphasis.

## Open questions

- Should the player manage one pivot or a priority order across many fields?
- How visible should well capacity be - a number, a band, or only on failure?
- Is a water right an annual cost, a one-time purchase, or both in this teaching model?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A run without a valid right is refused, and the refusal names the right status.
- [ ] Over-watering and under-watering are both shown against a target band.
- [ ] The winterisation countdown and the burst risk are visible before day 280.
- [ ] A burst blocks the affected fields and shows its repair window and cost.
- [ ] Pump failure visibly cascades to crop, stock and dairy water.
- [ ] Water, energy, repair and crop-sale entries reconcile once in the ledger.

## Core dependencies (out of scope)

- Water application, drought severity, uniformity, burst outcomes, well capacity and right checks are engine models; the UI displays them.
- Energy cost, repair cost, structure condition and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `IrrigationPassWizard` lets the player open the irrigation form while the water-right gate reads `unknown` or `0 ML left`; `rightOk` only drives a muted text line, not `canNext` or the confirm button (`irrigation-pass-wizard.tsx:181-207`, `365-372`). The engine already refuses with `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` (`water-rights.ts:1471-1472`).
  - The plan shows the field's current `soilWaterMm` but not the target band, deficit or excess, so the prompt's central misconception - "more water is always better" - is not corrected anywhere (`irrigation-pass-wizard.tsx:403-407`; `water-plan.ts:686-754` publishes Kc, stress and stage weight but no band).
  - No expected yield benefit is shown before a run; the preview prices litres, kWh and $ but not the crop outcome (`irrigation-pass-wizard.tsx:275-324`).
  - The well margin is not in the preview: `wellCapacityLpm` feeds a daily-capacity gauge on the desk (`water-desk.tsx:518-538`) but the wizard's gate list shows only machine, right and field (`irrigation-pass-wizard.tsx:182-207`).
  - The Pivot panel has no condition, hours, fuel, service ring or winterisation state; it reads `pivotUniformityPct` from fields plus machine LPM/status (`water-desk.tsx:830-888`), while those facts sit in the machine dossier under Equipment (`equipment-desk.tsx:758-1074`).
  - A burst is one global alert with one id and one repair button (`water-desk.tsx:466-482`; `water-plan.ts:409-428`). It neither lists the blocked fields nor shows the repair window per field, though the engine models both (`water-rights.ts:951-968`, `1021-1121`).
  - There is no water-system status card and no stock-water trough card. Trough freezing is represented only by the herd water action and a herd reserve number (`action-catalog.ts:225-232`; `view-model.ts:168-172`).
  - The desk reads only `infrastructure.assets` and `infrastructure.winterisation` from the server projection (`water-desk.tsx:350-373`); the published `power`, `structures`, `assetWatch` and `binDustRisk` slices go unused (`observe-views.ts:2240-2352`).
  - Source comparison has no caption and no unit toggle, and energy appears only for passes already posted today (`water-desk.tsx:611-692`, `539-545`).
  - The empty state names the absence, not the fix: there is no "buy a pivot, secure a right" next action (`water-desk.tsx:568-571`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
