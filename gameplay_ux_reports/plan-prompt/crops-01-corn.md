# Corn (field) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-01-corn.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; the 2026-12-14 line numbers are retired.

## Verdict

Partially supported, and materially further along than the last audit. The planting path remains the best-covered part: the season wizard shows the catalog window, optimum window, 10 °C gauge and rotation verdict (`season-plan.ts:108-194`), and the corn catalog already carries the windows plus a tasseling water peak that the crop guide never shows (`corn.json:11-70`; `crop-desk.tsx:387-452`). Two previously reported gaps are now narrowly fixed: a settlement ticket with a "Show the math" expander exists (`action-dialog.tsx:1136-1218`; `market-depth.tsx:776-836`), and water at flowering is no longer only a generic moisture chip - the water chip is stage-weighted, corn flowering carries a 1.5 peak, and a pollination risk chip exists (`crop-plan.ts:286-313,419-440`; `water-rights.ts:912-913`). One old claim is now stale: saleable market records are typed, not free-form (`protocol.ts:1163-1196`). Still open: the insurance deadline is explicitly not projected (`season-plan.ts:129-135`) even though the engine knows the final planting day (`work-order-planning.ts:212-248`); no field card has a stage timeline (`crop-desk.tsx:1801-1920`); the spray form names no hives (no pollinator surface in `action-dialog.tsx`); and a bin lot still offers no dry / aerate / sell-now / hold comparison with costs (`storage-desk.tsx:240-367`).

## What the prompt asks for

