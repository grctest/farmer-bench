# Corn (early hybrid) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-02-corn-early.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the generic corn loop (plant, chips, harvest moisture, storage, spot sale) exists and a variety table publishes maturity offset, yield potential, disease resistance and seed-cost premium, but the early hybrid's actual decision - an eight-day maturity trade against frost, yield, disease and seed cost - has no comparison, no dated frost-escape readout and no season-review verdict, and `get_field_status` already computes the frost margin that nothing renders.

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
| Early-hybrid guide and traits | partial | partial | no | `CropCard` shows name, category, seed rate, maturity and stand life (`crop-desk.tsx:409-446`); the guide repeats the same five reads (`crop-desk.tsx:1698-1739`); `cropGuide` reads only six fields (`crop-plan.ts:546-584`); maturity is GDD °C-days printed as `1250d` (`observation.ts:4887`, `crop-desk.tsx:436-441`) |
| Side-by-side hybrid comparison with a verdict | no | partial | no | The varieties table has maturity offset, yield potential, disease resistance and seed-cost premium (`crop-desk.tsx:1109-1170`); no verdict, no field context, no GDD-to-finish; the canonical ranker is a raw tool detail (`registry-work-order-planting.ts:1745-1830`) |
| Hybrid rows on the early hybrid's own guide | no | partial | no | Varieties group by catalog `crop_id` (`observation.ts:4850-4871`); the early hybrid SKU is stored under `corn` in `varieties/varieties.json`, and only `varietiesForCropFromCatalog` special-cases `corn_early` (`varieties.ts:40-51`) |
| Dated frost-risk strip / frost escape | no | partial | no | The frost-pocket offset is printed in the Field environment board (`field-desk.tsx:1284-1293`); `get_field_status` publishes `predictedMaturityDay`, `frostEscapeMarginDays` and `frostRisk` (`observability.ts:892-909`) from a fixed frost day (`crop-zones.ts:208`, `phenology.ts:55-95`); the weather card shows 7-day min temperatures only (`weather-card.tsx:74-76`, `:125-127`) |
| Field card: hybrid badge, frost chip, disease chip | partial | partial | no | Stress chips and risk chips (`crop-plan.ts:71-174`, `:201-433`) carry pest, water, residue and pollination but no frost, hybrid or disease-tolerance chip; the selected entity shows only the risk strip (`selected-entity.tsx:106-112`) |
| Planting dialog: window ribbon, soil gate, non-RMA note, premium | partial | partial | no | The guided season preview shows planting/optimum windows, "Insurance deadline: not published to this view", a hardcoded 10 °C gauge and placeholder variety/cost lines (`season-plan.ts:110-160`); the plant form is generic (`action-catalog.ts:159-171`); no plant case in the deal block (`action-summary.ts:445-489`) |
| Variety picker in the plant form | no | partial | no | `variety` is an optional free-text field under More options (`action-fields.ts:316-318`, `:521-523`) rendered by the text control (`action-inputs.tsx:640-699`); no catalog picker exists |
| Harvest readiness and drydown | partial | partial | no | `harvestReadiness` uses handling bands and drydown (`crop-plan.ts:758-914`), but `corn_early` has no grain-handling profile, so the market band, safe-storage band and severe gate fall to a generic 15% rule (`crop-plan.ts:883-889`) |
| Store/sell decision and ledger premium | partial | partial | no | Store-or-sell, futures curve, saleable lots (`market-desk.tsx:479-575`, `:951-978`); lot passport with test weight and dockage (`storage-desk.tsx:168-235`); no hybrid premium line anywhere in a ledger or preview |
| Season review: "was the premium worth it?" | no | no | no | Variety performance is explicitly not reported (`season-recap.ts:527-533`); the recap has decision counts and failure codes only (`season-recap.ts:290-350`) |
| Late-planting / frost / disease recovery | partial | no | no | `CROP_NOT_MATURE` copy (`language.ts:143`); window and cold-seedbed warnings in tool details (`registry-work-order-planting.ts:1360-1400`); frost gate refusal (`:1481-1530`); no frost-event panel or coverage explanation |
| Crew conflict and automation reminders | partial | partial | no | Generic harvest/plant suggestions (`suggestions.ts:116-145`) and frost/heat alert suggestions (`:159-198`); no early-vs-full-season conflict or frost-window reminder |
| Accessible comparison and frost text | partial | partial | no | The variety table uses `th scope` (`crop-desk.tsx:1109-1170`); no frost strip exists, so no text alternative exists |
| AI job card with hybrid reasoning | no | no | partial | The cockpit is a generic job launcher plus log/timeline (`AIScreen.tsx:780-895`, `live-output.tsx:145-190`); no crop card |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The maturity number is mislabeled before it is missing: the guide prints `Maturity 1250d` for a GDD target of 1250 °C-days (`observation.ts:4887`, `crop-desk.tsx:436-441`). A student comparing "1250 days" with a 365-day season cannot trust any later frost arithmetic.
- The early hybrid's variety row is filed under field corn (`varieties.json`), so its own guide shows no hybrid at all even though the row exists (`observation.ts:4850-4871`, `varieties.ts:40-51`).
- The "premium" is not a premium in the data: `corn_early_95rm` carries `seed_cost_premium_pct: -4` against `+6` for `corn_full_110rm`. The table prints `-4%` with no sign legend, no dollar delta, and no statement that the early seed is cheaper (`crop-desk.tsx:1163-1166`).
- Frost risk exists in the engine but not in the player's world: `get_field_status` already returns the maturity day, frost margin and risk flag (`observability.ts:892-909`), and the engine ranks varieties against the same risk (`registry-work-order-planting.ts:1745-1830`). No component reads either.
- The guided season preview reads the crop already on the field, not the crop about to be planted (`crop-season-wizard.tsx:38-55`), so a valid plant flow on an empty field never shows the planting window or optimum at all.
- The plant deal block has no case for `plant` (`action-summary.ts:445-489`): before Review the player sees only the selected field, never the seed cost, cash after planting or the earlier harvest window. After planting, receipt rows print raw camelCase keys and unformatted values (`outcome-banner.tsx:217-235`, `:595-608`).
- `corn_early` has no grain-handling profile (`grain-handling.json` profiles), so the Harvest readiness card silently loses the market band, safe-storage band and severe gate that field corn gets (`crop-plan.ts:883-889`).
- No frost strip, first-frost probability or "days before frost" counter exists on the Field card; the only cold number is the microclimate offset (`field-desk.tsx:1284-1293`).
- The season review cannot answer the ending question because variety ids and per-variety yields are not published (`season-recap.ts:527-533`).

