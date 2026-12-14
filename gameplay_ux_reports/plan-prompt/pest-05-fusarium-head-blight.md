# Fusarium head blight - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-05-fusarium-head-blight.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the flowering stage, a barley fungicide alert, settled grade and a lot mycotoxin index all exist in the engine and in scattered readouts, but the flowering-window decision and the buyer consequence are never presented as one timed choice.

## What the prompt asks for

- Make the flowering window the centre of the decision: treat in time or lose up to 30% of value.
- Show that wet, warm weather at flowering drives infection pressure.
- Make the consequence visible in grain grade and a mycotoxin risk readout, because a buyer can reject or heavily discount the load.
- Respect PHI and the label window; a late spray must be shown honestly as late.
- Let resistance accumulate.
- Keep the 400 degree-day band advisory.
- Provide a flowering-window strip, pressure gauge with advisory ghost, mycotoxin risk card, treatment compare, grain inspector and resistance meter.
- Provide an Inbox "Flowering in 3 days - humid forecast" alert and a plan-queue "Spray at flowering".
- Never let a late spray look like a success.
- Enforce the same buyer rule at every outlet and explain it in plain language.
- Let the AI cockpit replay the flowering decision.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Head blight chip on the wheat/barley field card | no | no | no | Field tiles show id, crop and acres only (`farm-board.tsx:176-238`); one summary line in `selected-entity.tsx:13-42` |
| Scout small grains, read stage and pressure | yes | yes | no | `Scout a field` chore (`action-catalog.ts:116-124`); `scout_field` returns stage, pressure and epidemiology (`field-work.ts:960-1022`); the cockpit cannot act (`AIScreen.tsx`) |
| Profile: $24/acre, 60%, 30%, 400 DD, 15 h wetness, flowering only | partial | no | no | Name plus a `title` tooltip (`pest-desk.tsx:531-571`); the projection sends threshold and max loss only (`protocol.ts:986-998`) |
| Flowering-window strip with days and forecast | no | no | no | `predictedFloweringDay` exists on the stand (`observability.ts:686-698`) and a barley window alert exists (`pests.ts:1262-1270`, `observe-alerts.ts:1312-1335`), but no strip is rendered for wheat or barley |
| Spray with cost/window/PHI/resistance preview | partial | yes | no | `Spray a field` chore (`action-catalog.ts:106-115`); generic form and dry-run (`action-dialog.tsx:84-227`, `249-382`); PHI/REI gates (`application-constraints.ts:612-646`) |
| Late spray shown as late | no | no | no | No window-met/missed badge exists; the outcome banner shows only code and message (`outcome-banner.tsx:242-258`) |
| Mycotoxin risk card with bands | partial | no | no | Lot-level `mycotoxinRiskIndex` renders in storage and market depth (`lot-quality.ts:149-156`, `292-300`; `storage-desk.tsx:121`; `market-depth.tsx:104`) but not as a field risk card |
| Treatment compare (spray / rotate / wait) | partial | no | no | Triage wizard lists three reported value groups (`pest-triage-wizard.tsx:278-337`) |
| Grain inspector: grade, test weight, moisture, buyer rules | partial | no | no | Lot quality lines and gauges exist (`lot-quality.ts:130-170`, `280-310`); no buyer-acceptance rule is shown per outlet |
| Resistance meter and mode history | partial | no | partial | `ResistanceHistory` (`pest-desk.tsx:717-729`, `859-930`); the cockpit groups only a `pest` tool domain (`decision-trace.ts:14-17`) |
| Flowering alert and spray reminder | partial | no | no | The barley window alert is text-only (`journal-panel.tsx:346-360`); no "flowering in 3 days" letter and no plan-queue reminder |
| Settled grade from head blight | partial | no | no | `fusariumTimingAdjustment` grades wheat/barley at harvest (`crop-quality.ts:1968-1994`); the lot shows a grade (`harvest-attribution.ts:104-162`) but never says head blight caused it |
| AI replay of the flowering decision | no | no | partial | `DecisionTracePanel` shows tool names and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No head-blight chip or flowering countdown on the field card; the most time-critical disease in the game looks like every other field.
- The flowering window exists only as engine data: `predictedFloweringDay` on the stand, a barley-only `CROP_SPRAY_WINDOWS` entry (`pests.ts:1262-1270`) and a text alert (`observe-alerts.ts:1312-1335`). Wheat, the prompt's primary host, has no window rule at all.
- No window strip, so "pre-flower / flowering / past" with a green safe zone and a red late zone is missing; a late spray cannot be shown as late.
- No mycotoxin risk card at the field level. The lot index exists in storage and market depth (`lot-quality.ts:149-156`), but the player meets it after harvest with no pre-season warning, and no band words (Low / Watch / Elevated / High) are attached to it.
- No buyer-acceptance rule is shown anywhere. The malting acceptance path checks `fusariumRejected` and DON risk (`crop-quality.ts:1916-1921`) and market channels read the flag (`market-channels.ts:171-197`), but the UI only shows a price.
- `fusariumTimingAdjustment` decides US No. 1 / 2 / 3 / sample from `sprayedAtHead` and disease pressure (`crop-quality.ts:1968-1994`), yet the harvest lot never explains that cause.
- The treatment compare never shows $24/acre, 60% efficacy, 30% max loss or PHI; the profile tooltip omits efficacy and cost.
- The pressure gauge usually lacks a threshold because the nested `treatment` object is dropped in record projection (`records.ts:149-165`); the advisory 400-degree-day ghost is absent.
- Resistance modes stored in nested spray effect data never reach the resistance meter, and the tank-mix increment has no warning.
- The bloom pollinator note in the triage wizard fires on any "flowering" stage (`pest-triage-wizard.tsx:185-207`), including wind-pollinated wheat and barley, diluting the warning that matters for canola and soybean.
- No fusarium empty state, no alert subscription and no automation entry.
- The AI cockpit cannot replay the flowering decision; there is no timeline of stage, forecast and spray day.

