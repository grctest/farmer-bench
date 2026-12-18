# Corn (early hybrid) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-02-corn-early.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, and nothing has moved since the previous audit: the generic corn loop (plant, chips, harvest moisture, storage, spot sale) exists, and the varieties table publishes maturity offset, yield potential, disease resistance and a seed-cost percentage, but the early hybrid's actual decision - an eight-day maturity trade against frost, yield, disease and seed cost - still has no comparison, no dated frost-escape readout and no season-review verdict. `get_field_status` still computes `predictedMaturityDay`, `frostEscapeMarginDays` and `frostRisk` (`src/farmbench/tools/registry/observability.ts:892-905`) and no dashboard component reads them; the frost-pocket offset remains the only cold number on screen (`field-desk.tsx:1285-1293`). The maturity figure is still printed as `1250d` for a GDD °C-day target (`crop-desk.tsx:1718-1722`, `observation.ts:5891`), the early hybrid still files under `corn` in the catalog (`varieties.json:5-13`), its seed "premium" is still `-4%` with no sign legend or dollar delta (`crop-desk.tsx:1160-1173`), and the plant dialog still has no deal block or named variety picker (`action-summary.ts:445-484`, `action-fields.ts:542-545`).

## What the prompt asks for

- Teach that "earlier" is not "better": the early hybrid escapes frost but gives up yield ceiling, disease tolerance and some insurance comfort outside an RMA window.
- Make the frost-escape benefit visible as a date and a risk, never a flavor line on a seed bag.
- Show the seed premium in the ledger and the payoff only where frost risk is real.
- Keep corn fundamentals (planting, nitrogen, water, harvest, storage, sale) consistent with field corn so the comparison is fair.
- Let the student compare two seed choices on the same field and see which wins under this year's weather.
- Guided Farm surfaces: a spring seed picker, a Field-card frost-risk chip, a Harvest banner and a season review comparing hybrids.
- Manual surfaces: a crop guide entry, a variety comparison table, the Field drawer, and plant/spray/harvest/store/sell forms.
- An AI cockpit Corn (early) job card with hybrid traits, stand stage and the model's planting/harvest decisions in plain language.
- Recovery for late planting, frost before maturity, disease outbreak, insurance confusion, machine mismatch and wet grain.
- Crew conflicts between the early and full-season harvest windows, frost/scouting reminders, and a compare-two-hybrids AI job.
- Accessibility: a row-by-row comparison table, a frost-strip text alternative, labeled risk colors and consistent units.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Early-hybrid guide and traits | partial | partial | no | `CropCard` shows name, category, seed rate, maturity and stand life (`crop-desk.tsx:387-452`, maturity `:400`, `:439-444`); the guide repeats the same reads (`crop-desk.tsx:1698-1733`, maturity `:1718-1722`); `cropGuide` reads only six fields (`crop-plan.ts:572-608`); maturity is the GDD target in °C-days (`observation.ts:5891`) printed as `1250d` (`crop-desk.tsx:1721`) |
| Side-by-side hybrid comparison with a verdict | no | partial | no | The varieties table has maturity offset, yield potential, disease resistance and seed-cost premium (`crop-desk.tsx:1086-1187`, headers `:1116-1146`, rows `:1149-1175`); no verdict, no field context, no GDD-to-finish; the canonical ranker is a raw tool detail (`registry-work-order-planting.ts:1747-1754`) |
| Hybrid rows on the early hybrid's own guide | no | partial | no | Varieties group by catalog `crop_id` (`observation.ts:5854-5891`); the early hybrid SKU is stored under `corn` (`varieties.json:5-13`), and only `varietiesForCropFromCatalog` special-cases `corn_early` (`catalog/varieties.ts:40-51`) |
| Dated frost-risk strip / frost escape | no | partial | no | The frost-pocket offset is printed in the Field environment board (`field-desk.tsx:1285-1293`); `get_field_status` publishes `predictedMaturityDay`, `frostEscapeMarginDays` and `frostRisk` (`tools/registry/observability.ts:892-905`) from `frostEscapeProjectionFor` (`phenology.ts:127-160`) and a fixed frost day (`crop-zones.ts:190`); the weather card shows 7-day min temperatures only (`weather-card.tsx:77`, `:126-128`) |
| Field card: hybrid badge, frost chip, disease chip | partial | partial | no | Stress chips and risk chips (`crop-plan.ts:73-175`, `:203-456`) carry pest, water, residue and pollination but no frost, hybrid or disease-tolerance chip; the selected entity shows only the generic risk strip (`selected-entity.tsx:115-118`, `:239-258`) |
| Planting dialog: window ribbon, soil gate, non-RMA note, premium | partial | partial | no | The guided season preview shows planting/optimum windows (`season-plan.ts:108-128`), "Insurance deadline: not published to this view" (`:129-135`), a hardcoded 10 °C gauge (`:136-151`) and placeholder variety/cost lines (`:153-162`); the plant form's extra fields are generic (`action-fields.ts:320-322`); no plant case in the deal block (`action-summary.ts:445-484`) |
| Variety picker in the plant form | no | partial | no | `variety` is an optional field under More options (`action-fields.ts:320-322`, `:542-545`) rendered by the plain text control (`action-inputs.tsx:270-309`, `:828-849`); no catalog picker exists |
| Harvest readiness and drydown | partial | partial | no | `harvestReadiness` uses handling bands and drydown (`crop-plan.ts:780-934`), but `corn_early` has no grain-handling profile, so the market band, safe-storage band and severe gate fall to a generic 15% rule (`crop-plan.ts:905-911`; profiles in `grain-handling.json:4-26`) |
| Store/sell decision and ledger premium | partial | partial | no | Store-or-sell, futures curve and saleable lots (`market-desk.tsx:522-575`, `:883-887`, `:958`); lot passport with test weight and dockage (`storage-desk.tsx:167-220`, `:774-775`); no hybrid premium line anywhere in a ledger or preview |
| Season review: "was the premium worth it?" | no | no | no | Variety performance is explicitly not reported (`season-recap.ts:461-468`, `:562-567`); the recap has decision counts only (`season-recap.ts:328-354`) |
| Late-planting / frost / disease recovery | partial | no | no | `CROP_NOT_MATURE` copy (`language.ts:147-148`); window warning (`registry-work-order-planting.ts:1431-1438`); cold-seedbed warning and refusal (`:1429-1449`, `:1450-1465`); frost gate refusal (`:1543-1567`); no frost-event panel or coverage explanation |
| Crew conflict and automation reminders | partial | partial | no | Generic harvest/plant suggestions (`suggestions.ts:123-146`) and frost/heat alert suggestions (`:164-198`); no early-vs-full-season conflict or frost-window reminder |
| Accessible comparison and frost text | partial | partial | no | The variety table uses `th scope` (`crop-desk.tsx:1119-1146`, `:1154-1159`); no frost strip exists, so no text alternative exists |
| AI job card with hybrid reasoning | no | no | partial | The cockpit is a generic job launcher plus log/timeline (`AIScreen.tsx:626-644`, `live-output.tsx:72-170`); no crop card |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

