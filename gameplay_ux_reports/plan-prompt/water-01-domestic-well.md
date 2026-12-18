# Domestic well - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/water-01-domestic-well.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Water desk still carries the well's season limit and used ML (`water-desk.tsx:627-659`), the engine source table with drought-adjusted flow, tariff per ML, reliability and availability (`:833-911` from `water-plan.ts:1046-1076`), rights with remaining ML, expiry and an in-place Renew (`water-desk.tsx:915-1095`), the day-280 winterisation block and checklist (`:1158-1279`, `observe-views.ts:2933-2954`) and a burst banner with its repair action (`water-desk.tsx:608-624`). Three things moved: the water service observation now publishes the drought-cut per-field `flowPerHour` and `droughtSeverity` (`observe-alerts.ts:3810-3818`, `:3847`, `:3876`), the wizard's flow estimate now reads the engine's drought-adjusted `reliableFlowLpm` instead of catalog design flow (`irrigation-pass-wizard.tsx:70-90`, `observe-alerts.ts:3492`), and every water rejection code now has player copy in `language.ts` (`:455`, `:822`, `:854`, `:920`, `:1009-1022`). Still missing: a well identity with a status pill, a per-field deliverable depth or binding limit in the dialog, a bounded stage-defaulted amount slider, a pump-efficiency energy estimate, a pre-deadline winterisation countdown with cost, setback distances, and a burst repair-window readout that does not depend on record text. The "Today's well capacity" gauge also remains wrong twice over: it uses design LPM and it sums a farm-wide value once per field (`water-desk.tsx:405-409`, `observe-alerts.ts:3722-3725`).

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
| Well facts in one place | partial | partial | no | The Sources card prints only facts a matching record carries (`water-desk.tsx:336-351`, rows `:716-746`); the engine source table shows drought-adjusted flow, tariff per ML, reliability and availability (`:833-911`); the rights card adds limit, acres, expiry, remaining ML and tariff (`:915-1095`); condition and pump efficiency appear only in the generic record detail (`:2170-2213`), capped at 14 fields (`src/_elysia/app/src/sessions/records.ts:167`, `:216-232`). No well header or status pill exists. |
| Daily and annual caps taught | partial | partial | no | Season gauge and limit/used/left line (`water-desk.tsx:627-659`). "Today's well capacity" sums `waterBudget.wellCapacityLpm` across fields (`:405-409`, `:660-679`), but each field's value is already the farm-wide design sum of wells (`observe-alerts.ts:3722-3725`), so it inflates with field count; it is compared to `season.limitMl / 365` (`water-desk.tsx:410-411`). The drought-cut depth (`water-rights.ts:366-384`) is not used. |
| Drought cut explained | partial | partial | no | One farm-wide drought gauge reads whichever field key matches (`water-desk.tsx:688-698`, `water-plan.ts:899-926`); the source table prints an availability percentage (`water-desk.tsx:896-900`); the water service publishes `droughtSeverity` (`observe-alerts.ts:3876`) but there is no well-specific cut sentence and no deliverable mm. |
| Irrigation consequence preview | partial | partial | no | The wizard preview shows depth, acres, volume, energy and cost as estimates (`irrigation-pass-wizard.tsx:326-424` via `water-plan.ts:297-332`), plus the season budget and the settled-year receipt (`:425-467`); no annual-limit-after, daily-capacity-after or drought cut. |
| `WELL-<field>` right legible | partial | partial | no | Rights are listed with their facts (`water-desk.tsx:915-1095`); `fieldOfRight` maps only `WR-` ids (`:285-289`); `WELL-<field>` exists only as an engine id (`water-rights.ts:174-182`), visible through record ids and the `test_well` form. |
| Renewal in place | partial | partial | no | `Renew` opens the generic `buy_water_right` form prefilled (`water-desk.tsx:968-988`, `:441-461`); no price, expiry or feasibility before the form; a supplied acres value is echoed as ignored (`registry/water.ts:361-367`); the desk note says the right is rebought with a fresh expiry (`water-desk.tsx:993-999`) while prior `usedMl` is carried into the new right (`water-rights.ts:325-333`). |
| Winterisation deadline and status | partial | partial | no | Deadline day, overdue count, forecast and burst estimate from `desks.infrastructure.winterisation` (`water-desk.tsx:1171-1183`, `observe-views.ts:2933-2954`); per-field rows and checklist (`water-desk.tsx:1184-1264`, `water-plan.ts:700-756`); no days-left countdown, no winterise-all cost; the inbox alert fires only after day 280 (`observe-alerts.ts:1275-1293`). |
| Burst visible and repairable | partial | partial | no | The banner reads burst text from entity records and offers the repair action (`water-desk.tsx:608-624`, `water-plan.ts:420-488`); the reliable live signal is `PIPE_BURST_ACTIVE` in the water service row (`observe-alerts.ts:3821-3848`); repair-window days and per-field burst stamps are only in `get_irrigation_status` (`registry/infrastructure.ts:600-646`); constants `water-rights.ts:1041-1044`. |
| Setbacks visible while irrigating | no | partial | no | Only the `set_field_setbacks` form (`registry/water.ts:592-711`) and an order-time warning (`field-work-irrigation-gates.ts:79-136`); the field observation publishes no distances and the wizard shows none; engine check `water-rights.ts:1456-1492`. |
| Receipt with settled mm, litres, kWh, cents | partial | partial | no | The shared receipt stage exists and is a live region (`action-dialog.tsx:492-505`, `:1043-1134`, `:1065`); its tool lines keep only settlement-shaped keys (`settlement-preview.ts:37-50`, `:63-64`), so `costCents` appears but `volumeMl` and `energyKwh` do not; the wizard footer repeats the per-field settled year totals (`irrigation-pass-wizard.tsx:429-467`, `water-plan.ts:252-280`). |
| Bounded amount with stage default | no | no | no | Slider is 0-100 mm and the state starts at 12 mm (`irrigation-pass-wizard.tsx:120-124`, `:607-633`); the engine refuses above deliverable capacity (`water-rights.ts:718-859`). |
| Source choice as two priced cards | partial | partial | no | Two bare Well/River buttons (`irrigation-pass-wizard.tsx:699-729`) with the comparison table below (`:760-822`); the choice changes only the estimate because `irrigate_field` takes no source argument (`field-work.ts:470-488`). |
| Blocked reason with next action | partial | partial | no | The engine-gate alert shows code, reason and enabling action (`irrigation-pass-wizard.tsx:485-517`); `language.ts` now has copy for all the water codes (`language.ts:455`, `:822`, `:854`, `:920`, `:1009-1022`). |
| Empty state | partial | partial | no | "No well, river or pivot sources reported" (`water-desk.tsx:710-713`) and "No water-right records reported" (`:918-921`); neither names the acquisition path. |