- A complete, legible corn season loop - plant, tend, harvest, store, sell - with no hidden step.
- Plain-language teaching of the four levers: planting timing, nitrogen, water at flowering and harvest moisture.
- Continuous-corn pressure and the soybean/alfalfa credit shown before a field is committed.
- Every yield loss translated into a named cause with a size and a suggested response.
- Storage as a choice between drying, aerating, selling now and gambling on price and spoilage.
- Stewardship made visible: pollinator-safe spraying, safe bin entry, no nitrogen over-application on wet ground.
- The full surface set: corn guide, field card, planting dialog, nitrogen planner, harvest readiness, grain ticket and lot card, bin/dryer workspace, market desk and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Corn guide with season ribbon and soil likes | no | partial | no | `CropCard` shows name, category, seed rate, maturity and stand life (`crop-desk.tsx:387-452`); the guide list repeats catalog traits (`crop-desk.tsx:1690-1744`) from `cropGuide` (`crop-plan.ts:572-608`). Only produce crops get the richer `ProduceGuideCard`, which returns null for corn (`crop-desk.tsx:286-384`, null at `299`). The catalog's windows reach only the season wizard, and its water peak reaches no surface (`corn.json:11-70`). |
| Field card stage timeline and stress chips | partial | partial | partial | Stress chips `fieldStress` (`crop-plan.ts:73-179`) and risk chips `fieldRisk` (`203-457`) render as static badges (`crop-desk.tsx:1853-1876`); stand/replant card (`field-stand-card.tsx:426+`); harvest readiness (`crop-desk.tsx:2060-2152`). There is no stage timeline - the only timeline is rotation (`crop-desk.tsx:1922-2035`). |
| Planting dialog: window, soil-temp gate, insurance | partial | partial | partial | `cropPlan` shows the window (`season-plan.ts:113-128`), insurance (`129-135`), the 10 °C gauge (`136-152`) and rotation (`163-186`); the wizard renders it (`crop-season-wizard.tsx:63-104`). Varieties and seed cost are placeholders (`season-plan.ts:153-162`). |
| Planting form inputs bounded and defaulted | partial | partial | no | `plant` offers four optional extras (`action-fields.ts:320-321`); `plant_field` bounds population 0.5-1.5 (default 1) and depth 0-12 in (`action-fields.ts:540-564`); variety is free text (`542-545`); no hybrid select or soil-temperature gate in the form. |
| Rotation penalty/credit before commit | partial | partial | no | `rotationHint` (`crop-plan.ts:516-558`) and the field hint (`crop-desk.tsx:1877-1884`); the rotation timeline shows verdict, ×factor, consecutive years, reasons and advice (`crop-desk.tsx:1922-2035`); per-year bushels/dollars and the legume ledger are explicitly not published (`crop-desk.tsx:2027-2031`); the seam is `RotationAcceptanceView` (`protocol.ts:3531-3541`). |
| Nitrogen planner with uptake and leaching | yes | yes | partial | `NitrogenPlanner` (`crop-desk.tsx:1252-1381`): uptake gauge (`1304-1326`), MRTN (`1332-1337`), credits (`1338-1346`), daily flux plus leaching advice (`1347-1360`), N price (`1361-1368`), engine/advisory note (`1369-1373`). |
| Water at flowering visible | partial | partial | partial | The water-stage chip reads `waterBudget.irrigationWindowAdvice` (`crop-plan.ts:419-440`); corn flowering is a 1.5 peak (`water-rights.ts:912-913,957-980`); a pollination risk chip exists (`crop-plan.ts:286-313`). Peak-stage names live only in a `title` (`crop-desk.tsx:192-219`), and the engine's `waterStressKyStage` is never read. |
| Harvest readiness with moisture bands | yes | yes | partial | Panel (`crop-desk.tsx:2060-2152`); logic labels estimate, market, storage and severe bands (`crop-plan.ts:780-936`; the estimate label is pinned by `crop-plan.test.ts:268-276`). `dryingGatePct` is computed (`crop-plan.ts:930-932`) but never rendered; no shrink/drying cost or matched-header check. |
| Pollinator hazard before a flowering spray | partial | partial | no | Engine hive risk (`bees.ts:657-667`) and the spray label warning (`work-order-label-checks.ts:191-219`); Sprayer care shows bloom notices (`sprayer-hygiene-card.tsx:64-71,328-330`); the spray dialog has no pollinator surface (no match in `action-dialog.tsx`). |
| Storage decision: dry, aerate, sell, risk | partial | partial | partial | Structure status (`storage-desk.tsx:97-149`); lot passport (`167-227`); storage hints with drying guidance, wet-holding hours/limit and heating flags (`240-367`); risk table (`811-882`); `StorageLotView` publishes aeration, temperature, grade and mycotoxin (`protocol.ts:1550-1592`). No per-lot option costs. |
| Graded ticket and "how this price was built" | partial | partial | no | Sale wizard settlement ticket and ladder (`grain-sale-wizard.tsx:128-159`), explicitly an estimate (`160-163`); inspection gauges (`market-depth.tsx:376-408`); settlement ticket board (`776-836`); post-commit ticket with "Show the math" (`action-dialog.tsx:1136-1218`); persisted receipts carry only the posted net (`market-depth.tsx:851-855`). |
| Named cause for every yield loss | partial | partial | no | `lossExplanations` echoes alerts (`crop-plan.ts:950-974`; rendered `crop-desk.tsx:2154-2188`); field-performance attribution (`crop-desk.tsx:1383-1547`; `harvest-attribution.ts:239-289`) says it is not a final loss number (`crop-desk.tsx:1400-1401`); the journal does not consume it (`journal-panel.tsx:183-230`). |
| Empty states with a next step | partial | partial | no | Generic record empties (`field-desk.tsx:1465-1468`; `crop-desk.tsx:2253-2256`); no corn-specific empty state or plant-a-field walkthrough. |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- **The corn guide is a catalog line, not a season guide.** `CropCard` (`crop-desk.tsx:387-452`) and the guide list (`1690-1744`) show name, category, seed rate, maturity and stand life through `cropGuide` (`crop-plan.ts:572-608`). The catalog already carries the planting window (Apr 15 - Jun 5), optimum (Apr 25 - May 20), harvest window (Sep 20 - Nov 10) and `water_sensitivity_peak: tasseling (R1)` (`corn.json:11-70`), and `plantingWindows` exists (`crop-plan.ts:642-655`) but only the season wizard calls it (`season-plan.ts:108-128`). Only produce crops get a richer card; `ProduceGuideCard` returns null for corn (`crop-desk.tsx:299`).
- **The planting deal is incomplete.** The wizard shows window, optimum, 10 °C and rotation (`season-plan.ts:108-194`), but the insurance deadline is a muted "not published to this view" (`129-135`) even though the engine computes the final-planting day (`work-order-planning.ts:212-248`) and the planting order warns `past_final_planting:...:uninsured` (`registry-work-order-planting.ts:395-402`). Varieties and seed cost are placeholders (`season-plan.ts:153-162`); variety is a free-text optional field (`action-fields.ts:542-545`); planter depth is labelled in inches (`558-563`), while the till catalog declares `depthCm` (`action-catalog.ts:177`).
- **Continuous-corn pressure is a verdict, not a comparison.** `rotationHint` (`crop-plan.ts:516-558`) gives a note, and the rotation timeline (`crop-desk.tsx:1922-2035`) adds ×factor, consecutive years, interval, reasons and advice - but not the penalty in bushels or dollars, which it says itself (`2027-2031`). `RotationAcceptanceView` carries `penaltyFactor`, `consecutiveYears`, `requiredIntervalYears` and reasons (`protocol.ts:3531-3541`) but no per-year money. The nitrogen planner does show legume lb/ac (`crop-desk.tsx:1259-1268`), yet that ledger is not joined to the rotation decision.
- **Water at flowering is a chip, not a stage plan.** The stage-weighted chip is real (`crop-plan.ts:419-440`) and corn flowering carries 1.5 (`water-rights.ts:912-913`), but peak-stage names live only in a `title` tooltip (`crop-desk.tsx:192-219`), and nothing frames a shortfall at flowering as a named loss or an irrigation timing suggestion. The engine publishes `waterStressKyStage`, `floweringHotDays` and `predictedFloweringDay` (`observe.ts:1244-1255`; serialized `observe-views.ts:3850-3861`), and the frontend reads none of them.
- **Pollinator adjacency never reaches the decision.** The engine computes hive risk (`bees.ts:657-667`) and emits `POLLINATOR_ADJACENCY:...apiary_contracts=...` from the spray label check (`work-order-label-checks.ts:191-219`); Sprayer care shows bloom notices (`sprayer-hygiene-card.tsx:64-71,328-330`); the spray dialog has no hive, field or distance surface (no pollinator match in `action-dialog.tsx`).
- **Storage is a status board, not a decision.** The hints show drying guidance, wet-holding hours/limit and heating flags (`storage-desk.tsx:240-367`), the passport (`167-227`) and a risk table (`811-882`); `StorageLotView` has aeration, temperature, humidity, grade, loss and mycotoxin (`protocol.ts:1550-1592`). But no lot card puts dry / aerate / sell now at a discount / hold side by side with costs, and the crop-desk bin strip (`crop-plan.ts:976-1010`; rendered `crop-desk.tsx:2190-2232`) ignores the published temperature and aeration.
- **The market ticket is closer but not settled.** The sale wizard now shows an itemized `SettlementTicket` and a price ladder (`grain-sale-wizard.tsx:128-159`) but still labels it estimate-only (`160-163`). The inspection panel shows test weight, dockage and mycotoxin (`market-depth.tsx:376-408`), yet the sale estimate does not consume test weight, protein, mycotoxin or cracked grain even though `SaleableLotView` carries them (`sale-estimate.ts:45-121`; `protocol.ts:1163-1196`). Post-commit receipts cannot reconcile line items because only the posted net is persisted (`market-depth.tsx:851-855`).
- **Yield-loss causes are field-level estimates, not event entries.** `lossExplanations` only echoes alert text that mentions the field (`crop-plan.ts:950-974`; rendered `crop-desk.tsx:2154-2188`). The new field-performance card links harvest lots and loss factors (`crop-desk.tsx:1383-1547`; `harvest-attribution.ts:239-289`), but it says it is not a final loss number (`1400-1401`), a loss with no linked factor still has no cause, and the journal renders engine lines only (`journal-panel.tsx:183-230`).
- **No corn-specific empty state.** The only empties are generic record lists (`field-desk.tsx:1465-1468`; `crop-desk.tsx:2253-2256`); there is no "No corn on the farm yet" walkthrough.
- **(new) Chips do not expand.** `StressChipView` is a static span (`crop-desk.tsx:173-181`) and `RiskChipView` puts the only detail in an HTML `title` (`192-219`), so keyboard and touch users cannot read the "why" the prompt asks each chip to reveal.
- **(new) The corn card's Plant button can disable silently.** `CropCard` disables the button when the action is unavailable (`crop-desk.tsx:419-428`) but shows no reason or next step on the card.
- **(new) Harvest readiness leaves published values unused.** `dryingGatePct` is returned (`crop-plan.ts:930-932`) but no surface renders it; the panel (`crop-desk.tsx:2060-2152`) has no shrink/drying cost preview and no matched-header check, though the harvest tool prices header mismatch (`field-work.ts:651`) and the catalog publishes corn drying fee and shrink bands (`grain-handling.json:16-17`).
- **(new) No lot or variety picker is possible yet.** The variety table exists (`crop-desk.tsx:1085-1188`) but its own note says a lot picker and variety performance are not published because seed and harvest lots carry no crop or variety binding (`1181-1185`).
- **(new) The AI cockpit has no corn job card.** `JobList` is a generic job list (`ai/job-list.tsx:26-71`) and `DecisionTracePanel` groups tool calls by round (`decision-trace-panel.tsx:190-260`); neither names a crop, stand stage, stress chip or predicted harvest window.
- **(new) The field card ignores the engine's flowering and frost fields.** `fieldStress` covers rain, crust, access, GDD, soil temperature, soil water, compaction, tillage and stage (`crop-plan.ts:73-179`); `fieldRisk` covers pest, resistance, pollination, weed, carryover, wildlife, residue, amendments, soil water, water stage and water gate (`203-457`). `frostDamagePct`, `floweringHotDays`, `predictedFloweringDay` and `waterStressKyStage` are typed on the field observation (`observe.ts:1244-1255`) and serialized (`observe-views.ts:3850-3861`), but the frontend only reads heat danger for herds (`entity-choices.ts:93-107`), not fields.
- **(new) The sale estimate omits quality fields the lot already publishes, and the settled receipt cannot show its lines.** `estimateSale` lists grade, standing, moisture, dockage, bin mixing and haircut (`sale-estimate.ts:45-121`), but not test weight, protein, mycotoxin or cracked grain from `protocol.ts:1179-1185`; the persisted receipt stores only the net (`market-depth.tsx:851-855`).