## Proposed UX

- **Flowering banner** on the selected wheat/barley field card: "Flowering in 3 days · humid forecast", a small stage dot row (pre-flower / flowering / past), and a head-blight chip with status word. One line, high on the card, because this is the one decision with a hard deadline.
- **Head blight drawer** zones:
  - **Decide:** a **flowering window strip** with days and a forecast overlay; the safe spray window green and the late zone red; a pressure gauge with threshold notch and a hatched **Advisory** 400-degree-day ghost; a wetness line for flowering days; a stage sentence ("wheat is only vulnerable at flowering").
  - **Protect:** Spray ("$24/ac × acres", 60%, resistance +, PHI, days to flowering, "apply at head"), Rotate, Wait ("up to 30% of value at risk"). The confirm shows the window day and refuses a silent late pass, offering "spray late for much lower protection" as an explicit choice.
  - **Consequence:** a **mycotoxin risk card** with bands (Low / Watch / Elevated / High) and "Buyers may discount or reject at High", plus a grain-inspector summary: grade, test weight, moisture, mycotoxin band and each buyer's acceptance rule in plain words.
- **Window-met / late badge** after the spray, repeated in the journal sentence ("Applied at flowering" or "Applied after flowering - protection much lower").
- **Grain inspector** at the lot: grade, test weight, moisture, mycotoxin band, DON risk, and a list of outlets with accept / discount / reject beside each price.
- Add a **Spray at flowering** plan-queue entry and an Inbox letter with Spray and Inspect buttons; add an alert subscription for "5 days before flowering".
- Primary flow: field tile -> flowering banner -> head blight chip -> drawer -> protect compare -> spray -> window badge -> harvest grade and mycotoxin -> buyer acceptance at sale.

## Data and server needs

