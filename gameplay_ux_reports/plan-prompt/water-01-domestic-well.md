# Domestic well - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-01-domestic-well.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk already shows the well's flow, annual limit, tariff and reliability, the season capacity bars, the drought gauge, per-right remaining ML and expiry with an in-place Renew, the day-280 winterisation checklist and a burst banner, and the guided pass wizard estimates litres, kWh and cents; but there is no well detail screen or status pill, the "Today's well capacity" gauge is raw design LPM rather than the drought-cut deliverable depth, the `WELL-<field>` identity never reaches a player surface, the amount slider is a fixed 0-100 mm with a 12 mm default, and no setback view or per-right deal preview exists.

## What the prompt asks for

- Make the well a visible character: flow, annual limit, reliability, energy tariff and condition in one place.
- Teach that the well is capped per day and per year, and that drought cuts its output.
- Connect a pass to consequences: water applied, energy paid, yield protected and right consumed.
- Make the `WELL-<field>` right legible: which field it serves, when it expires, how much is left.
- Keep cold-season duties impossible to forget: winterise before day 280, repair a burst inside its window.
- Keep well, house and surface-water setbacks visible when placing or irrigating.
- Provide a Well header, capacity card, drought banner, right card, irrigation dialog, winterisation panel, burst banner, setback map and empty state.
- Preview mm, litres, kWh, cents, stage weight, annual limit after, daily capacity after and the drought cut before commitment.
- End the pass on an in-dialog receipt with the settled numbers and `Irrigate again` / `Done`.
- Warn on near-limit, near-capacity, drought, winterisation due in 14 days, burst, saturation, wilting point and setback breach.
- Bound the amount slider by today's deliverable millimetres, defaulted to the stage-suggested amount.
- Reject with a specific sentence and a next action, changing no water, cash or right volume.
- Guide the first irrigation, introduce source comparison at the first drought, script the first burst.

## Current UX support