## Proposed UX

- **Corn guide as one hero card:** a season ribbon built from the catalog planting, optimum and harvest windows; "likes / struggles with" chips from water sensitivity (tasseling), storage sensitivity and soil traits; a three-year rotation strip with the penalty or credit; and a "What can go wrong" list that opens scouting. One card, one scroll.
- **Field card:** a stage timeline (planted → emergence → vegetative → flowering → grain fill → mature), the stand count already in `FieldStandCard`, and a chip row for water, nitrogen, heat, frost and disease. Each chip expands to a text "why" card with stage, cause and mitigation - reachable by keyboard and touch, not a `title`.
- **Planting dialog:** hybrid comparison from `varietyCatalog`, population bounded to the hybrid range with a recommended default, depth in cm (or an explicit unit toggle), the 10 °C gauge, trafficability, the cost breakdown with cash after, and the insurance final-planting marker on the ribbon. If a value is not projected, say `not published` rather than omit it.
- **Rotation compare:** corn-after-corn versus corn-after-soybean/alfalfa with the penalty or credit in both ×factor and bushels/dollars when published, plus the legume N credit the nitrogen planner already knows.
- **Harvest readiness:** moisture gauge against market and safe-storage bands, severe warning, drydown estimate, matched-header check, and expected shrink plus drying cost from the handling profile before the combine is booked.
- **Bin workspace:** each lot as a card with moisture, temperature, days held, aeration, spoilage risk and a four-way choice - dry, aerate, sell now at the quoted discount, hold - each with its cost and risk.
- **Grain ticket:** grade, test weight, moisture, dockage, protein/mycotoxin when published, and a "how this price was built" expander with every term unit-labelled. The settled receipt must reconcile to the preview or name which lines the engine does not persist.
- **Primary flow:** idle field → guide → plant (window + gate + insurance) → stage and stress cards → harvest readiness → bin decision → ticket → sale.

