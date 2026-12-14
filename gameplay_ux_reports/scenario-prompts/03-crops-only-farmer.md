# Strictly crops-only farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/03-crops-only-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk already carries field conditions, rotation verdicts, stand and pass planners, harvest attribution and a labelled sale estimate, but the season wizard is a two-step field picker, the harvest panel has no shrink or drying cost, the bin strip has no passport, and the recap has no per-field or per-enterprise P&L.

## What the prompt asks for

- Plan the year: fields and crops with rotation, planting window and expected margin visible before committing.
- Order and stage inputs: seed, fertilizer, lime and crop protection with delivery dates, cash impact and storage space.
- Work the ground: prep a seedbed, plant within the window, and see the field change after every pass.
- Tend the crop: scout, treat, fertilize and irrigate from what the field reports, not a checklist.
- Bring it in: harvest with moisture, loss and storage risk visible, then dry or store safely.
- Turn grain into money: haul, read a full sale ticket, sell spot or contract with the seasonal picture in view.
- Learn the shape of a year: a recap showing what each decision cost and earned.
- A field card with crop/stage, GDD, soil water and temperature, stress chips, rotation history, pass planner and the next enabling action.
- A season wizard with one step per decision, each with a hint and a reversible back.
- A harvest panel, a bin strip with lot passports, a sale ticket with a source per line, and a recap with best/worst decisions.
- Keyboard path, non-colour chips, units, chart alternatives, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plan the year with rotation, window and margin | partial | partial | no | `crop-desk.tsx:915-968` rotation and calendar; rotation verdict with penalty factor `crop-desk.tsx:1039-1067` from `desks.crop.fieldHistory`; no expected margin anywhere |
| Order and stage inputs with cash and storage impact | partial | partial | partial | `crop-desk.tsx:262-567` seed lots, nutrient gauges, amendments, pH, label checks; `order-input` action `action-catalog.ts`; storage and shop are separate desks with no combined staging preview |
| Prep and plant within the window | partial | yes | partial | `plant`/`till` actions (`action-catalog.ts:44-64`); `crop-season-wizard.tsx` previews soil temperature and trafficability via `season-plan.ts:47-95`; no planting-window position |
| Tend from field reports | yes | yes | partial | Stress chips `crop-plan.ts:71-174`; agronomy hints `field-desk.tsx:160-229`; pest triage wizard; scout/spray/fertilize/irrigate actions |
| Harvest with moisture, loss and storage risk | partial | partial | partial | `crop-plan.ts:292-351` harvest readiness; attribution `crop-desk.tsx:569-733`; bin risk `crop-plan.ts:400-425`; moisture is a sentence, not shrink or drying cost |
| Haul and read a full sale ticket | partial | partial | partial | `grain-sale-wizard.tsx:13-173` with a `SettlementTicket`; `sale-estimate.ts:5-44` is explicitly a frontend estimate with five rows; settlement desk exists for delivered loads |
| Season recap by decision | partial | partial | no | `season-recap.ts:234-293` counts journal decisions and top failure codes; `season-recap.ts:139-163` separates settled money from estimated assets; no per-field or per-enterprise net |
| Field card with GDD, soil water/temp, chips, rotation, planner, next action | partial | partial | no | `crop-desk.tsx:970-1074` field conditions; `field-stand-card.tsx`; `field-pass-planner.tsx`; next step only inside the season wizard (`season-plan.ts:97-105`) |
| Season wizard, one step per decision | partial | partial | no | `crop-season-wizard.tsx:25` starts a two-step wizard; steps are Field and Operation (`:49-57`); no crop/variety, seedbed, window or insurance deadline step |
| Harvest panel with shrink and drying cost | partial | partial | no | `crop-desk.tsx:1095-1142` readiness badge and reasons; `crop-plan.ts:338-344` says "expect a drying charge" but shows no number |
| Bin strip with quantity, moisture, grade, holding days, risk, passport | partial | partial | no | `crop-plan.ts:400-425` `binStrip` has lot, product, structure, moisture, holding-window and heating flags; rendered read-only at `crop-desk.tsx:1188-1220`; the Storage desk has richer lots but no link |
| Sale ticket: base, discounts, fees, net, source, estimate/settled | partial | partial | partial | `sale-estimate.ts:13-44` shows quantity, base, grade/standing haircut, net quote and gross estimate; `game-flows.tsx:130` prints "estimate - not a promise"; no fee lines or per-line source |
| Warnings: frost, too wet, heat, pest, heating, moisture | partial | partial | no | Stress chips include trafficability and rain separately (`crop-plan.ts:76-109`); frost/heat/pest suggestions `suggestions.ts:154-193`; bin risk `crop-desk.tsx:1210-1215` |
| Work orders with machine, operator and schedule | partial | yes | partial | Action inputs include `machine_id`/`operator` (`action-catalog.ts:44-64`); `plan-tray.tsx` stages calls; `PlayScreen.tsx:561` lists work orders; the game surface shows no "when it will run" |
| Empty state that teaches the first action | partial | partial | n/a | Per-card empties such as "No fields reported" (`crop-desk.tsx:924-926`); no "start with one field" empty state |
| AI cockpit crop view with calls, deltas, rejected codes | no | no | no | `AIScreen.tsx:806-825` raw log lines; `decision-trace-panel.tsx` groups calls by tool |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `crop-season-wizard.tsx:25,49-57` is a two-step field/operation picker, not the prompt's one-step-per-decision season plan; crop, variety, seedbed, planting window and insurance deadline are absent.
- `season-plan.ts:30-105` `cropPlan` shows field facts and one operation but no expected margin, so "before committing" cannot be answered.
- `crop-desk.tsx:100-118` `daysToNextPhase` is a frontend heuristic over `BOUNDS` and `daysToMaturity`, yet `crop-desk.tsx:820-824` presents it as a plain chip with no estimate marker.
- `crop-desk.tsx:1095-1142` harvest readiness has no shrink, drying cost or storage-risk number; `crop-plan.ts:338-344` only warns in words.
- `crop-desk.tsx:1188-1220` bin rows are not interactive; there is no lot passport, no holding days, no grade and no path to the Storage desk.
- `sale-estimate.ts:13-44` has no elevator fees, moisture discount or haulage line, and no source per line; the settled ticket only appears after a delivery is settled.
- `season-recap.ts:234-293` is a journal-category count, not a per-field or per-enterprise net; the prompt's "best and worst decisions" has no data source.
- `suggestions.ts:91-95` guesses `frost -> spray` and `heat -> irrigate`; the engine's own `enablingTool` is only used in the generic alert loop (`suggestions.ts:291-305`).
- `crop-desk.tsx:806-825` puts five chips and a full card stack above the fold; the desk is a long scroll of 12 cards with no hierarchy between "act now" and "reference".
- No AI crop view: `AIScreen.tsx` streams logs and `RunDetail.tsx` lists tool names and error codes, with no field grouping or deltas.