## Proposed UX

- **Hybrid trade-off card (Crop desk → Corn early).** Two columns, Early 95RM and Full 110RM. Rows: maturity offset in days (signed), GDD to finish, yield potential (96% vs 105%, marked estimate), disease resistance (55% vs 45%), signed seed-cost delta with a word (`4% cheaper` / `6% dearer`), planting window, harvest window. A verdict line: "Best on frost-prone ground; full-season wins on warm, low-risk fields." Missing traits read "not published", never 0.
- **Field context under the comparison.** When a field is selected, add one line per hybrid: remaining season GDD, predicted maturity day, frost-escape margin and a plain risk sentence, read from the same projection `get_field_status` uses (`observability.ts:892-909`). A band, not a point, is drawn as a range.
- **Frost strip on the Field card.** A small calendar strip from planting to the harvest tail: harvest-window band, first-frost estimate marker, this field's frost-pocket shift, and the early window drawn ahead of the full-season window. Text alternative: "First frost estimate Oct 17; early harvest window ends Oct 15; margin +2 days." A late frost flips the margin negative and the strip says "frost arrives before maturity".
- **Planting sheet.** Keep the existing window and soil-temp lines (`season-plan.ts:110-160`), replace the insurance placeholder with the engine's final planting day and a one-sentence coverage caveat, and add the signed seed delta and the frost-escape margin for this field. The variety control becomes a named picker (Early 95RM, Full 110RM) with maturity, yield, disease and cost beside each option.
- **Field card badge and disease chip.** A hybrid badge (`Early 95RM · -8 d`) and a disease chip that names the hybrid's resistance band against current pressure, using the same detail-sentence pattern as `RiskChipView` (`crop-desk.tsx:189-216`).
- **Harvest banner.** On harvest, name the hybrid, the frost margin at harvest, the moisture band and the yield against the field's own estimate; link the lot. If frost hit first, the same banner names the stage at frost, the loss and the salvage options.
- **Season review card.** "Was the premium worth it?" with three lines - frost loss avoided, yield difference against the other hybrid, seed cost delta - and one net line. Missing lines say why, never zero.
- **Coverage panel.** One paragraph: what coverage applies, what the final planting day means, and two next steps (file prevented planting if eligible, or plant full-season).
- **AI cockpit card.** A read-only Corn (early) job card: hybrid traits, stand stage, frost margin, and each planting/harvest call with its tool name and a one-sentence reason. No mascot, no celebration.

## Data and server needs

- Extend the crop projection (`observation.ts:4873-4905`) with the early hybrid's variety rows or with a variety id on the seed lot, so the guide can group `corn_early_95rm` under Corn (early hybrid) without the dead special case.
- Project the frost-escape block now computed only in `get_field_status` (`observability.ts:892-909`) into the field observation: `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`, the frost day basis, and the microclimate shift.
- Publish `finalPlantingDay`, RMA coverage state and prevented-planting eligibility per crop into `TurnContext` (the plant receipt already carries `harvestYearOffset` and `requiresMultiYear`, `registry-work-order-planting.ts:1697-1720`).
- Add a `plant` case to `actionSummaryLines` fed by the plant response: seed cost, seed delta versus the alternative hybrid, cash after, harvest window (the response already returns `seedCostCents` and `plantingWindow`, `registry-work-order-planting.ts:1690-1725`).
- Add a `corn_early` grain-handling profile, or make the card fall back to the `corn` profile with a visible "using corn's bands" note.

## Accessibility

- The hybrid comparison is a real table with `th scope="col"` and `th scope="row"`, one row per trait, spoken as "Maturity, early 8 days earlier, full-season 5 days later" rather than two detached numbers.
- The frost strip has a text alternative and a table fallback; color-coded risk always carries a label and a number.
- Units stay explicit: days, GDD °C-days, bu/ac, %, $/bu. The maturity cell never prints a bare `d` for a GDD value.
- The plant dialog keeps keyboard order through field, crop, variety, population and Review; Escape opens the discard guard (`action-dialog.tsx:216-235`), and focus returns to the Field card button.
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