## Data and server needs

- **Insurance marker.** The engine has the final-planting day (`work-order-planning.ts:212-248`) and the uninsured warning (`registry-work-order-planting.ts:395-402`), but the crop view says it is not published (`season-plan.ts:129-135`). Project the day and the past-final flag.
- **Rotation money and credit.** `RotationAcceptanceView` (`protocol.ts:3531-3541`) has the verdict but not per-year penalty in bushels/dollars; the nitrogen planner has the legume credit (`crop-desk.tsx:1259-1268,892-894`). Join both into the rotation projection.
- **Flowering water.** Stage weights already exist (`water-rights.ts:912-913,957-980`) and are read (`crop-plan.ts:419-440`), and `waterStressKyStage` / `floweringHotDays` / `predictedFloweringDay` are on the field observation (`observe.ts:1244-1255`). Surface them as text so the card can say "flowering peak, water short" instead of a tooltip.
- **Pollinator adjacency.** The engine warning already carries apiary contract ids (`work-order-label-checks.ts:191-219`). Surface hives, field and distance in the spray preview; no new engine field is needed for a first version.
- **Storage decision fields.** `StorageLotView` (`protocol.ts:1550-1592`) already has aeration (`ventilationOn`), holding temperature/RH, wet hours/limit, storage loss, grade, mycotoxin and heating. Add drying cost and the current sale discount per lot; the dryer batch queue is still not persisted (`equipment-desk.tsx:2699-2701`).
- **Graded ticket.** `SaleableLotView` (`protocol.ts:1163-1196`) is typed with grade, test weight, dockage, moisture discount, protein and mycotoxin. Make `estimateSale` (`sale-estimate.ts:45-121`) consume them, and either persist the settlement line items or label the receipt net-only (`market-depth.tsx:851-855`).
- **Harvest attribution to the journal.** `attributeLosses` (`harvest-attribution.ts:239-289`) already produces field rows; the journal shows engine lines only (`journal-panel.tsx:183-230`). Add a journal line per attributed loss with cause, magnitude and suggested response.
- **Handling bands for the harvest panel.** Corn publishes drying fee and shrink per point (`grain-handling.json:16-17`), but `CropHandlingProfile` drops them (`crop-plan.ts:663-763`). Project them - and `dryingGatePct` - so the pre-harvest preview can price wet grain.