## Proposed UX

- **Field card (primary):** one card per field with crop and stage, GDD progress, soil water against its band, soil temperature, up to five stress chips (traffic, rain, frost, pest, water), a rotation line with the engine verdict, and one next enabling action button. Everything else moves one layer down.
- **Season planner:** a three-step wizard - field, crop and variety (with days to maturity and seed rate), then a review showing planting-window position, soil-temp gate, seed cost and expected margin band. Insurance deadline appears as a dated row, not a step, unless it is within seven days.
- **Harvest panel:** readiness badge, moisture against the dry target, expected shrink, drying cost, storage risk and the combine booking, each labelled estimate until the pass settles.
- **Bin strip:** each lot is a button with quantity, moisture, grade, holding days and a risk badge; it opens a lot passport with the full history and a "dry", "move" or "sell" action.
- **Sale ticket:** base price, grade and moisture discounts, fees, haulage and net, each with its source and an estimate/settled marker; the ticket starts as an estimate and updates to settled after delivery.
- **Recap:** net by field and by enterprise, the best and worst decisions by money and by lesson, and a plain "what to try next year" line.
- **Empty state:** "No fields planted. Start with one field: pick it, choose a crop, and plant when the soil is warm enough." One button opens the planner.

## Data and server needs

- Extend `desks.crop` (`protocol.ts:936`) with planting-window state, insurance deadline and per-field expected margin if the engine publishes them; `fieldHistory` already flows through (`observation.ts:1205-1210`).
- Harvest preview fields (moisture, shrink, drying cost, storage risk) must come from the engine as `PreviewResult.details`; `action-dialog.tsx:264-289` will render them once ticket-shaped.
- Add fee and discount lines to `SaleableLotView` (`desk-views.ts:5-7`) or a settled-ticket projection so the sale ticket can show a source per line.
- Give `SeasonRecapInput` (`season-recap.ts:42-51`) a per-field or per-enterprise breakdown from the engine's terminal score or records; do not compute a margin in the UI.
- Mark `daysToNextPhase` as an estimate in the chip, or replace it with an engine-published days-to-stage value.
- Use the alert's `enablingTool` as the weather suggestion's action instead of the frontend mapping.
- Keep `redactSeeds` in force; price and yield fields must survive redaction.

