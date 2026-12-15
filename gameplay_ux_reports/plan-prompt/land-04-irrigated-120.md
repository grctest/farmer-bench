# Irrigated 120 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-04-irrigated-120.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Water desk already carries water rights with status and renewal, an irrigation pass wizard that previews depth, acres, estimated litres/energy/cost, engine gates, curtailment, drought and a settled receipt, plus pivot uniformity and a frost-watch card with the day-280 winterisation deadline and a burst estimate; but the parcel's A+ identity and pivot feature are not on the map, `winterise_irrigation` is not a player action, there is no stage strip with recommended depths, and the water-right status does not gate the `Irrigate` verb as a card.

## What the prompt asks for

- Present the premium irrigated parcel: A+ soil, pivot feature, high price and rent.
- Make water the central resource: water rights secured, irrigation scheduled by stage, pivot maintained.
- Show the seasonal deadline: winterisation before the freeze, with a visible countdown.
- Let a burst pipe be a costly, repairable event, not a silent loss.
- Keep the economics honest: the premium price paid for a reason the player can see.
- Guided Farm: irrigated parcel card with `A+ soil` and `Pivot` chips, an `Irrigation` card in the field drawer, a `Winterize pivot` alert with a countdown, a burst-pipe Inbox event, a water-right status card.
- Manual: `Water` -> `Irrigate` / `Winterize` / `Inspect pivot`, a water-right form, field drawer tabs.
- AI cockpit: an irrigation view with stage weights, pivot runtime, water use and the model's scheduling decisions.
- Core loop: inspect the right -> secure the parcel and right -> schedule by stage -> watch weather and failures -> winterise, repair, harvest and compare with dry land.
- Controls: bounded depth in `mm` defaulted to the stage recommendation with a slider and numeric twin; stage picker from the engine's stages with recommended depth beside each; winterise and repair confirms that state cost and protection before posting; the water right chosen by parcel, not id.
- Feedback: before buying why the ground is premium; before irrigating expected water use, stage need, rain forecast and wind; after irrigating moisture rises and stress falls with a journal line; burst pipe with acres and cost.
- Failure: no active right, damaged pivot, missed winterisation with an emergency option, unplanted field - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Irrigated parcel card with `A+ soil` and `Pivot` chips | partial | partial | no | Land desk parcel table shows soil class, tenure and rent (`land-desk.tsx:368-450`, `land-plan.ts:142-168`); the map shows fields only (`farm-board.tsx:481-523`); no A+ or pivot chip |
| Water-right card with status and next step | partial | partial | no | Water rights lines from records (`water-desk.tsx:225-282`, `:427`), status badge copy (`:142`), renewals (`:428`, `water-plan.ts:546-620`), expiry notice (`water-plan.ts:630-644`); the `buy_water_right` prefill exists only if the session exposes the action (`water-desk.tsx:429-459`) |
| Right status gates irrigation | partial | partial | no | The wizard shows the engine gate and curtailment in the preview (`irrigation-pass-wizard.tsx:128-134`, `:369-383`) and refuses when blocked (`:479-489`); the catalog `Irrigate` verb opens a generic form with no right card |
| Irrigation card: stage, depth, moisture, runtime, water used | partial | partial | no | Stage window and water budget strip (`irrigation-pass-wizard.tsx:126-127`, `:297-319`), irrigation planner (`water-plan.ts:1102-1185`), estimate (`:295-330`); no recommended depth per stage and no days-since-last on the card |
| Stage schedule strip with `Today` | no | no | no | `stageWindow` returns the current stage only (`water-plan.ts:342-402`) |
| Pivot panel: condition, pressure, last service, uniformity | partial | partial | no | Pivot uniformity with a clog hint (`water-desk.tsx:511-522`, `:1100-1160`, `:1621-1630`); pressure and last service only exist if a record reports them |
| Freeze countdown with the deadline | yes | partial | no | Frost watch card with tonight/forecast temperatures, `Winterise by day {deadlineDay}` and systems not winterised (`water-desk.tsx:1157-1206`); the deadline is the engine constant 280 (`water-rights.ts:951`, projected `observe-views.ts:2955`) |
| Winterize action | no | no | no | No `winterise` entry in the action catalog (`action-catalog.ts`, no match); the card can count down with nothing to press |
| Burst pipe alert and repair | partial | partial | no | Burst warning in the Water desk (`water-desk.tsx:606-611`), repair estimate on the frost card (`:1200-1205`), repair action only if the session exposes a burst/repair action (`water-desk.tsx:530-533`) |
| Coverage map with table equivalent | no | no | no | Pivot uniformity is a number; no coverage grid or table |
| Purchase and sale quotes for the premium parcel | partial | partial | no | Auction table with opening bid and reserve (`land-desk.tsx:573-632`); no quote card |
| AI irrigation view | no | no | partial | `irrigate_` maps to water (`decision-trace.ts:68`) but the trace shows tool names and codes only |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The premium identity is invisible where the player stands: no A+ chip, no pivot feature, no water-right status on a parcel card or the map (`land-desk.tsx:368-450`, `farm-board.tsx:481-523`).
- The water-right status lives on one card while the `Irrigate` verb is a separate generic form (`action-catalog.ts:250-254`); the gate is only explained after the wizard opens (`irrigation-pass-wizard.tsx:369-383`).
- `winterise_irrigation` is a hidden registry tool: the deadline counts down on the frost card with no player verb to act on it (`water-desk.tsx:1157-1206`).
- The freeze countdown does not distinguish the fixed engine deadline (day 280) from the forecast minimum temperature, so the date can read as certainty.
- No stage strip with recommended depth per stage; the depth field is not defaulted from the stage recommendation in the form.
- Days since last irrigation and water used against the right's allowance are split between the budget strip and the settled receipt, not stated together.
- Pivot pressure, condition and last service are only shown when a record happens to carry them, with no dedicated pivot panel.
- No coverage map or table equivalent for the pivot's wet and dry arcs.
- No purchase or sale quote for the parcel, so the premium price and capital gain are never itemized.