## Accessibility

- Full keyboard path for plant → tend → harvest → store → sell, with visible focus on every card and dialog.
- Each dialog opens focused on its first field, traps focus, closes on Escape with a discard guard and returns focus to the field card.
- Chip detail must be real text, not an HTML `title` (`crop-desk.tsx:198`); a chip should be a button with `aria-expanded` or a details row.
- A disabled Plant button needs a visible reason and an accessible description (`crop-desk.tsx:419-428`).
- Units are always labelled (bu/ac, lb/ac, °C, mm, %, $/bu, acres); planter depth is labelled inches today (`action-fields.ts:558-563`) and needs cm or an explicit unit toggle - no display-unit setting exists in the frontend yet.
- Stress chips pair colour with icon and text; grade and moisture never rely on colour alone.
- The stage timeline and season ribbon honour reduced motion; no essential information is carried only by animation.
- Numbers use grouped thousands and a consistent cents format; every price shows its unit.
- Plain-language mode replaces agronomic jargon with a short definition on first use.
- At 360 px the field card, planting dialog and bin workspace stack in one column with no horizontal overflow; steppers meet 44 px; the stage timeline scrolls as a labelled region.
- Axe reports no serious or critical violations with the planting dialog and grain ticket open; "Plant", "Harvest" and "Sell" match their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student can read a field tile (crop, stage, acres) and knows a crop season has planting, growing and harvest windows.
- **Likely misconception:** rain equals enough water. The model tracks soil moisture, so a wet week can still leave the profile short at flowering; the field environment board already separates soil water from season rain (`field-desk.tsx:1233-1284`), and the corn card must keep them separate too.
- **First success:** plant one field with the window ribbon and the 10 °C gate visible, then watch the stage advance after a phase.
- **Teaching order:** field selection, planting window and soil temperature, nitrogen basics, harvest moisture, storage and sale.
- **Safe practice:** a starter field or practice mode makes the first planting low-stakes, and the corn guide stays one click from the field card.

## Usability risks