## Accessibility

- Keyboard path: farm map -> field (Enter) -> desk card -> action -> dialog -> review -> confirm; focus is trapped in `ActionDialog` (`action-dialog.tsx:64`) and must return to the field card.
- Never colour-only: every stress chip has a word plus a tone (`crop-desk.tsx:150-159`), and the legend must explain the tones.
- Units always with tabular figures: bu/ac, %, C, mm, $/bu; `formatValue` (`crop-desk.tsx:70-76`) handles cents and percent but not bu/ac or mm.
- No charts yet in the Crop desk; when GDD, moisture or price charts arrive they need a text summary and a table toggle.
- Reduced motion removes map transitions and count-ups; numbers are final (`juice.ts:14-21`).
- 8th-grade copy; the glossary already covers Seedbed, Stand, GDD, Trafficable, Harvest window, Moisture, Dockage, Shrink and Grade (`glossary.ts:21-128`).

## Player mental model and learnability

- **Prerequisites:** plants need soil, water, light and nutrients; a season has a planting window and a harvest window; grain is sold by quality and weight.
- **Likely misconception:** harvest equals money. Moisture, grade, storage losses, basis and fees move the net; the sale ticket is the correction and must appear early, not at the end.
- **First success:** planting one field and seeing it change stage on the board.
- **Teaching order:** plant -> watch -> scout -> treat -> harvest -> store -> sell, each unlocking only after the previous is understood.
- **Safe practice:** practice mode with a forgiving field; a sale can be previewed and cancelled; nothing irreversible without confirm.

## Usability risks

- **The selected field is stale after a dialog closes** - prevention: the desk header always shows the active field id and crop; recovery: reselect from the board with a visible highlight (`crop-desk.tsx:760` silently falls back to `rows[0]`).
- **Rain is read as soil water** - prevention: rainfall and the moisture profile are separate chips (`crop-plan.ts:76-147`); recovery: the weather-outlook band in `field-stand-card.tsx`.
- **A price is read as net** - prevention: the board shows the base quote with a "before discounts and fees" label; recovery: open the ticket preview.
- **A pass is booked on a field that cannot be worked** - prevention: trafficability is shown before the wizard opens; recovery: the refusal names the weather window.

## Emotional experience and pacing