All gaps from the previous report remain open; none has been fixed this run.

- The maturity number is mislabeled before it is missing: the guide prints `Maturity 1250d` for a GDD target of 1250 °C-days (`crop-desk.tsx:1718-1722`, `observation.ts:5891`). A student comparing "1250 days" with a 365-day season cannot trust any later frost arithmetic.
- The early hybrid's variety row is filed under field corn (`varieties.json:5-13`, `crop_id: "corn"` at `:7`), so its own guide shows no hybrid at all even though the row exists (`observation.ts:5854-5891`, `catalog/varieties.ts:40-51`).
- The "premium" is not a premium in the data: `corn_early_95rm` carries `seed_cost_premium_pct: -4` (`varieties.json:11`) against `+6` for `corn_full_110rm` (`varieties.json:21`). The table prints `-4%` with no sign legend, no dollar delta, and no statement that the early seed is cheaper (`crop-desk.tsx:1160-1173`).
- Frost risk exists in the engine but not in the player's world: `get_field_status` already returns the maturity day, frost margin and risk flag (`tools/registry/observability.ts:892-905`), and the engine ranks varieties against the same projection (`phenology.ts:127-160`, `registry-work-order-planting.ts:1747-1754`). No component reads either.
- The guided season preview reads the crop already on the field, not the crop about to be planted (`crop-season-wizard.tsx:39-53`), so a valid plant flow on an empty field never shows the planting window or optimum at all.
- The plant deal block has no case for `plant` (`action-summary.ts:445-484`): before Review the player sees only the selected field, never the seed cost, cash after planting or the earlier harvest window. After planting, receipt rows print raw detail keys and unformatted values (`outcome-banner.tsx:218-259`, `:597-608`).
- `corn_early` has no grain-handling profile (`grain-handling.json:4-26` lists only `corn` for corn), so the Harvest readiness card silently loses the market band, safe-storage band and severe gate that field corn gets (`crop-plan.ts:905-911`).
- No frost strip, first-frost probability or "days before frost" counter exists on the Field card; the only cold number is the microclimate offset (`field-desk.tsx:1285-1293`).
- The season review cannot answer the ending question because variety ids and per-variety yields are not published (`season-recap.ts:562-567`).

