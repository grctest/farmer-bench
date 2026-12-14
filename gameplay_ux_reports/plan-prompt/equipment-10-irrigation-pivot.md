# Irrigation pivot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-10-irrigation-pivot.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Water desk now has a Guided irrigation wizard, a pivot-uniformity panel, a winterisation checklist and a burst-pipe alert, but the planner has no soil-moisture bands, the pivot has no bound-field or asset story, and delivery, contractor fallback and controller policy are missing.

## What the prompt asks for

- Make water stress legible per field: which field is thirsty, how thirsty, and what a pass will cost before committing.
- Turn the 28-day pivot lead into a planning decision with a tracked install date.
- Make winterisation a visible deadline with a repairable consequence (burst pipe), not a silent loss.
- Teach wilting point, field capacity and saturation so watering a full root zone reads as waste.
- Show honest economics: water, diesel, engine hours and maintenance versus yield recovered.
- Keep every pass, breakdown and repair traceable in records and the inbox.
- Provide a pivot asset page, an Irrigation Planner, a winterisation panel, a shop compare card and useful empty states.
- Support a crew winterisation duty and an irrigation-controller policy whose automatic runs are all logged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See water stress / deficit per field | partial | partial | no | Field hints group `Soil moisture` values (`field-desk.tsx:80-96`, `159-229`); the Water desk shows per-field soil water and stress (`water-desk.tsx:1014-1081`); map tiles carry only crop/stage/acres (`view-model.ts:130-146`) |
| Irrigate with a preview | yes | yes | partial | `Guided irrigation` opens the pass wizard (`water-desk.tsx:436-464`); Irrigate maps to `irrigate_field` (`action-catalog.ts:125-131`); AI tool calls are listed in the transcript (`RunDetail.tsx:597-630`) |
| Soil-moisture bands (wilting / capacity / saturation) | no | no | no | The wizard offers only a 0-100 mm depth slider (`irrigation-pass-wizard.tsx:429-455`); `FieldChoice` carries `soilWaterMm` but not capacity or wilting point (`entity-choices.ts:4-13`) |
| Live cost/benefit while adjusting | partial | partial | no | Volume, energy and cost are estimated from depth, acres, LPM and tariff (`irrigation-pass-wizard.tsx:167-173`, `275-349`; `water-plan.ts:235-285`); no stress-relief delta |
| Track the 28-day delivery | partial | partial | no | Delivery window renders when a machine is on order (`equipment-desk.tsx:901-931`; `machine-dossier.ts:1247-1272`); the shop has no lead-time row (`shop-dialog.tsx:124-133`) |
| Winterise before the freeze | partial | partial | no | Frost card shows tonight/forecast, deadline and due count (`water-desk.tsx:890-1011`); `winterise_irrigation` is a specialist tool with no catalog definition (`field-work.ts:492-499`; `action-catalog.ts:1250-1264`) |
| Burst-pipe consequence and repair | partial | partial | no | Alert row plus any matching repair action (`water-desk.tsx:466-482`); repair window text (`water-desk.tsx:997-1008`); no recovery card |
| Pivot condition, hours, calibration | partial | partial | partial | Generic machine dossier: condition, fuel, hours, service, calibration, repair (`equipment-desk.tsx:758-1074`); `MachineView` carries `installedFieldId`, `leadTimeDays`, `fuelPct`, `calibration` (`observation.ts:886-980`) |
| Post-run summary and records | partial | partial | partial | Journal is browser-local (`language.ts:117-153`); `Since last turn` card (`GameScreen.tsx:921-939`); generic records (`records.ts:178-232`) |
| Controller / automation policy | partial | no | partial | Automation rule drawer shows status and rule (`equipment-desk.tsx:1405-1435`; `automation-plan.ts:193`) but there is no policy editor or run log |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No moisture-band planner.** The wizard's only water control is a depth slider; wilting point, field capacity and saturation are neither drawn nor explained, even though the field observation already publishes `fieldCapacityMm` and water-filled pore space (`observe-views.ts:3045`; `field-desk.tsx:83-86`).
- **No deficit headline or Water card.** A thirsty field is not announced on the field card; the player must open the Water desk or read generic hints.
- **Bound field is invisible.** `installedFieldId` is projected (`observation.ts:938-940`) but the planner never shows which field a pivot serves, and there is no reinstallation flow.
- **No pivot asset page.** The equipment dossier is generic; the pivot panel shows only uniformity and source status (`water-desk.tsx:830-888`), with no water-balance chart or winterised badge.
- **Winterisation is a text line, not a deadline.** There is no 14-day/3-day amber-to-red chip, and the action falls through to the generic form because it is a specialist tool.
- **Burst recovery is unresolved.** The alert picks any action matching `/burst|repair/` (`water-desk.tsx:389-393`) instead of a quoted repair card with downtime and a contractor fallback.
- **Shop compare is absent.** The equipment tab is a single Buy machinery button (`shop-dialog.tsx:124-133`); `shopCompare()` reads repair quotes only (`machine-dossier.ts:821-848`), so new/used/lease and lead time are never compared.
- **No contractor fallback from irrigation.** `hire_contractor` exists elsewhere in the tool index, but the planner or a broken pivot never offers it.
- **The post-run summary is not inspectable evidence.** The pivot log is the browser-local journal, not a server record, and there is no after-run stress or moisture readout.
- **Controller policy is read-only.** The rule drawer displays a rule (`equipment-desk.tsx:1409-1425`) but the player cannot set it, and automatic runs are not itemised.