## Gaps

- The well has no detail screen and no status pill: `Running`, `Drought-limited`, `Winterised` and `Burst` are never assembled; they are spread across the Sources badge, the drought gauge, the water service row and the burst banner (`water-desk.tsx:716-746`, `:688-698`, `:1563-1637`, `:608-624`).
- The capacity card is misleading twice: "Today's well capacity" is design LPM (`observe-alerts.ts:3722-3725`), not the drought-cut depth (`water-rights.ts:366-384`); and because the same farm-wide sum is repeated in every field's `waterBudget`, the desk adds it once per field (`water-desk.tsx:402-409`). A drought week can show a full gauge and then a clamped pass.
- The dialog cannot show the annual limit after or the daily capacity after. The observation now publishes the drought-cut `flowPerHour` and `droughtSeverity` (`observe-alerts.ts:3810-3818`, `:3847`, `:3876`) but no `deliverableMmToday` or `bindingLimit`; the wizard does not convert flow and acres into a mm bound.
- The amount slider is unbounded by today's deliverable mm and defaults to 12 mm, not the stage suggestion (`irrigation-pass-wizard.tsx:120-124`, `:607-633`); the stage weight is a note, not a marker on the track (`:730-759`).
- The source cards carry no tariff or reliability on their faces (`irrigation-pass-wizard.tsx:699-729`), and picking one only changes the estimate - the pass uses the field's held right (`field-work.ts:470-488`).
- The wizard's flow estimate now uses the drought-adjusted `reliableFlowLpm` from `waterBudget.sources` (`irrigation-pass-wizard.tsx:70-90`, `observe-alerts.ts:3492`) - fixed - but it falls back to unadjusted record LPM (`irrigation-pass-wizard.tsx:153-158`) and still ignores pump efficiency: `energyRate` reads a bare `kwhPerMl` record (`:92-99`) while the settled bill divides by `pumpEfficiency` (`water-rights.ts:873-889`, `:1913-1932`), so the estimate understates kWh and cents by roughly 1/0.65.
- `WELL-<field>` is never shown as a right: rights are `WR-<field>`, the well record is buried in the generic record list, and the right card never says "serves Field 2" in words (`water-rights.ts:174-182`, `water-desk.tsx:915-1095`).
- Winterisation has no pre-deadline warnings (14/7/2 days), no per-field cost and no `Winterise all`; the deadline alert is the first signal and it fires only once overdue (`observe-alerts.ts:1275-1293`); a missed deadline only becomes a burst at Night (`agronomy-field-weather.ts:250-299`).
- The burst banner appears only when burst text survives the 14-field entity-record cap (`water-plan.ts:420-488`, `records.ts:167`); the per-field `burstUntilDay` is not projected to the desk, and the repair window is only a tool result (`registry/infrastructure.ts:600-646`), so irrigation can be blocked with no banner and no deadline readout.
- No setback map, no breach warning in the dialog, and no explanation of the 0.7 efficacy factor (`water-rights.ts:1456-1492`).
- Renew silently ignores a changed acres value (`registry/water.ts:361-367`, `water-rights.ts:325-333`), and the desk note "remaining ML resets" overstates: `usedMl` carries into the new right.
- The generic receipt for an irrigation order is a queue ticket, not the settled pass: the tool creates a work order (`field-work.ts:470-488`) and settlement lands later in `water.irrigationEvents` (`water-rights.ts:1938-1956`, `observe-alerts.ts:3738-3770`).
- `test_well` is not offered from any well card; it can only surface in the 14-slot quick-action strip (`water-desk.tsx:561-570`) because its description mentions a pump (`registry/water.ts:518-590`). The previous report's "250¢" was wrong: the fee is 25,000¢ (`registry/water.ts:39`).
- (new) No irrigation tutorial objective exists: `tutorial.ts` uses "water" only as an animal verb (`tutorial.ts:80`, `:115`).