## Proposed UX

- **Hybrid trade-off card (Crop desk → Corn early).** Two columns, Early 95RM and Full 110RM. Rows: maturity offset in days (signed), GDD to finish, yield potential (96% vs 105%, marked estimate), disease resistance (55% vs 45%), signed seed-cost delta with a word (`4% cheaper` / `6% dearer`), planting window, harvest window. A verdict line: "Best on frost-prone ground; full-season wins on warm, low-risk fields." Missing traits read "not published", never 0.
- **Field context under the comparison.** When a field is selected, add one line per hybrid: remaining season GDD, predicted maturity day, frost-escape margin and a plain risk sentence, read from the same projection `get_field_status` uses (`tools/registry/observability.ts:892-905`). A band, not a point, is drawn as a range.
- **Frost strip on the Field card.** A small calendar strip from planting to the harvest tail: harvest-window band, first-frost estimate marker, this field's frost-pocket shift, and the early window drawn ahead of the full-season window. Text alternative: "First frost estimate Oct 17; early harvest window ends Oct 15; margin +2 days." A late frost flips the margin negative and the strip says "frost arrives before maturity".
- **Planting sheet.** Keep the existing window and soil-temp lines (`season-plan.ts:108-151`), replace the insurance placeholder (`:129-135`) with the engine's final planting day and a one-sentence coverage caveat, and add the signed seed delta and the frost-escape margin for this field. The variety control becomes a named picker (Early 95RM, Full 110RM) with maturity, yield, disease and cost beside each option.
- **Field card badge and disease chip.** A hybrid badge (`Early 95RM · -8 d`) and a disease chip that names the hybrid's resistance band against current pressure, using the same detail-sentence pattern as `RiskChip` (`selected-entity.tsx:239-258`).
- **Harvest banner.** On harvest, name the hybrid, the frost margin at harvest, the moisture band and the yield against the field's own estimate; link the lot. If frost hit first, the same banner names the stage at frost, the loss and the salvage options.
- **Season review card.** "Was the premium worth it?" with three lines - frost loss avoided, yield difference against the other hybrid, seed cost delta - and one net line. Missing lines say why, never zero.
- **Coverage panel.** One paragraph: what coverage applies, what the final planting day means, and two next steps (file prevented planting if eligible, or plant full-season).
- **AI cockpit card.** A read-only Corn (early) job card: hybrid traits, stand stage, frost margin, and each planting/harvest call with its tool name and a one-sentence reason. No mascot, no celebration.

## Data and server needs

- Extend the crop projection (`observation.ts:5854-5891`) with the early hybrid's variety rows or with a variety id on the seed lot, so the guide can group `corn_early_95rm` under Corn (early hybrid) without the dead special case.
- Project the frost-escape block now computed only in `get_field_status` (`tools/registry/observability.ts:892-905`) into the field observation: `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`, the frost day basis, and the microclimate shift.
- Publish `finalPlantingDay`, RMA coverage state and prevented-planting eligibility per crop into `TurnContext` (the plant receipt already carries `harvestYearOffset` and `requiresMultiYear`, `registry-work-order-planting.ts:1727-1763`).
- Add a `plant` case to `actionSummaryLines` fed by the plant response: seed cost, seed delta versus the alternative hybrid, cash after, harvest window (the response already returns `seedCostCents` and `plantingWindow`, `registry-work-order-planting.ts:1717-1726`, `:1759`).
- Add a `corn_early` grain-handling profile, or make the card fall back to the `corn` profile with a visible "using corn's bands" note.

## Accessibility