Legend: yes = the surface does the player-facing job today; partial = something adjacent exists but the job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Well facts in one place | partial | partial | no | The Sources card prints flow, annual limit, tariff, acres and expiry per source row (`water-desk.tsx:705-748`, `:334-349`) from generic records (`water-plan.ts:100-171`); condition and pump efficiency sit only in the raw record detail (`water-desk.tsx:2123-2212`) |
| Daily and annual caps taught | partial | partial | no | Season used gauge and limit/used/left text (`water-desk.tsx:625-657`); "Today's well capacity" gauge is the sum of design LPM (`:403-409`, `:658-669`) against the annual daily share (`:658-666`), not the drought-cut depth from `wellCapacityMm` (`water-rights.ts:286-300`) |
| Drought cut explained | partial | partial | no | Drought gauge with the source key (`water-desk.tsx:686-696`, `water-plan.ts:897-924`); no sentence about the well's cut and no per-field deliverable mm on the desk |
| Irrigation consequence preview | partial | partial | no | Wizard preview shows depth, acres, volume, energy and cost as estimates (`irrigation-pass-wizard.tsx:388-417`); no annual-limit-after, daily-capacity-after or drought cut |
| `WELL-<field>` right legible | partial | partial | no | Rights card lists `WR-<field>` with source badge, remaining ML, expiry, acres, limit, tariff (`water-desk.tsx:913-1093`); `fieldOfRight` maps the id back to a field for prefill (`:283-287`); the well id `WELL-<field>` (`water-rights.ts:105-108`) appears nowhere as a card |
| Renewal in place | partial | partial | no | Renew opens `buy_water_right` prefilled with field, source and one year (`water-desk.tsx:966-986`, `:439-459`); the form shows no price, expiry or feasibility |
| Winterisation deadline and status | partial | partial | no | Deadline day, overdue count, per-field rows and the checklist with a progress gauge (`water-desk.tsx:1156-1277`, `observe-views.ts:2951-2972`); the deadline is day 280 (`water-rights.ts:951`) but no 14/7/2-day countdown and the alert fires only once overdue (`observe-alerts.ts:1276-1294`) |
| Burst visible and repairable | partial | partial | no | Burst banner names the record and offers the repair action (`water-desk.tsx:606-622`); the repair-window line reads field records only (`:1263-1274`); the 21-day window and 65,000¢ bill are engine constants (`water-rights.ts:965-968`, `:1065-1073`) |
| Setbacks visible while irrigating | no | partial | no | Only the specialist `set_field_setbacks` form (`registry/water.ts:590-709`) and a glossary line (`glossary.ts:591`); the engine check runs at settlement (`water-rights.ts:1393-1429`, `:1821-1832`) and the dialog never shows the distances |
| Receipt with settled mm, litres, kWh, cents | partial | partial | no | The generic receipt stage shows only `*Cents` detail keys (`action-dialog.tsx:883-934`); the per-field settled year totals and last pass live in the wizard footer (`irrigation-pass-wizard.tsx:449-460`) from `waterBudget.irrigation` (`observe-alerts.ts:3746-3778`) |
| Bounded amount with stage default | no | no | no | The slider is 0-100 mm with `mm` state initialised to 12 (`irrigation-pass-wizard.tsx:121`, `:601-628`); the engine rejects above deliverable mm (`water-rights.ts:749-769`) |
| Source choice as two priced cards | partial | partial | no | Two plain Well/River buttons without numbers (`irrigation-pass-wizard.tsx:693-723`); the comparison table sits below them (`:754-816`) |
| Blocked reason with next action | partial | partial | no | The engine-gate alert shows the code and reason when a 1 mm probe is refused (`irrigation-pass-wizard.tsx:479-511`); `language.ts` has no copy for `NO_WATER_RIGHT`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` or `WATER_RIGHT_ACREAGE_EXCEEDED` (`language.ts:3-376`, `explainCode` `:377-392`) |
| Empty state | partial | partial | no | "No well, river or pivot sources reported" (`water-desk.tsx:708-711`) and "No water-right records reported" (`:916-919`); neither points at the real acquisition path |

## Gaps

- The well has no detail screen and no status pill: `Running`, `Drought-limited`, `Winterised` and `Burst` are never assembled anywhere; the desk spreads them across the Sources row, the drought gauge and the burst banner (`water-desk.tsx:705-748`, `:686-696`, `:606-622`).
- "Today's well capacity" is misleading: it sums persisted design LPM (`observe-alerts.ts:3730-3733`) and compares it to `season.limitMl / 365` (`water-desk.tsx:408-409`), while the engine delivers `capacityLpm × 1440 × condition × (1 − 0.25 × drought)` (`water-rights.ts:286-300`). A drought week shows a full gauge and then a clamped pass.
- The irrigation dialog cannot show the annual limit after or the daily capacity after because the field observation publishes no per-field deliverable mm (`observe-alerts.ts:3722-3779`); the engine only exposes it through the tool result (`registry/water.ts:297-298`).
- The amount slider is unbounded by today's deliverable mm and defaults to 12 mm, not the stage suggestion (`irrigation-pass-wizard.tsx:121`, `:601-628`); the stage weight is a note, not a marker on the track (`:724-753`).
- The source cards carry no tariff or reliability on their faces (`irrigation-pass-wizard.tsx:693-723`), and the wizard's `lpm` uses catalog reliable flow without the drought availability factor (`:151-156`, `water-plan.ts:1044-1074`), so its hours estimate ignores the drought cut.
- The wizard's energy estimate reads any `kwhPerMl` record (`irrigation-pass-wizard.tsx:90-97`, `:160`) and omits pump efficiency, while the settled bill divides by it (`water-rights.ts:792-828`); the estimate understates the real kWh.
- `WELL-<field>` is never shown as a right: rights are `WR-<field>` (`water-rights.ts:100-108`), the well record is buried in the generic record list, and the right card does not say "serves Field 2" in words.
- Winterisation has no pre-deadline warnings (14/7/2 days), no line-level names, and no `Winterise all`; the overdue alert is the first signal (`observe-alerts.ts:1286-1294`), and a missed deadline only becomes a burst at Night (`agronomy-field-weather.ts:253-302`).
- The burst banner only appears when a record carries burst text (`water-plan.ts:418-486`); the per-field `burstUntilDay` stamp is not projected to the desk, so the banner can be absent while irrigation is blocked.
- No setback map, no breach warning in the dialog, and no explanation of the 0.7 efficacy penalty (`water-rights.ts:1393-1429`).
- The Renew flow silently ignores a changed acres value: `buy_water_right` returns every supplied `acres` as an ignored arg because the right always covers the whole field (`registry/water.ts:359-365`, `water-rights.ts:245-253`).
- The generic receipt for an irrigation order is a queue ticket, not the settled pass: the tool creates a work order (`field-work.ts:466-488`), and the settlement lands later in `water.irrigationEvents` (`water-rights.ts:1883-1901`).
- The `test_well` service (250¢ for +5 condition, `registry/water.ts:39`, `:516-589`) is never offered from the well card.

## Proposed UX

- **Well card** at the top of the Water & Energy desk, one compact row per well: `💧 WELL-2 · serves Field 2 · 150 LPM · 92% reliable · 12¢/kWh · condition 96% · Running`, with a small daily bar (used / deliverable today) and an annual bar (used / 25 ML). The two bars carry numbers and units; the row is the only always-visible layer.
- **Well detail sheet** (one layer down): header facts, the drought line ("Dry spell: delivering about 82% of normal today"), today's deliverable mm per field, the energy today (passes, kWh, ¢) and the last settled pass. Verbs: `Irrigate`, `Test well`, `Winterise`, `Repair burst`, `Setbacks`.
- **Right dossier** replaces the flat rights list row when expanded: `WR-2 · Field 2 · well · 28 ac · 25 ML/yr · 12.4 ML left · expires year 4 (in 1,096 days)`, a `Renew` button whose sheet shows years, price per year and the new expiry, and a note that acres always follow the field.
- **Irrigation dialog**: keep the three steps (Field → Amount → Review), but bound the slider by the field's deliverable mm from the service/tool projection, draw the stage-suggested marker on the track, and default to it. Source cards show `Well · 12¢/kWh · 92%` and `River · 11¢/kWh · 75%`, with a disabled card keeping its name and stating the reason on its face.
- **Deal line on Review**: `12 mm · 48,562 L · 87 kWh · 1,044¢ · well limit 12.4 ML after`, built from the estimate lines and the right's remaining ML; the estimates keep the `est.` chip that `PreviewPanel` already supports (`game-flows.tsx:19-29`).
- **Receipt**: after the order settles, the pass receipt should show mm, litres, kWh, cents, limit after and any clamp ("requested 14 mm, delivered 8 mm - well capacity") from the engine's `IRRIGATION_CAPACITY_CLAMPED` notice (`water-rights.ts:1762-1778`), with `Irrigate again` and `Done`.
- **Winterisation panel**: a deadline strip `Day 280 · 34 days left` that turns amber at 14, orange at 7 and red at 2; rows per field with `not started` / `done` and the 6,000¢ cost; one `Winterise all` button with the total cost before the press (`water-rights.ts:962`).
- **Burst banner**: name the field, `irrigation blocked`, the repair bill and `17 days left`, and keep it until repaired; if the repair window has closed, say the line is out until spring with `Irrigate elsewhere`.
- **Setback strip** in the dialog: `Well 45 m · House 25 m · Water 60 m`, with a warning row when the requested mm crosses a threshold, explaining the 0.7 efficiency penalty in words rather than only applying it.
- Primary flow: field card or desk → Well card → `Irrigate` → amount (bounded, marker) → source card → Review with the deal line → confirm → receipt with settled numbers and the updated limit.

## Data and server needs

- Project per field: `deliverableMmToday`, `annualLimitMl`, `annualUsedMl`, `annualRemainingMl`, `wellConditionPct`, `pumpEfficiency`, `droughtAdjustedWellCapacityLpm` and `setbackDistances` into the field observation; most already exist in `FieldWaterBudgetView` (`water-rights.ts:2058-2074`) but are not forwarded (`observe-alerts.ts:3722-3779`).
- Add `burstUntilDay`, `repairWindowDaysLeft`, `winterisationDueInDays` and `winterisedDay` per field to the infrastructure desk projection (`observe-views.ts:2951-2972`, `:3363`).
- Carry `energyKwhPerMl`, `pumpEfficiency` and `energyCostCentsPerKwh` on the source option so the wizard can show an honest kWh estimate (`water-plan.ts:1044-1074`).
- Surface the well record's `condition`, `capacityLpm`, `lastTestDay` and the right's `expiresYearIndex` in the Sources and Rights cards without the 14-field truncation of `collectEntityRecords` (`records.ts:217-233`).
- Add the water rejection codes to `language.ts` or forward `WATER_REJECTION_SENTENCES` (`observe-alerts.ts:3314-3331`) into the UI map.

## Accessibility

- Keyboard path: Office tab → Water & Energy → Well card → `Irrigate` → field list → slider (arrows, typed entry) → source card → Review → Confirm; the shared dialog already traps focus and restores it (`action-dialog.tsx:137`, `:226-228`).
- The depth input has an accessible name with the unit (`irrigation-pass-wizard.tsx:620`); keep that when the slider becomes bounded and add `aria-valuetext` with mm and the remaining limit.
- Drought, burst and winterisation states must use icon plus text, never colour alone; the existing badges are textual (`water-desk.tsx:1163-1165`, `:1948-1951`).
- All values carry units and tabular figures (`water-desk.tsx:203`, `:935-939`); the capacity and right bars need a data-table alternative.
- Reduced motion: no water-level animation; values update instantly (`global.css:216-218`, `juice.ts:14-21`).
- At 360 px the cards already stack (`lg:grid-cols-2`, `water-desk.tsx:624`); verify the Well row and the dialog keep 44 px targets and no horizontal scroll.

## Player mental model and learnability

- **Prerequisites:** a field needs water, and a water right is what lets it irrigate.
- **Likely misconception:** the well is unlimited and drought-proof. The capacity card must show today's *deliverable* mm beside the annual bar, not a design-flow gauge.
- **First success:** irrigate the starter field and see mm, litres, kWh and cents settle into the receipt and the field's water bar.
- **Teaching order:** irrigate with the starter right → read the two caps → meet the drought cut → compare with the river → winterise → repair a burst.
- **Safe practice:** the tutorial pass uses a fixed low amount on the starter field, and Review is a dry run so nothing commits before Confirm (`action-dialog.tsx:433-438`).

## Usability risks

- **Running past the annual limit** - prevention: the per-right annual bar plus a "nearly used" warning; recovery: switch source or wait for the yearly reset (the engine resets used ML each year, `water-rights.ts:121-139`).
- **Requesting more mm than the well can deliver today** - prevention: the bounded slider and the deliverable mm line; recovery: an `Apply N mm instead` button that sets the slider to the engine's suggested depth (`water-rights.ts:749-769`).
- **Misreading which field a right serves** - prevention: the dossier says `serves Field 2` and shows acres, expiry and remaining ML together; recovery: renew or re-target from the dossier.
- **Trusting the energy estimate as the bill** - prevention: label it `est.` and show the pump-efficiency line; recovery: the receipt repeats the settled kWh and cents from the irrigation event (`water-rights.ts:1856-1877`).
- **A missing capacity reading drawn as zero** - prevention: `Delivery not measured` instead of an empty bar when the value is absent; the current code hides the gauge entirely (`water-desk.tsx:658`, `:697-701`).

## Emotional experience and pacing

- **Before:** quiet confidence in an old, dependable well.
- **During:** careful arithmetic - mm, kWh, cents - with the deal line keeping the bill next to the benefit.
- **After:** satisfaction from a protected crop and an honest limit.
- **Peak and ending:** the first drought week where moving a field to the river saves the crop is the peak; the winterisation receipt is the ending. Remove bill shock by never letting the settled cost exceed the preview without a named clamp.

## Juice and feedback moments

- **Pass settles** (level 2): the field water bar rises, the receipt ticks mm → L → kWh → ¢, and the annual bar drops; reduced motion: final values with a one-frame highlight; sound: water, opt-in.
- **Drought banner** (level 1): the amber line states the well's percentage of normal; reduced motion: same; sound: none.
- **Winterised** (level 2): the well pill flips to `Winterised` with a check and the deadline strip turns green; reduced motion: instant; sound: none.
- **Burst repaired** (level 2): the banner collapses and the blocked field chip clears; reduced motion: instant; sound: wrench, opt-in.

## Open questions

- Is 12¢/kWh against the river's 11¢ enough of a trade for students to feel the source choice, or does the kWh-per-ML difference (1.8 vs 0.9) need to be the headline?
- Does the day-280 deadline land inside a normal play session, or should the first winterisation be a tutorial beat?
- Are setbacks clearer as a hard block or as the explained 0.7 efficiency penalty?

## Acceptance criteria

- [ ] A student can irrigate a field from the well without reading JSON or a tool name.
- [ ] Every irrigation shows mm, litres, kWh and cents before it is confirmed.
- [ ] The drought cut and its effect on today's deliverable water are visible.
- [ ] A right's acres, expiry and remaining volume are visible and renewable in place.
- [ ] The winterisation deadline is visible for weeks and completing it is confirmed.
- [ ] A burst pipe blocks irrigation, shows the repair window and can be repaired.
- [ ] A blocked irrigation explains one specific reason and offers a next action.
- [ ] The result appears in the journal/inbox and can be inspected from the well screen.
- [ ] A rejected action changes no water, cash or right volume.
- [ ] No raw tool name, JSON or right id appears on a player surface; `WELL-2` is a label and its id only a hover title.
- [ ] The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted to the stage suggestion; a test names that a request above the limit is clamped with a visible explanation.
- [ ] The pass ends on a receipt stage with the settled litres, kWh, cents and annual limit after, announced as a live region.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean with the dialog and burst banner open.
- [ ] An unmeasured capacity reading says "Delivery not measured" and is never rendered as an empty bar; a test names that behaviour.

## Core dependencies (out of scope)

- Well flow, drought severity, reliability and energy tariff values come from the water catalog and the weather engine (`catalog/water.ts:63-109`, `catalog/data/water/water.json`).
- Daily well capacity, stage weights and the drought cut are engine math (`water-rights.ts:286-300`, `:830-861`); the UI only displays them.
- Burst occurrence, the repair window and setback distances are engine rules (`water-rights.ts:1021-1073`, `:1393-1429`).
- Yield response to water stress is engine calibration; the UI shows direction and a range, not the formula.