- **Before:** hope and planning energy at the start of the year.
- **During:** steady attention through the growing season, with spikes at weather events, pest pressure and the harvest crunch.
- **After:** exhaustion and pride at harvest; satisfaction at the sale; reflection in the recap.
- **Peak and ending:** the first sale ticket is the peak; the season recap is the ending. Remove helplessness: when a loss happens, show the cause and the option that remains.

## Juice and feedback moments

- **Planting pass** (level 2): the field tile fills with the crop colour and the stage chip appears; reduced motion: colour and chip only; sound: a soft engine pass, opt-in.
- **Frost warning** (level 2): a calm amber card with the affected field and the action; reduced motion: static card; sound: one low note, opt-in.
- **Harvest completion** (level 3, milestone): the bin gauge fills to the settled bushels and the field turns to stubble; reduced motion: final numbers; sound: a short combine wind-down, opt-in.
- **First sale ticket** (level 3, milestone): the net counts to its final value line by line, then settles; reduced motion: final ticket; sound: a coin settle, opt-in.

## Open questions

- How many fields and crops can a student hold in working memory before the desk should switch to a portfolio view?
- Should the planting window be a hard gate or a warned soft gate?
- Is the sale ticket the best teaching surface for discounts, or should the field card forecast them earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planting shows the window position, soil-temp gate and insurance deadline before committing.
- [ ] A yield loss has a named cause, a magnitude and a suggested response.
- [ ] Harvest previews moisture, shrink, drying cost and storage risk.
- [ ] A badly stored lot visibly loses value and the bin card explains why.
- [ ] The sale ticket itemizes every adjustment with estimate versus settled markers.
- [ ] A flowering spray near hives shows the hazard before confirmation.

## Core dependencies (out of scope)

- Physiological yield, weather generation, disease pressure and nutrient-uptake curves are engine models; the UI displays their results.
- GDD accumulation, frost dates and hybrid trait values are catalog/engine truth.
- Moisture shrink, drying physics, grade discounts and elevator settlement are engine authority.
- Per-field and per-enterprise P&L needs engine attribution; the UI must show "not available" rather than derive it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; unified sale-gate banner across livestock/milk/flower/grain; field-card primitive; ~75 code sentences.
- **Still open:**
  - `crop-season-wizard.tsx:25,49-57` is a two-step field/operation picker, not the prompt's one-step-per-decision season plan; crop, variety, seedbed, planting window and insurance deadline are absent.
  - `season-plan.ts:30-105` `cropPlan` shows field facts and one operation but no expected margin, so "before committing" cannot be answered.
  - `crop-desk.tsx:100-118` `daysToNextPhase` is a frontend heuristic over `BOUNDS` and `daysToMaturity`, yet `crop-desk.tsx:820-824` presents it as a plain chip with no estimate marker.
  - `crop-desk.tsx:1095-1142` harvest readiness has no shrink, drying cost or storage-risk number; `crop-plan.ts:338-344` only warns in words.
  - `crop-desk.tsx:1188-1220` bin rows are not interactive; there is no lot passport, no holding days, no grade and no path to the Storage desk.
  - `sale-estimate.ts:13-44` has no elevator fees, moisture discount or haulage line, and no source per line; the settled ticket only appears after a delivery is settled.
  - `season-recap.ts:234-293` is a journal-category count, not a per-field or per-enterprise net; the prompt's "best and worst decisions" has no data source.
  - `suggestions.ts:91-95` guesses `frost -> spray` and `heat -> irrigate`; the engine's own `enablingTool` is only used in the generic alert loop (`suggestions.ts:291-305`).
  - `crop-desk.tsx:806-825` puts five chips and a full card stack above the fold; the desk is a long scroll of 12 cards with no hierarchy between "act now" and "reference".
  - No AI crop view: `AIScreen.tsx` streams logs and `RunDetail.tsx` lists tool names and error codes, with no field grouping or deltas.
- **Verification:** spot-checked in source: `crop-desk.tsx` (incl. the Rotation & calendar block at :1744) and `crop-season-wizard.tsx` are present and wired.