## Proposed UX

- **Irrigated parcel card:** `Irrigated quarter · 120 ac`, chips `A+ · excellent`, `Pivot`, water-right status badge (`Active`, `Pending`, `Needs renewal`), market value, rent or mortgage, tenure.
- **Water-right card (field drawer):** the right id by parcel name, status in words, the fields it covers, the next step, and `Secure` / `Renew` verbs prefilling the real tool; a pending right shows `Irrigate unavailable until the right is active` with the link.
- **Irrigation card:** stage name, `Recommended depth 25 mm`, `Days since last pass 6`, soil moisture, pivot runtime, `Water used 38 of 120 ML this season` with the allowance beside it.
- **Stage strip:** each growth stage with its suggested depth and a `Today` marker; the strip is a labelled list, not a clipped bar.
- **Pivot panel:** condition, pressure, last service, uniformity with a clog hint, and `Winterize` with `Due day 280 · 18 days left` and the cost.
- **Freeze countdown:** `First freeze expected day 290 (forecast) - winterise by day 280 (deadline)`, with a red state after the deadline and an `Emergency winterise` at a higher cost.
- **Irrigation confirm:** depth bounded, defaulted to the stage recommendation, with rain forecast and wind window; water use, energy and cost shown as estimates; stress before -> after labelled `est.`; the settled receipt repeats the actuals.
- **Burst pipe:** `Pivot pipe burst on 20 ac - repair $1,450` in the Inbox with `Repair`, and a stress warning if ignored.
- **Coverage table:** wet/dry arcs with acres and depth, reachable without the map.
- **Primary flow:** read the right -> irrigate one stage -> inspect the pivot -> winterise before the freeze -> repair if burst -> compare harvest with dry land.

## Data and server needs

- A parcel view that carries soil class as a word, the pivot feature, tenure, rent and the water-right status together, instead of leaving it in generic records.
- Expose `winterise_irrigation` as a catalog action with cost and protected state on the preview.
- Carry the stage weights and recommended depth per stage into the irrigation preview (`water-plan.ts:342-402` gives the current stage; the per-stage depths need the engine table).
- Publish days since last irrigation and water used against the right's allowance from the water budget already on the field (`irrigation-pass-wizard.tsx:126`, `:297-319`).
- Project pivot pressure, condition and last service as typed fields, or state their absence with a reason.
- Distinguish the fixed deadline day from the forecast freeze date on the frost card (`water-rights.ts:951`, `water-desk.tsx:1157-1206`).
- Carry the burst repair cost and the affected acres into an Inbox event with an enabling action.
- A coverage grid per pivot field, with a table projection beside it.
- Purchase and sale quotes on the land view (`settlement-preview.ts:66-97` has the labels).

## Accessibility