## Proposed UX

- **Water chip on the field card** (Farm board or Selected entity): `Deficit 38 mm (est.) · stress high`, opening the Irrigation Planner; a second line names the bound pivot and its readiness.
- **Irrigation Planner** keeps the three steps Field, Amount, Review and adds: a bound-field chip with an explicit `Change field` reinstallation link; a soil-moisture gauge drawn as three labelled bands (wilting point / field capacity / saturation) with the current mm; ET deficit in mm; rate and duration in mm; source Well/River; and a live estimate card (water L, energy kWh, cost, engine hours, expected stress relief `est.`).
- **Saturation warning** in the preview: `The root zone is already full. Most of this water will run off.` with the wasted cost, plus `Wait N days` and another-field suggestion.
- **Pivot card in Equipment** (or a drawer from the Water desk): bound field, condition ring, engine hours, service due, install date, calibration, winterised badge and a water-balance sparkline with the three bands.
- **Winterisation strip** on the pivot card: freeze date, days left, checklist, lay-up cost, `Pipes at risk` and one confirm; the chip turns amber at 14 days and red at 3.
- **Burst-pipe recovery card**: repair quote, downtime, standard/express/yard choice, contractor fallback and a `next time` hint about the deadline.
- **Shop compare** in the equipment tab: new / used / lease columns, delivery lead, and explicit `Used: not available` / `Lease: not available` rows with a one-line reason.
- **Automation policy drawer** for an irrigation controller: policy lines (never irrigate above 90% field capacity, winterise by deadline) and a run log with before/after moisture; the AI cockpit shows each automatic decision as a step.
- **Primary flow:** deficit chip -> planner -> confirm bound field -> adjust mm and watch estimates -> Review -> engine preview -> confirm -> summary line and ledger post -> schedule the next check or winterise.
- **Labels and modes:** estimates carry `est.` until the engine settles; units are mm, %, h, L and currency. The Guided planner is `Human + advisor`, the Manual `irrigate_field` form is `Human`, a controller policy is `Hybrid`, and a model-run pass in the AI cockpit is `AI`.

## Data and server needs

- Add a typed `FieldWaterView` to `TurnContext` (`protocol.ts:1191-1219`) with soil water mm, field capacity, wilting point, saturation, ET deficit, stress factor, pivot uniformity and irrigation-window state; most values already exist in the field observation (`observe-views.ts:2743`, `3045`; `agronomy-field-weather.ts:258-320`).
- Extend `MachineView` (`observation.ts:886-980`) with pivot-specific fields already in state: winterised year/day, pump fuel buffer (only if consumed), bound field, and calibration kind.
- Type the `infrastructure.winterisation` desk payload (`deadlineDay`, `dueCount`, `forecastMinC`, `burstCostEstimateCents`, `freezeRiskTonight`) in `DeskViews` (`protocol.ts:931-962`) instead of reading it as `unknown` (`water-desk.tsx:350-356`).
- Return typed preview details for `irrigate_field` (mm, litres, kWh, cents, hours, expected ET-deficit change) rather than primitive key/values (`PreviewResult` at `protocol.ts:1240-1248`).
- Promote the pivot action log (runs, maintenance, winterisation, repairs) into `collectEntityRecords` output (`records.ts:178-232`) or a typed pivot records route.
- Expose the planting/irrigation window from the catalog (`crops.ts:274-299`) if the engine wants the planner to say `in window`.

## Accessibility

- Keyboard: the Water chip is tab-reachable, focus lands on the depth slider, arrows adjust it, Enter previews, and Confirm is a separate explicit button.
- Moisture bands use labels and hatch patterns as well as colour; warnings pair an icon with text.
- `prefers-reduced-motion` stops sprinkler animation and chart tweening (`global.css:216`).
- Numbers carry units (mm, %, h, L, currency) with thousands separators; deltas are signed and explained in words.
- Gauges expose text alternatives such as `42% of field capacity, 38 mm deficit` for screen readers.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card, knows a crop can be short of water, and understands a pivot is bound to one field.
- **Likely misconception:** a wet-looking field is watered enough, or more water is always better. The bands separate wilting point, field capacity and saturation, and a pass on saturated soil wastes diesel.
- **First success:** water one stressed field with the one-slider guided pass and watch the moisture bar and stress colour improve.
- **Teaching order:** the deficit chip, the three bands, rate and duration, cost versus stress relief, winterisation, then calibration and repair.
- **Safe practice:** a rejected or cancelled run never changes field water or mints yield, and the contractor fallback waters the field without pivot hours.

## Usability risks

