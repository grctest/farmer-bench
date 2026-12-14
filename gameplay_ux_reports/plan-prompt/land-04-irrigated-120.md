# Irrigated 120 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-04-irrigated-120.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the water desk already has water-right and renewal tables, a pivot panel, a frost/winterisation card and a guided irrigation-pass wizard with a water-right check and an estimated volume, energy and cost, but there is no irrigated parcel card, no water-right status with a next step, no stage schedule strip, no freeze countdown with an overdue state and no burst-pipe repair event.

## What the prompt asks for

- Present the premium irrigated parcel: A+ soil, pivot feature, high price and high rent.
- Make water the central resource: water rights secured, irrigation scheduled by stage, pivot maintained.
- Show the seasonal deadline: winterisation before the freeze, with a visible countdown.
- Let a burst pipe be a costly, repairable event, not a silent loss.
- Keep the economics honest: the premium price is paid for a reason, and the reason must be visible.
- Guided Farm: an irrigated parcel card with `A+ soil` and `Pivot` chips, an `Irrigation` card, a `Winterize pivot` alert with a countdown, a burst-pipe Inbox event and a water-right status card.
- Manual: `More tools` -> `Water` -> `Irrigate` / `Winterize` / `Inspect pivot`, a water-right form and field drawer tabs.
- AI cockpit: an irrigation view with stage weights, pivot runtime, water use and the model's scheduling decisions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Irrigated parcel card with A+ soil, pivot, price, rent, tenure | no | no | no | Catalog has `irrigated_120`, `A+`, `irrigation_pivot`, $6,800/ac (`catalog/data/parcels.json:40-49`); the parcel projection drops soil class and features (`land-plan.ts:139-164`) |
| Water-right card with status and next step | partial | partial | no | Rights list shows remaining ML, acres, expiry, limit and used (`water-desk.tsx:694-732`); renewals show days left and fee (`733-825`); no `Active` / `Pending` / `Needs renewal` badge or next-step action |
| Irrigation card with stage, depth, moisture, runtime, water used | partial | partial | no | `IrrigationPassWizard` shows the stage window, a depth input, source, and estimated volume/energy/cost (`irrigation-pass-wizard.tsx:121-320`, opened at `water-desk.tsx:458`); no pivot runtime or season water-used line there |
| Stage schedule strip with `Today` | no | no | no | `stageWindow` reads the field's advice (`water-plan.ts:293-340`); no strip renders it |
| Pivot panel with condition, service, pressure, coverage, winterise | partial | partial | no | Uniformity gauge and machine LPM/status (`water-desk.tsx:831-888`); no condition, last service, pressure or coverage map |
| Freeze countdown with a red overdue state | partial | partial | no | `Winterise by day X`, tonight and forecast temperatures, due count (`water-desk.tsx:892-915`); no first-freeze date, no overdue state |
| Burst pipe as an actionable repair | partial | partial | no | Burst repair estimate (`water-desk.tsx:947-951`) and repair window (`997-1008`); no Inbox event card with acres, repair action and stress warning |
| History and zones | partial | partial | no | Crop history (`crop-desk.tsx:987-1041`); zone factors table (`water-desk.tsx:1014-1084`) |
| Auction row with A+ multiplier in words | no | no | no | Auction table has no soil class or multiplier (`land-desk.tsx:563-624`) |
| Purchase and sale quotes with the premium explained | no | partial | no | `buy_land` not curated (`action-catalog.ts:829-841`); sale is the generic dry-run (`action-dialog.tsx:241-330`) |
| AI irrigation view with stage weights and runtime | no | no | no | The AI screen is a raw log plus a decision timeline (`AIScreen.tsx:806-820, 971-973`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The premium is unexplained: `A+` soil and the pivot are catalog features (`parcels.json:40-49`), but `ParcelRow` drops both (`land-plan.ts:8-15`), so the player sees a price with no reason.
- A water right is a row of numbers, not a status: remaining ML, acres and expiry appear (`water-desk.tsx:702-731`), and renewals show days left (`739-818`), but there is no status word, no coverage statement and no `Renew` / `Secure` next step.
- The right is enforced quietly: the irrigation wizard marks the right `ok · N ML left` or `unknown` (`irrigation-pass-wizard.tsx:186-190, 286-300`), which is honest but only visible inside the wizard.
- No stage schedule: the stage window is read from the field (`water-plan.ts:293-340`) and shown in the wizard, then lost; there is no strip of stages with suggested depths and a `Today` marker.
- The irrigation card is thin: no pivot runtime, no water used this season on the wizard, no days since the last pass even though the budget record has `lastIrrigationDay` (`irrigation-pass-wizard.tsx:139-145`).
- The pivot panel is a uniformity gauge and a machine status (`water-desk.tsx:831-888`); condition, last service and pressure are not shown, and the coverage is not mapped or tabulated.
- The freeze deadline is not a countdown: `Winterise by day X` and tonight's temperature appear (`water-desk.tsx:903-907`), but there is no `First freeze expected Day 290` line and no overdue state after the deadline.
- A burst is a number, not an event: `Burst repair estimate $X` (`water-desk.tsx:947-951`) and the repair window (`997-1008`) exist, but no Inbox card names the affected acres, offers `Repair` and warns about stress if ignored.
- No zone map, only the zone factors table (`water-desk.tsx:1014-1084`).
- No purchase/sale quote and no A+ rent multiplier in words (`land-desk.tsx:563-624`; `action-catalog.ts:829-841`).
- The 7-day weather outlook, including wind and rain, is only in Manual (`weather-card.tsx:71-140`), while Guided Farm shows today (`farm-summary.tsx:83-87`).
- The AI cockpit has no irrigation-specific view; the model's stage and depth decisions are raw log lines (`AIScreen.tsx:806-820`).

## Proposed UX

- **Irrigated parcel card**: `Irrigated 120 · 120 ac · A+ soil (premium) · Irrigation pivot · $6,800/ac · Leased`, with a `Why premium` expander that names the soil, the pivot and the water.
- **Water-right card**: `Right WR-14 · Active · covers 120 ac · 240 ML left of 400 ML · renews year 4` with a status badge in words and a `Renew water right` button when it is pending or expiring.
- **Irrigation card** in the field drawer: `Corn · tasseling · suggested 30 mm · 6 days since last pass · soil moisture 42% · pivot runtime 14 h · water used 88 ML this season`.
- **Stage schedule strip**: growth stages as segments with the suggested depth under each and a `Today` marker, so the player sees why the depth changed (`water-plan.ts:293-340`).
- **Pivot panel**: condition bar, last service, pressure, a coverage table (`Zone | Acres | Depth mm`) with a map equivalent, and `Winterize` before the freeze.
- **Freeze countdown**: `First freeze expected Day 290 - winterise by Day 280` with a red state and `Emergency winterise $X` after the deadline, never colour alone.
- **Burst-pipe Inbox card**: `Pivot pipe burst on 20 ac - repair $8,400` with `Repair` and `Ignoring it risks water stress on these acres`.
- **Purchase and sale quotes**: price, closing costs, down payment, mortgage, plus `A+ soil and pivot are why this costs more`; on sale the lien, net cash and capital gain.
- **Auction row**: `Irrigated 120 · 120 ac · A+ soil · reserve $6,800/ac · A+ rent multiplier high · closes Day 64 · Bid`.
- **Primary flow**: inspect the parcel and water right -> lease or buy -> schedule a stage pass with a depth preview -> watch moisture and stress -> inspect the pivot -> winterise before the countdown ends -> repair a burst -> harvest and compare with dry land.
- **AI cockpit**: an irrigation ledger (`Day | Field | Stage | Depth | ML used | Decision | Reason`) with tool-call ids, no drama.

## Data and server needs

- Project parcel `soil_class`, `features`, price and rent (`catalog/data/parcels.json:40-49`) into the land desk; `ParcelRow` currently drops them (`land-plan.ts:8-15`).
- Expose water-right status, coverage acres, remaining ML and the next step (renew, secure, none) from the water-right engine (`water-rights.ts`), not only the renewal numbers the desk parses from records (`water-desk.tsx:189-233`).
- Provide the per-stage suggested depth and weight from the engine's irrigation-window advice (`water-plan.ts:318-340`) so the strip is data-driven.
- Project pivot runtime, water used this season, pressure, last service and coverage by zone; the pivot machine and irrigation records already carry some of it (`water-desk.tsx:868-884`; `irrigation-pass-wizard.tsx:139-180`).
- Project the first-freeze date and its forecast uncertainty from the weather system (`WeatherView.days`, `protocol.ts:1152-1166`), and render the same outlook in Guided Farm.
- Turn the burst notice into a structured event with field, affected acres, repair cost and enabling tool (`water-desk.tsx:947-1008`).
- Add the A+ rent multiplier and the premium explanation to the auction row and the purchase quote.
- Carry the stage, depth and ML used into the AI decision rows (`decision-trace.ts`).

## Accessibility

- Water use shows litres, mm or acre-feet per the setting, always with the unit; stage and moisture states carry words as well as colour.
- The freeze countdown is text plus a date, not only a red bar.
- The coverage map has a table equivalent with acres and depth.
- The stage strip is a keyboard-navigable list of labelled buttons with the `Today` marker in text.
- Reduced motion keeps the pivot map static and reveals values instantly.
- The water-right status is a word (`Active`, `Pending`, `Needs renewal`), never just a green dot.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that irrigation equipment exists.
- **Likely misconception:** the pivot makes water unlimited. The water-right card must show the right's status before irrigation, and the irrigation card must show water used against the stage need.
- **First success:** secure the water right, irrigate one stage at the suggested depth, and see the stress indicator fall.
- **Teaching order:** read the water right -> irrigate by stage -> inspect the pivot -> winterise before the freeze -> repair a burst pipe.
- **Safe practice:** the irrigation card previews water use, rain forecast and wind before the pivot runs (`irrigation-pass-wizard.tsx:264-340`).

## Usability risks

- **Irrigating with a pending right** - prevention: the right's status gates the action and explains the next step; recovery: the card offers `Secure` or `Renew`.
- **Missing the winterisation deadline** - prevention: the freeze countdown is text plus a date with a red state after the deadline; recovery: `Emergency winterise` at a cost and burst repair stay available.
- **Trusting the pivot condition bar as enough** - prevention: pressure and last service sit beside condition; recovery: a burst alert names the acres and repair cost with a stress warning.
- **Trust risk: water use is an estimate** - prevention: the wizard labels volume, energy and cost as estimates and states that the engine settles the pass (`irrigation-pass-wizard.tsx:282-340`); recovery: the journal posts the settled water use (`water-desk.tsx:235-268`).

## Emotional experience and pacing

- **Before:** awe at A+ ground under a pivot.
- **During:** control - stage, depth, weather, pressure.
- **After:** the satisfaction of a drought-proofed field, or the scramble of a freeze.
- **Peak and ending:** the freeze countdown before winterisation is the peak; the harvest comparison with dry land is the ending. Remove the feeling of a silent pipe failure.

## Juice and feedback moments

- **Irrigation runs** (level 2): soil moisture rises and the stress indicator falls with the water-used line; reduced motion: instant values; sound: none.
- **Winterisation confirmed** (level 2): the pivot panel shows protected and the countdown clears; reduced motion: same; sound: none.
- **Burst pipe** (level 2): the damage overlay shows the affected acres with a repair action; reduced motion: static overlay; sound: optional alert with a visual equivalent.

## Open questions

- Should the water right ever be denied, or always obtainable at a price?
- How does a student learn the stage-specific depths without feeling quizzed?
- Is the freeze date fixed, forecast, or both, and how much uncertainty should the player see?
- Does the stage strip belong on the irrigation card or in the wizard only?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why A+ irrigated ground costs more than dry-land parcels.
- [ ] The water right, its status and the next step are visible before irrigation.
- [ ] Irrigation choices are tied to growth stage, moisture and weather, with water use shown.
- [ ] The winterisation deadline is visible and missing it has a real consequence.
- [ ] A burst pipe is an actionable repair, not a silent loss.
- [ ] Purchase, sale and water costs settle exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The parcel catalog values, water-right rules, irrigation physics, soil moisture, stage weights, pivot failure and frost dates are engine-owned (`water-rights.ts`; `water-plan.ts`; `calibrated-weather.ts`).
- Whether a pivot controller exists as an automation asset is a separate automation feature (`automation-plan.ts`).
- A+ rent multipliers, auction bids and NAV are engine scoring (`lease-engine.ts`).
- The setback and water permit rules around the pivot are engine and community rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The premium is unexplained: `A+` soil and the pivot are catalog features (`parcels.json:40-49`), but `ParcelRow` drops both (`land-plan.ts:8-15`), so the player sees a price with no reason. - still open
  - A water right is a row of numbers, not a status: remaining ML, acres and expiry appear (`water-desk.tsx:702-731`), and renewals show days left (`739-818`), but there is no status word, no coverage statement and no `Renew` / `Secure` next step. - still open
  - The right is enforced quietly: the irrigation wizard marks the right `ok · N ML left` or `unknown` (`irrigation-pass-wizard.tsx:186-190, 286-300`), which is honest but only visible inside the wizard. - still open
  - No stage schedule: the stage window is read from the field (`water-plan.ts:293-340`) and shown in the wizard, then lost; there is no strip of stages with suggested depths and a `Today` marker. - still open
  - The irrigation card is thin: no pivot runtime, no water used this season on the wizard, no days since the last pass even though the budget record has `lastIrrigationDay` (`irrigation-pass-wizard.tsx:139-145`). - still open
  - The pivot panel is a uniformity gauge and a machine status (`water-desk.tsx:831-888`); condition, last service and pressure are not shown, and the coverage is not mapped or tabulated. - still open
  - The freeze deadline is not a countdown: `Winterise by day X` and tonight's temperature appear (`water-desk.tsx:903-907`), but there is no `First freeze expected Day 290` line and no overdue state after the deadline. - still open
  - A burst is a number, not an event: `Burst repair estimate $X` (`water-desk.tsx:947-951`) and the repair window (`997-1008`) exist, but no Inbox card names the affected acres, offers `Repair` and warns about stress if ignored. - still open
  - No zone map, only the zone factors table (`water-desk.tsx:1014-1084`). - still open
  - No purchase/sale quote and no A+ rent multiplier in words (`land-desk.tsx:563-624`; `action-catalog.ts:829-841`). - still open
  - The 7-day weather outlook, including wind and rain, is only in Manual (`weather-card.tsx:71-140`), while Guided Farm shows today (`farm-summary.tsx:83-87`). - still open
  - The AI cockpit has no irrigation-specific view; the model's stage and depth decisions are raw log lines (`AIScreen.tsx:806-820`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