- The hybrid comparison is a real table with `th scope="col"` and `th scope="row"`, one row per trait, spoken as "Maturity, early 8 days earlier, full-season 5 days later" rather than two detached numbers.
- The frost strip has a text alternative and a table fallback; color-coded risk always carries a label and a number.
- Units stay explicit: days, GDD °C-days, bu/ac, %, $/bu. The maturity cell never prints a bare `d` for a GDD value.
- The plant dialog keeps keyboard order through field, crop, variety, population and Review; Escape opens the discard guard (`action-dialog.tsx:264-267`, `:446-460`), and focus returns to the Field card button.
- At 360 px the comparison stacks as labeled rows (trait, early value, full value), not a sideways-scrolling table, with 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has grown field corn once and can read a stage timeline, a moisture gauge and a seed cost line.
- **Likely misconception:** earlier maturity means free yield. The comparison card puts the 96% yield ceiling and 55% disease resistance beside the -8 day maturity.
- **First success:** compare the two hybrids on one field, plant the early one inside Apr 10 - May 25, and watch the frost strip move its harvest window forward.
- **Teaching order:** what a hybrid is, maturity versus yield, the seed cost delta, the frost-escape window, disease tolerance, the coverage caveat, the season review.
- **Safe practice:** the season-review card replays the choice with no penalty, and a split field can carry both hybrids.

## Usability risks

- **Reading "early" as frost-proof** - prevention: the badge shows a date, a margin and a probability label; recovery: the frost event explains stage, loss and salvage.
- **Missing the final planting day** - prevention: the plant sheet names it beside the window; recovery: a coverage panel explains what applies and the next step.
- **Burying the seed delta in a generic seed total** - prevention: the delta is its own signed line in the deal block and ledger; recovery: the season review reconciles it against frost loss avoided.
- **A frost estimate read as a guarantee** - prevention: the strip labels the first-frost figure as an estimate with its basis and draws the window as a range; recovery: an earlier frost says the estimate was wrong, not that the player ignored a warning.
- **A missing hybrid trait read as zero** - prevention: the cell says "not published"; recovery: the guide says what the trait means and which hybrids publish it.

## Emotional experience and pacing

- **Before:** a gambler's curiosity - is the shorter season worth the seed delta?
- **During:** a slow watch as the early stand runs ahead and the frost strip darkens.
- **After:** clarity either way: the escape was genius, or the frost arrived first and that is a lesson, not a cheat.
- **Peak and ending:** the frost strip near the harvest window is the peak; the premium verdict is the ending. Remove the feeling that the hybrid was a lottery ticket.

## Juice and feedback moments

- **Hybrid comparison locks in** (level 1): the two columns settle and the verdict line highlights; reduced motion: the verdict appears; sound: none.
- **Frost escape** (level 3, milestone only): the first-frost marker slides past the harvest window and the badge flips to "escaped"; reduced motion: dates and badge text update; sound: opt-in soft chime.
- **Season verdict** (level 2): frost loss avoided, yield difference and seed cost count into one net line ending on the settled values; reduced motion: final numbers highlighted; sound: none.

## Open questions

- Does the -8 day advantage read clearly on the calendar, or does it need a "days before frost" counter beside it?
- Is the 96% yield penalty noticeable in one season, or only across several?
- Should the comparison ever recommend the early hybrid, or always stay neutral?

## Acceptance criteria

- [ ] A student can explain in one sentence why they would or would not pay the early-hybrid price after one season.
- [ ] The planting dialog shows the earlier window, the signed seed delta and the coverage caveat before commitment.
- [ ] The frost-escape benefit appears as a dated risk comparison, not a cosmetic badge.
- [ ] A frost event on the early hybrid produces a clear loss explanation and recovery options.
- [ ] The season review reconciles frost loss avoided, yield difference and seed cost.
- [ ] The hybrid's disease susceptibility visibly affects at least one scouting or loss message.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] The planting dialog never shows a raw hybrid id, a tool name or JSON; the picker offers named hybrids and the chosen one reads back in words on Review.
- [ ] Population and depth are bounded, unit-labeled and defaulted from the hybrid, and an out-of-band value is explained at the field instead of silently clamped.
- [ ] Before Review the dialog shows the seed delta, cash after planting and the earlier harvest window together; the receipt repeats them.
- [ ] The frost strip labels its probability as an estimate and a missing hybrid trait reads "not published", never zero.
- [ ] A test names the behavior: choosing the early hybrid moves the harvest window forward in the preview and the receipt.

## Core dependencies (out of scope)

- The actual GDD accumulation, frost dates and hybrid trait values in the crop catalog.
- The disease and yield model that turns hybrid ratings into bushels.
- Insurance and prevented-planting rules; the UI can explain them but cannot invent coverage the engine does not model.
- Market pricing for the earlier harvest window.