- **Reading the moisture band as a target** - prevention: label it as a range with text ("13-15% safe storage, 15-20% market"); recovery: the harvest panel explains the trade-off before the combine is booked.
- **Committing a field without seeing the rotation penalty** - prevention: the rotation hint sits beside the picker; recovery: the preview shows the penalty in bushels and dollars and can be cancelled.
- **Losing the planting form after a rejection** - prevention: validate inline; recovery: keep every value and link the error to the field.
- **Trusting a yield band as settled** - prevention: every projection is marked "estimate" and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **A moisture or price with no unit** - prevention: every gauge and ticket value carries its unit and the band it sits in; recovery: the price expander shows each term with its unit.
- **Spraying beside hives without noticing** - prevention: the bee-hazard line appears in the spray preview; recovery: the field and hive list links from the warning.
- **A chip whose reason is unreachable on touch or keyboard** - prevention: expandable text with a focus target; recovery: a details row that lists the same detail.
- **A disabled Plant button with no explanation** - prevention: show the reason and the enabling action beside it; recovery: the action dialog's blocked-state copy.

## Emotional experience and pacing

- **Before:** curiosity and ownership - "which field fits corn?".
- **During:** focus, with a little tension at the planting window and at tassel weather.
- **After:** relief and pride at harvest; honesty, not shame, when the yield falls short.
- **Peak and ending:** the combine bringing in a graded lot is the peak; the market ticket is the ending. Both should feel earned and legible. Remove the spreadsheet numbness of a wall of unlabeled badges.

## Juice and feedback moments

- **Planting confirm** (level 2): the seed glyph travels to the field, the stage chip crossfades and cash rolls; reduced motion: instant tile flash with the result strip; sound: opt-in dry papery click.
- **Stress chip expands** (level 1): a short why card with stage, cause and mitigation; reduced motion: same; sound: none.
- **Harvest** (level 3): the yield counts to the exact value, the bin fills and the moisture gauge settles; reduced motion: final values with a highlight; sound: opt-in rustle.
- **Badly stored lot** (level 2): the spoilage clock advances in warm amber, not alarm red; reduced motion: static clock; sound: none.

## Open questions

- What is the smallest starter field that makes the first planting meaningful without overwhelming a new student?
- Should the corn guide open automatically on first visit, or wait until the player asks?
- Which yield-loss cause is most common in a student's first season, and is it the one the UI explains best?
- Does the student read "peak window" as a stage hint, or does it need the stage name spelled out?

## Acceptance criteria

- [ ] A student can go from empty field to sold corn without reading JSON or a tool name.
- [ ] The planting dialog shows the window position, soil-temperature gate and insurance deadline (or an honest `not published`) before the player commits.
- [ ] Every yield-loss event has a named cause, a magnitude and a suggested response in the journal.
- [ ] The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked.
- [ ] A badly stored lot visibly loses value, and the bin card explains why.
- [ ] Every sale channel shows the same graded settlement the player actually receives, and no caller-supplied price path exists in the UI.
- [ ] A rejected or unsellable lot has a defined next action and never turns into unexplained cash.
- [ ] A flowering spray beside hives shows the hazard before the player confirms.
- [ ] Replaying the same season reproduces the same rotation penalty and the same storage outcome for the same choices.
- [ ] No raw tool name, lot id or JSON appears on the field card or the grain ticket; ids live only in hover titles.
- [ ] The planting inputs are bounded, unit-labelled and defaulted, and the soil-temperature gate is shown before Confirm.
- [ ] Every number on the harvest panel and market desk is unit-labelled, and every projection is marked as an estimate.
- [ ] Planting and selling each end in an in-dialog receipt, not a toast.
- [ ] A 360 px render of the planting dialog has no horizontal overflow, and axe reports no serious or critical violations.
- [ ] The corn guide shows the catalog planting, optimum and harvest windows and the tasseling water peak.
- [ ] Stress and risk chip details are reachable by keyboard and touch, not only through `title`.
- [ ] A disabled Plant button states its reason.
- [ ] The sale ticket lists test weight, dockage and each price term, and the settled receipt reconciles to it or names what is not published.

## Core dependencies (out of scope)

- The physiological yield model, weather generation, disease pressure and nutrient uptake curves that decide the actual bushels.
- The market price simulation and the scoring formula that converts a season into a FarmBench score.
- Catalog data for varieties, machine capacities and grain-handling profiles.
- Cross-year save semantics needed by any crop whose harvest crosses the season boundary.