## Proposed UX

- **Well card** at the top of the Water desk, one compact row per well: `💧 WELL-2 · serves Field 2 · 150 LPM · 92% reliable · 12¢/kWh · condition 96% · Running`, with a daily bar (deliverable mm used / available today) and an annual bar (used / 25 ML). Both bars carry numbers and units; this row is the only always-visible layer.
- **Well detail sheet** (one layer down): header facts, the drought line ("Dry spell: delivering about 82% of normal today"), today's deliverable mm per field, the energy today (passes, kWh, ¢) and the last settled pass. Verbs: `Irrigate`, `Test well`, `Winterise`, `Repair burst`, `Setbacks`.
- **Right dossier** replaces the flat rights row when expanded: `WELL-2 · Field 2 · well · 28 ac · 25 ML/yr · 12.4 ML left · expires year 4 (in 1,096 days)`, a `Renew` sheet with years, price per year and the new expiry, and a note that acres follow the field and prior use carries.
- **Irrigation dialog**: keep Field → Amount → Review, but bound the slider by the field's deliverable mm (derived from `waterService.flowPerHour` and acres, or a new published field), draw the stage-suggested marker on the track, and default to it. Source cards show `Well · 12¢/kWh · 92%` and `River · 11¢/kWh · 75%`, and a disabled card keeps its name and states the reason on its face.
- **Deal line on Review**: `12 mm · {litres} L · {kWh} kWh · {¢} · well limit {ML} left after`, with every derived figure keeping the `est.` chip `PreviewPanel` already supports (`game-flows.tsx:20-30`, `:39-53`).
- **Receipt**: after the order settles, show mm, litres, kWh, cents, limit after and any clamp ("requested 14 mm, delivered 8 mm - well capacity") from the engine's `IRRIGATION_CAPACITY_CLAMPED` notice (`water-rights.ts:1818-1836`), with `Irrigate again` and `Done`.
- **Winterisation strip**: `Day 280 · 34 days left` turning amber at 14, orange at 7 and red at 2; one row per field with `not started` / `done` and the 6,000¢ cost (`water-rights.ts:1038`); one `Winterise all` button with the total cost before the press.
- **Burst banner**: name the field, `irrigation blocked`, the repair bill and `17 days left`; keep it until repaired; if the window has closed, say the line is out until spring with `Irrigate elsewhere`.
- **Setback strip** in the dialog: `Well 45 m · House 25 m · Water 60 m`, with a warning row when the requested mm crosses a threshold, explaining the 0.7 efficiency factor in words rather than only applying it.
- Primary flow: field card or desk → Well card → `Irrigate` → amount (bounded, marker) → source card → Review with the deal line → confirm → receipt with settled numbers and the updated limit.

## Data and server needs