- Water use shows `ML`, `mm` or `acre-ft` per the setting, always with the unit; money shows cents.
- Stage and moisture states carry words as well as colour; the water-right status is a word plus a chip.
- The freeze countdown is text plus a date, labelled `deadline` or `forecast`, never only a red bar.
- The coverage map has a table equivalent with acres and depth, reachable without the map.
- The stage strip scrolls as a labelled list at 360 px, not a clipped bar; the depth slider has a 44 px thumb and a numeric twin.
- Reduced motion keeps the pivot map static and makes value changes instant with the same numbers.
- Focus returns to the irrigation card after the receipt, and Escape closes the form with a discard guard.

## Player mental model and learnability

- **Prerequisites:** the student knows crops need water and that irrigation equipment exists.
- **Likely misconception:** the pivot makes water unlimited. The water-right card must show the right's status before irrigation, and the irrigation card must show water used against the stage need and the allowance.
- **First success:** secure the water right, irrigate one stage at the suggested depth, and see the stress indicator fall.
- **Teaching order:** read the water right -> irrigate by stage -> inspect the pivot -> winterise before the freeze -> repair a burst pipe.
- **Safe practice:** the irrigation card previews water use, rain forecast and wind before the pivot runs, and a refused pass changes nothing.

## Usability risks

- **Irrigating with a pending right** - prevention: the right's status gates the card and `Irrigate` is disabled with `Secure the water right first` and a link; recovery: the card offers to secure or renew it.
- **Missing the winterisation deadline** - prevention: the countdown is text plus a date with a red state after day 280; recovery: an emergency winterise at a cost and burst repair stay available.
- **Trusting the pivot condition bar as enough** - prevention: pressure and last service sit beside condition; recovery: a burst alert names the acres and the repair cost with a stress warning if ignored.
- **Trust risk: the freeze countdown mistaken for certainty** - prevention: the date is labelled fixed (`deadline`) or `forecast (expected)` with the uncertainty stated; recovery: emergency winterisation is offered at a cost after the deadline.
- **Water used read against nothing** - prevention: water used is shown against the right's allowance and the stage need, with the unit; recovery: the season line reconciles the total.
- **A repair confirm that hides its cost** - prevention: the burst alert shows acres and cost before `Repair`; recovery: a refused repair keeps the alert and links to the crew or cash reason.

## Emotional experience and pacing

- **Before:** awe at A+ ground under a pivot.
- **During:** control - stage, depth, weather, pressure.
- **After:** the satisfaction of a drought-proofed field, or the scramble of a freeze.
- **Peak and ending:** the freeze countdown before winterisation is the peak; the harvest comparison with dry land is the ending.
- **Feeling to remove:** the helplessness of watching a countdown with no verb.

## Juice and feedback moments

- **Irrigation runs** (level 2): soil moisture rises and the stress indicator falls with the water-used line; reduced motion: instant values; sound: none.
- **Winterisation confirmed** (level 2): the pivot panel shows protected and the countdown clears; reduced motion: same; sound: none.
- **Burst pipe** (level 2): the damage overlay shows the affected acres with a repair action; reduced motion: static overlay; sound: optional alert with a visual equivalent.

## Open questions

- Should the water right ever be denied, or always obtainable at a price?
- How does a student learn stage-specific depths without feeling quizzed?
- Is the freeze date fixed, forecast, or both, and how much uncertainty should the player see?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why A+ irrigated ground costs more than dry-land parcels.
- [ ] The water right, its status and the next step are visible before irrigation.
- [ ] Irrigation choices are tied to growth stage, moisture and weather, with water use shown.
- [ ] The winterisation deadline is visible, has a player verb, and missing it has a real consequence.
- [ ] A burst pipe is an actionable repair, not a silent loss.
- [ ] Purchase, sale and water costs settle exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] The irrigation and parcel dialogs share one shell, and no water-right id, stage code or tool name appears on a player surface.
- [ ] Depth is bounded, unit-labelled and defaulted to the stage recommendation, and water used is shown against the right's allowance.
- [ ] An irrigation run ends in a receipt with water used and stress before -> after; the freeze date is labelled fixed or forecast.
- [ ] At 360 px there is no horizontal overflow with the stage strip as a list, and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The parcel catalog values, water-right rules, irrigation physics, soil moisture, stage weights, pivot failure and frost dates are engine-owned (`water-rights.ts`, `water-plan.ts` reads only).
- Whether a pivot controller exists as an automation asset is a separate automation feature.
- A+ rent multipliers, auction bids and NAV are engine scoring.
- The setback and water permit rules around the pivot are engine and community rules.