- **Irrigating a saturated field** - prevention: the gauge shows the saturation band and the preview names runoff and wasted cost; recovery: `Wait N days` with another field suggested.
- **Missing the winterisation deadline** - prevention: a banner from 14 days before the freeze, amber at 14 and red at 3; recovery: the burst-pipe card carries a repair quote and a `next time` hint.
- **Assuming the pivot can water any field** - prevention: the planner shows the bound field chip only; recovery: changing the field is an explicit reinstallation flow.
- **Reading the cost estimate as the final bill (trust)** - prevention: every preview figure is `est.` with units and the note that the engine settles the pass; mode labels as above. Recovery: the pivot log shows the settled ledger line and field moisture, and previews never show a price the ledger will not charge.

## Emotional experience and pacing

- **Before:** stewardship and mild worry as the deficit crosses the threshold.
- **During:** calm precision adjusting mm against the bands.
- **After:** quiet pride as the stress colour improves; honesty when the pass was mostly runoff.
- **Peak and ending:** the moisture bar moving after the run is the peak; the ledger line and journal entry are the ending. Remove the dread of a silent freeze loss.

## Juice and feedback moments

- **Run completes** (level 2): the moisture bar fills toward field capacity and the sprinkler arc sweeps once; reduced motion: bar updates without the arc; sound: water hiss, opt-in.
- **First guided pass completes** (level 3 milestone): applied mm count up to the settled value; reduced motion: final value only; sound: water hiss, opt-in.
- **Winterisation confirmed** (level 2): the pivot folds into a stored icon and the deadline chip clears; reduced motion: instant state; sound: valve close, opt-in.
- **Saturated-soil warning** (level 1): the saturation band highlights with the wasted cost; reduced motion: same; sound: none.
- **Freeze countdown** (level 1): the chip turns amber then red as days run out; reduced motion: static text; sound: none.

## Open questions

- At what ET deficit does a pass actually pay, and is that threshold honest in the Water chip?
- Do students understand field capacity without a tooltip, or does the band need a short lesson?
- Is the winterisation deadline memorable enough as a seasonal duty, or should it appear on the Today list every day in the last week?

## Acceptance criteria

- [ ] A student can water a stressed field without reading JSON or a tool name.
- [ ] Every expensive or irreversible action (buy, winterise, repair, sell) has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable in the pivot log.
- [ ] A saturated field is refused in plain language with a next step.
- [ ] The winterisation deadline is visible at least 14 days ahead; missing it produces a visible repair task.
- [ ] Water applied appears in field moisture and in the ledger exactly once.
- [ ] The contractor fallback is offered when the pivot is out of service.
- [ ] A pivot bound to field A cannot silently water field B; changing the bound field is an explicit reinstallation flow.
- [ ] Estimates are labelled `est.` with units, and the settled ledger line matches the preview.

## Core dependencies (out of scope)

- The ET model, water-stress yield response, field-capacity arithmetic, burst-pipe probability, lay-up fee, diesel pricing and auction noise are engine-owned; the UX only surfaces their outcomes.
- Whether the pump consumes fuel from a buffer, and any yard-tank reserve behaviour, must come from the engine; do not invent a fuel gauge the simulation cannot honour.
- If irrigation calibration or a cold-start penalty is not live in a given build, hide the control rather than showing a dead dial.
- Auction commission, transport fees and depreciation floors are engine economics; the UI displays the final numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **No moisture-band planner.** The wizard's only water control is a depth slider; wilting point, field capacity and saturation are neither drawn nor explained, even though the field observation already publishes `fieldCapacityMm` and water-filled pore space (`observe-views.ts:3045`; `field-desk.tsx:83-86`). - still open
  - **No deficit headline or Water card.** A thirsty field is not announced on the field card; the player must open the Water desk or read generic hints. - still open
  - **Bound field is invisible.** `installedFieldId` is projected (`observation.ts:938-940`) but the planner never shows which field a pivot serves, and there is no reinstallation flow. - still open
  - **No pivot asset page.** The equipment dossier is generic; the pivot panel shows only uniformity and source status (`water-desk.tsx:830-888`), with no water-balance chart or winterised badge. - still open
  - **Winterisation is a text line, not a deadline.** There is no 14-day/3-day amber-to-red chip, and the action falls through to the generic form because it is a specialist tool. - still open
  - **Burst recovery is unresolved.** The alert picks any action matching `/burst|repair/` (`water-desk.tsx:389-393`) instead of a quoted repair card with downtime and a contractor fallback. - still open
  - **Shop compare is absent.** The equipment tab is a single Buy machinery button (`shop-dialog.tsx:124-133`); `shopCompare()` reads repair quotes only (`machine-dossier.ts:821-848`), so new/used/lease and lead time are never compared. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - **No contractor fallback from irrigation.** `hire_contractor` exists elsewhere in the tool index, but the planner or a broken pivot never offers it. - still open
  - **The post-run summary is not inspectable evidence.** The pivot log is the browser-local journal, not a server record, and there is no after-run stress or moisture readout. - still open
  - **Controller policy is read-only.** The rule drawer displays a rule (`equipment-desk.tsx:1409-1425`) but the player cannot set it, and automatic runs are not itemised. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