- Publish per field `deliverableMmToday`, `pumpedTodayMm` and `bindingLimit`: `wellCapacityMm` and `pumpedTodayLitres` already exist (`water-rights.ts:366-384`, `:824-848`) and `get_water_status` already exposes `wellCapacityMmAtAcres` / `pumpedTodayMm` (`registry/water.ts:236-301`), but the field observation does not forward them.
- Fix the capacity card's basis: use the field's `droughtAdjustedWellCapacityLpm` / `droughtSeverity` (`water-rights.ts:2203-2234`) instead of summing the farm-wide design value (`observe-alerts.ts:3722-3725`).
- Carry `energyKwhPerMl`, `pumpEfficiency` and `energyCostCentsPerKwh` on the source option so the wizard's kWh estimate matches the settled bill (`water-rights.ts:873-889`); `get_water_status` already computes `settledCostCentsPerMl` (`registry/water.ts:181-187`).
- Add `burstUntilDay`, `repairWindowDaysLeft`, `winterisationDueInDays` and `winterisationCostCents` per field to the infrastructure desk projection (`observe-views.ts:2933-2954`, `water-rights.ts:1038-1044`).
- Publish setback distances on the field observation; the values exist on field state (`water-rights.ts:1456-1518`) but reach no desk.
- Map the `WELL-<field>` id in `fieldOfRight` or the dossier so the well right is nameable (`water-desk.tsx:285-289`).

## Accessibility

- Keyboard path: Office → Water desk → Guided irrigation → field list → slider → source → Review → `Open irrigation form` → the generic dialog, which traps focus (`action-dialog.tsx:166`) and guards Escape with a discard prompt (`:262-271`).
- The depth range has a visible label bound by `htmlFor` (`irrigation-pass-wizard.tsx:608-620`) and the number input an accessible name with the unit (`:626`); neither carries `aria-valuetext` with mm and the remaining limit.
- Gauges are `<progress>` with `aria-label` and `aria-valuetext` (`game-ui.tsx:190-198`), but the capacity and right bars have no data-table alternative.
- Drought, burst and winterisation states are textual badges, not colour alone (`water-desk.tsx:724-729`, `:1163-1167`, `:1254-1259`).
- Numbers are tabular (`water-desk.tsx:205`, `:937-941`, `:1468`); units are present on the source facts and the capacity line (`:338-348`, `:674-678`).
- Many action buttons use `size="sm"`, which is 28 px (`button.tsx:25`), below the prompt's 44 px target - including the wizard's source buttons (`irrigation-pass-wizard.tsx:704-721`) and its confirm (`:547`).
- Reduced motion is globally respected (`global.css:216-231`) and the juice policy caps levels by mode (`juice.ts:11-16`).
- At 360 px the card grids stack (`lg:grid-cols-2` at `water-desk.tsx:626`, `:753`, `:1098`, `:1643`, `:2125`), but the wide tables sit in `overflow-auto` (`:762`, `:840`, `:1006`, `:1443`, `:1652`, `:1776`) and scroll horizontally instead of reflowing. No axe run was made in this audit (static reading only).

## Player mental model and learnability

- **Prerequisites:** a field needs water, and a water right is what lets it irrigate.
- **Likely misconception:** the well is unlimited and drought-proof. The capacity card must show today's *deliverable* mm beside the annual bar, not a design-flow gauge.
- **First success:** irrigate the starter field and see mm, litres, kWh and cents settle into the receipt and the field's water bar.
- **Teaching order:** irrigate with the starter right → read the two caps → meet the drought cut → compare with the river → winterise → repair a burst.
- **Safe practice:** the starter pass uses a fixed low amount on the starter field, and Review is a dry run so nothing commits before confirm (`action-dialog.tsx:424-428`).

## Usability risks

- **Running past the annual limit** - prevention: the per-right annual bar plus a "nearly used" warning; recovery: switch source or wait for the yearly reset (`water-rights.ts:195-213`).
- **Requesting more mm than the well can deliver today** - prevention: the bounded slider and the deliverable mm line; recovery: an `Apply N mm instead` button that sets the slider from the engine's capacity (`water-rights.ts:824-848`).
- **Misreading which field a right serves** - prevention: the dossier says `serves Field 2` and shows acres, expiry and remaining ML together; recovery: renew or re-target from the dossier.
- **Trusting the energy estimate as the bill** - prevention: label it `est.`, show the pump-efficiency line; recovery: the receipt repeats the settled kWh and cents (`water-rights.ts:1911-1947`).
- **A missing capacity reading drawn as zero** - prevention: `Delivery not measured` instead of an empty bar when the value is absent; today the gauge is simply omitted (`water-desk.tsx:660`, `:699-703`).
- **A burst that blocks a pass with no banner** - prevention: drive the banner from `waterService.nextRejectionCode` and the repair deadline, not record text; recovery: repair from the banner or the service row (`observe-alerts.ts:3821-3848`).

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
- Are setbacks clearer as a hard block or as the explained 0.7 efficiency factor?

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
- Daily well capacity, stage weights and the drought cut are engine math (`water-rights.ts:366-384`, `:911-980`); the UI only displays them.
- Burst occurrence, the repair window and setback distances are engine rules (`water-rights.ts:1030-1204`, `:1456-1492`).
- Yield response to water stress is engine calibration; the UI shows direction and a range, not the formula.