- `FloweringWindowView` per field: predicted flowering day, days to flowering, window start/end (when a rule exists), window state, forecast band for those days, and whether the crop has a published window at all.
- `FieldDiseaseRiskView`: degree days and share, wetness hours, pressure, economic threshold, stage susceptibility, and the advisory basis for every number.
- `MycotoxinRiskView` per field and lot: index 0-100, band, the inputs that raised it (don risk, fusarium rejection), and the buyer consequence words.
- `BuyerRuleView` per outlet: accepted grades, mycotoxin limit, discount schedule, and a plain-language sentence.
- `PestEconomicsView`: $24/acre, 60% efficacy, 30% max loss, preventable cents, net benefit as an estimate.
- `HarvestCauseView`: the `fusariumTimingAdjustment` result (grade and value factor) attached to the lot with its cause.
- Protocol: extend `PestDeskView`/`FieldPestView` (`protocol.ts:986-998`, `1127-1135`) and the lot/inventory view; keep nested economics through preview (`preview-details.ts`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/flowering-window`, `GET /api/sessions/:id/lots/:lotId/quality`, `GET /api/sessions/:id/market/buyer-rules`.

## Accessibility

- Keyboard path: field tile -> banner -> chip -> drawer -> compare -> spray -> confirm; focus is trapped and returns to the chip.
- The window strip is an ordered list with words ("pre-flower", "flowering", "past") and day counts, not a colour-only bar; the late zone is also marked with an icon and text.
- The gauge exposes `aria-valuetext` including pressure, threshold and status; the mycotoxin index is a gauge with a text band and its meaning.
- The grain inspector is a real table with captions and column headers; buyer rules are a definition list.
- Reduced motion turns strip highlighting and bar growth into static states; sound is opt-in and never carries meaning.
- Units are labelled ($/acre, total $, %, bu, days); tabular figures; no raw cents.

## Player mental model and learnability

- **Prerequisites:** the student knows a wheat head flowers and can read a forecast strip; they have seen a lot's grade.
- **Likely misconception:** "there is always time to spray". The window strip turns the late zone red, and a late application is reported with much lower protection, so timing becomes the lesson.
- **First success:** catch the flowering banner, spray inside the window, and see the window-met result.
- **Teaching order:** flowering timing, wetness at flowering, the pressure gauge, cost and PHI, then mycotoxin and buyer rules.
- **Safe practice:** a late application is reported honestly, the field is not destroyed, and the grain inspector lets the player inspect before selling.

## Usability risks

- **Missing the flowering window** - prevention: the Inbox alert and the plan-queue spray entry; recovery: a late spray explains reduced protection and the next option is harvest and sort.
- **Treating mycotoxin as cosmetic** - prevention: the risk card says buyers may discount or reject at High; recovery: the inspector lists each buyer's rule before the sale.
- **Trust risk: selling a high-risk lot without knowing** - prevention: the lot card shows the mycotoxin band and buyer acceptance before the confirm; recovery: hold-and-inspect is offered beside sell, and the settlement ticket explains any dock.
- **Assuming the advisory degree-day ghost is a loss figure** - prevention: hatched styling and the Advisory tag; recovery: only grade and dockage show money.
- **Misreading the pollinator note on a wind-pollinated grain** - prevention: the note names the crop and only shows for crops with pollinator value; recovery: the glossary explains pollination per crop.

## Emotional experience and pacing

- **Before:** urgency - heading wheat, a humid forecast, a narrow window.
- **During:** timing pressure - spray now or accept the risk; the drawer stays calm at level 1 while the student weighs a $24/acre pass against 30%.
- **After:** relief if protected; a fair, explained dock if not.
- **Peak and ending:** the flowering spray decision is the peak; the buyer acceptance check at sale is the ending. Remove the "gambler's regret" tone: a missed window is a lesson with a next step (sort, hold, inspect).

## Juice and feedback moments

- **Flowering banner** (level 1): the strip highlights the flowering days with text and the forecast overlay; reduced motion: static highlight; sound: none.
- **Spray at flowering** (level 2): ledger line and journal with the window-met badge; reduced motion: instant; sound: mist, opt-in.
- **Mycotoxin band change** (level 1): the index moves bands with a sentence, in warm not alarm colours; reduced motion: static band; sound: none.
- **Buyer rejection** (level 2): the ticket explains the refusal and offers hold or a lower outlet; reduced motion: static; sound: none.

## Open questions

- Do students understand mycotoxin as a buyer rule rather than a yield problem?
- Is one flowering window per season enough tension, or should weather shift it?
- Should blending be offered at all if buyer rules vary?
- Does a wheat window rule belong beside the barley one, or is barley the only crop the engine should gate?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can time a spray to flowering and understands why timing matters.
- [ ] The preview shows $24/acre, PHI, window and resistance.
- [ ] A late or missed spray has an honest, visible consequence.
- [ ] Head blight changes grain grade and mycotoxin risk, not just a note.
- [ ] Buyer rules are consistent at every outlet and explained in plain language.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] The AI cockpit can replay the flowering decision.

## Core dependencies (out of scope)

- Pressure math, flowering-stage gating and the 400-degree-day band (advisory-only today).
- The threshold formula and resistance constants.
- The mycotoxin risk index model and how grade/dockage settle at each sale outlet.
- Whether wheat should join barley in `CROP_SPRAY_WINDOWS` (`pests.ts:1250-1282`).
- Season scoring and the price simulation behind the final sale.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - No head-blight chip or flowering countdown on the field card; the most time-critical disease in the game looks like every other field. - still open
  - The flowering window exists only as engine data: `predictedFloweringDay` on the stand, a barley-only `CROP_SPRAY_WINDOWS` entry (`pests.ts:1262-1270`) and a text alert (`observe-alerts.ts:1312-1335`). Wheat, the prompt's primary host, has no window rule at all. - still open
  - No window strip, so "pre-flower / flowering / past" with a green safe zone and a red late zone is missing; a late spray cannot be shown as late. - still open
  - No mycotoxin risk card at the field level. The lot index exists in storage and market depth (`lot-quality.ts:149-156`), but the player meets it after harvest with no pre-season warning, and no band words (Low / Watch / Elevated / High) are attached to it. - still open
  - No buyer-acceptance rule is shown anywhere. The malting acceptance path checks `fusariumRejected` and DON risk (`crop-quality.ts:1916-1921`) and market channels read the flag (`market-channels.ts:171-197`), but the UI only shows a price. - still open
  - `fusariumTimingAdjustment` decides US No. 1 / 2 / 3 / sample from `sprayedAtHead` and disease pressure (`crop-quality.ts:1968-1994`), yet the harvest lot never explains that cause. - still open
  - The treatment compare never shows $24/acre, 60% efficacy, 30% max loss or PHI; the profile tooltip omits efficacy and cost. - still open
  - The pressure gauge usually lacks a threshold because the nested `treatment` object is dropped in record projection (`records.ts:149-165`); the advisory 400-degree-day ghost is absent. - still open
  - Resistance modes stored in nested spray effect data never reach the resistance meter, and the tank-mix increment has no warning. - still open
  - The bloom pollinator note in the triage wizard fires on any "flowering" stage (`pest-triage-wizard.tsx:185-207`), including wind-pollinated wheat and barley, diluting the warning that matters for canola and soybean. - still open
  - No fusarium empty state, no alert subscription and no automation entry. - still open
  - The AI cockpit cannot replay the flowering decision; there is no timeline of stage, forecast and spray day. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
