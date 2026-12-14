# Hill quarter 160 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-03-hill-quarter-160.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the parcel catalog has the C-soil quarter at a lower price, the crop desk shows pH, nutrient gauges and amendment records, and lime, amendment, cover and tile actions exist, but there is no parcel card, no ranked improvement planner, no erosion card or repair flow, and no payback comparison.

## What the prompt asks for

- Make the weaker soil legible: C-class ground with compaction, stone and erosion exposure in plain terms.
- Show the improvement path: lime for pH, amendments for organic matter, cover crops and drainage for structure.
- Let the player see whether the investment pays or the ground stays poor.
- Keep the economics honest: a lower rent band for C soil, a lower price and real improvement costs.
- Make erosion and runoff consequences visible near slopes and water.
- Guided Farm: a hill-quarter parcel card with `C soil` and `Erosion risk` chips, a `Soil improvement plan` suggestion, lime/amendment/tile cards, and an erosion alert after heavy rain.
- Manual: `More tools` -> `Land`, `Nutrients`, `Water`, field drawer tabs, and spreader/amendment forms.
- AI cockpit: a land-improvement view with soil trends, amendments and the model's payback reasoning.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card with `C soil`, price, rent band, erosion exposure | no | no | no | Catalog has `hill_quarter_160`, soil `C`, $3,400/ac (`catalog/data/parcels.json:36-45`); the parcel projection drops soil class and features (`land-plan.ts:139-164`); the table shows rent but no band explanation (`land-desk.tsx:373-437`) |
| Soil-limits panel with a consequence per limit | partial | partial | no | Crop desk shows nutrient gauges and pH with a target (`crop-desk.tsx:360-420`); field hints cover moisture, nutrients and pests but not compaction, stone or organic matter (`field-desk.tsx:80-96`); organic matter exists in the engine (`agronomy.ts:1467`) |
| Ranked improvement planner with cost, effect and lag | no | no | no | Lime and amendment actions are curated (`action-catalog.ts:172-186`) but open a generic form (`action-dialog.tsx:133-211`); no ranking, expected effect or lag |
| Cover crop with window and nitrogen credit | partial | partial | no | Plant action is generic; no cover-specific window or credit preview |
| Erosion card and actionable alert after heavy rain | no | no | partial | Engine posts erosion alerts (`observe-alerts.ts:1167-1186`) and a `get_erosion_status` tool exists; no erosion surface in the dashboard |
| History tab with cover and amendment notes | partial | partial | no | Crop history shows crop, year and yield (`crop-desk.tsx:987-1041`); no cover or amendment note |
| Auction row with C-soil multiplier in words | no | no | no | Auction table has no soil class or multiplier (`land-desk.tsx:563-624`) |
| Purchase and sale quotes | no | partial | no | `buy_land` not curated (`action-catalog.ts:829-841`); sale preview is the generic dry-run (`action-dialog.tsx:241-330`) |
| Season-end improvement spend versus yield and value | partial | partial | no | Season recap lists money rows (`season-recap.tsx:86-120`); no spend-versus-gain comparison |
| Specific refusals with a next step | partial | partial | no | Disabled actions carry a reason in their title (`land-desk.tsx:650-663`); no lime-spreader or rocky-ground guidance in `language.ts` (`language.ts:3-38`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The C-soil identity is dropped before the UI: the catalog has `soil_class: "C"` and the $3,400/ac price (`parcels.json:36-45`), but `ParcelRow` keeps only acres, tenure, rent, owner and expiry (`land-plan.ts:8-15`), so no card can say `C soil` or explain the lower rent band.
- No soil-limits panel: the crop desk shows pH and N/P/K (`crop-desk.tsx:360-420`) but not organic matter, compaction, stone depth or infiltration with a consequence sentence, and the field hints deliberately stop at moisture, nutrients and pests (`field-desk.tsx:80-96`).
- Stone is invisible until it hurts: the engine carries `stoneLoad` into harvest damage and dockage (`crop-completion-harvest.ts:268-311, 690-709`) and the observation exposes it (`observability.ts:642`), but no screen warns before the planter or the combine meets it.
- No improvement planner: lime and amendment are flat buttons in a long action list (`action-catalog.ts:172-186`), with no cost, expected effect, lag or ranking by limiting factor.
- No erosion surface: the engine raises an erosion alert and names `get_erosion_status` (`observe-alerts.ts:1167-1186`), but the Alerts tab is a text list (`journal-panel.tsx:346-362`) and no card shows slope, ground cover, expected soil loss or a repair action.
- History has no cover or amendment note (`crop-desk.tsx:987-1041`), so the long improvement arc has no memory.
- No payback view: the season recap has money rows (`season-recap.tsx:86-120`) but never lines up improvement spend against yield and value change.
- Auction and purchase surfaces do not explain why weaker soil is cheaper (`land-desk.tsx:563-624`; `action-catalog.ts:829-841`).
- Refusals are generic: the lime work order needs a spreader with a lime kit (`field-work.ts:612`) and `language.ts` has no sentence for a missing machine or rocky ground (`language.ts:3-38`).
- No stone-picking work order is registered, so the prompt's rocky-planter recovery has no action to offer.

## Proposed UX

- **Hill-quarter parcel card**: `Hill quarter · 160 ac · C soil (weaker) · Erosion risk · $3,400/ac · Rent band: low`, with a one-line `Lower rent because the soil is thinner` and a `Soil quality` bar that is honest about being an estimate.
- **Soil-limits panel** (field drawer Soil tab): rows `pH 5.6 - low; lime raises it slowly`, `Organic matter 1.8% - low; compost and cover build it`, `Compaction high - roots stall, more runoff`, `Stone moderate - planter and harvester risk`, `Infiltration slow - water runs off the slope`, each with a number, a word and a consequence.
- **Improvement planner**: ranked rows `Lime 2 t/ac -> pH +0.6 after ~2 seasons · $4,800`, `Compost 8 t/ac -> organic matter +0.3% · $6,200`, `Cover crop mix -> cover + N credit · $1,100`, `Tile 20 ac -> wet corner drains · $14,000`, with `Why first` explaining the limiting factor and a `Plan` button that prefills the action.
- **Erosion card**: slope, ground cover, next heavy rain and `Expected loss 12 t/acre on the north slope`, with `Plant cover` and `Terrace` actions and a plain explanation of what the loss costs.
- **History tab**: last four seasons with crop, yield and a note `cover: rye · lime 2 t` so improvement and outcome sit together.
- **Auction row**: `Hill quarter · 160 ac · C soil · reserve $3,400/ac · C-soil rent multiplier lower` and the erosion exposure note.
- **Purchase and sale quotes**: price, closing costs, down payment, mortgage; on sale the lien, net cash, capital gain, plus `Improvements $26,000 · yield gain x%` in the summary.
- **Season-end payback**: `Improvement spend $26,000 · yield +14 bu/ac · value change +$32,000 · net +$18,400` with a `worth it / not yet` word, not a score.
- **Primary flow**: inspect the parcel and limits -> planner ranks the worst limit -> apply one improvement -> watch the lag and the bar -> compare spend with gain -> buy, lease another season, or let it go.
- **AI cockpit**: improvement rows (`Day | Field | Limit | Action | Cost | Expected | Reason`) with the model's payback reasoning and no optimism.

## Data and server needs

- Project parcel `soil_class`, `features`, price and rent band (`catalog/data/parcels.json:36-45`) into the land desk; `ParcelRow` currently drops soil class (`land-plan.ts:8-15`).
- Add a soil-limits projection per field: pH, organic matter, compaction, stone load, infiltration and their consequences; organic matter and stone already exist in the engine (`agronomy.ts:1467`; `observability.ts:642`).
- Expose the erosion state per field: slope, cover, expected loss, alert id and repair tools (`observe-alerts.ts:1167-1186`; `observe-views.ts:2974`).
- Provide amendment effect and lag data from the engine's amendment model rather than hard-coding planner rows.
- Project the C-soil rent multiplier and auction reserve explanation.
- Add a season improvement ledger (spend, acres, yield change, value change) to the season recap.
- Add plain-language codes and next steps for missing lime spreader, rocky planter refusal and unavailable tile crew (`language.ts:3-38`).

## Accessibility

- Soil class is `C` plus a word, and every soil bar carries a number and the consequence sentence.
- Risk chips use text as well as colour; `Erosion risk` is never a red triangle alone.
- The improvement planner is a keyboard-navigable table with cost and effect columns and a caption.
- Units follow the setting (`t/ac` or `t/ha`, `mm`, `kg/ha`), and every money value shows cents.
- Reduced motion keeps the erosion overlay static and reveals the number instantly.

## Player mental model and learnability

- **Prerequisites:** the student knows soil quality varies and that amendments, lime and cover crops can change it over time.
- **Likely misconception:** cheap land is a bargain. The parcel card must pair the low price with the low rent band and the costly limits - compaction, stone, low pH, erosion.
- **First success:** read the soil-limits panel, pick the worst limit and see a planned improvement with its cost and lag.
- **Teaching order:** read the limits -> rank the fixes -> apply one -> watch the lag -> compare spend with gain.
- **Safe practice:** the improvement planner prices every option before the player spends, and the erosion card is inspectable without working the slope.

## Usability risks

- **Spending on the wrong limit** - prevention: the planner ranks options with cost, expected effect and time to effect; recovery: the season summary compares improvement spend with yield and value change.
- **Working the slope wet** - prevention: the erosion card warns and the field refuses high-risk work; recovery: it offers the next window and a cover-crop or terrace action.
- **Expecting rock to vanish** - prevention: stone is shown as a limit with its harvest cost; recovery: the planter refusal explains and offers a work order or another field - but no stone-picking work order exists yet.
- **Trust risk: lime's effect looks immediate** - prevention: the lag is shown on the planned row and the bar is marked pending; recovery: the history tab shows the application and the later change.

## Emotional experience and pacing

- **Before:** contrarian curiosity - everyone else walked away.
- **During:** methodical diagnosis and a long improvement arc.
- **After:** justified pride if the ground responds, or a clean lesson in payback if it does not.
- **Peak and ending:** the first soil bar moving after the lag is the peak; the season-end spend-versus-gain comparison is the ending. Remove the feeling of pouring money into dirt.

## Juice and feedback moments

- **Soil bar moves after lag** (level 3, milestone): one bar crosses its band and the consequence sentence updates; reduced motion: instant value and word; sound: none.
- **Erosion alert** (level 2): the slope card shows the topsoil loss and a repair action; reduced motion: static card; sound: none.
- **Improvement planner ranked** (level 1): cost and effect columns reorder as limits change; reduced motion: same; sound: none.

## Open questions

- Should the quarter's improvement payback be judged over one season or several?
- Which limit should the first plan target by default, and should the game ever choose for the player?
- Is erosion loss best shown in tons, dollars or future yield?
- Does a stone-picking work order belong in this feature or in machinery?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can name the quarter's main soil limits and the cheapest way to address one.
- [ ] Improvement options show cost, expected effect and lag before spending.
- [ ] Erosion exposure is visible and produces an actionable alert after heavy rain.
- [ ] Soil, crop history and zones persist across seasons.
- [ ] Lower soil class is explained in rent and value, not just a letter.
- [ ] Buy, sell and improvement costs settle exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The parcel catalog values, soil simulation, erosion and runoff models, amendment effects, drainage and NAV are engine-owned (`agronomy.ts:1467-1556`; `agronomy-field-weather.ts:160-203`).
- The C-soil rent multiplier and auction reserve are engine rules.
- Whether stone, compaction and slope can all be improved, and by how much, is engine design.
- A stone-picking work order and crop rotation credits are engine agronomy.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The C-soil identity is dropped before the UI: the catalog has `soil_class: "C"` and the $3,400/ac price (`parcels.json:36-45`), but `ParcelRow` keeps only acres, tenure, rent, owner and expiry (`land-plan.ts:8-15`), so no card can say `C soil` or explain the lower rent band. - still open
  - No soil-limits panel: the crop desk shows pH and N/P/K (`crop-desk.tsx:360-420`) but not organic matter, compaction, stone depth or infiltration with a consequence sentence, and the field hints deliberately stop at moisture, nutrients and pests (`field-desk.tsx:80-96`). - still open
  - Stone is invisible until it hurts: the engine carries `stoneLoad` into harvest damage and dockage (`crop-completion-harvest.ts:268-311, 690-709`) and the observation exposes it (`observability.ts:642`), but no screen warns before the planter or the combine meets it. - still open
  - No improvement planner: lime and amendment are flat buttons in a long action list (`action-catalog.ts:172-186`), with no cost, expected effect, lag or ranking by limiting factor. - still open
  - No erosion surface: the engine raises an erosion alert and names `get_erosion_status` (`observe-alerts.ts:1167-1186`), but the Alerts tab is a text list (`journal-panel.tsx:346-362`) and no card shows slope, ground cover, expected soil loss or a repair action. - still open
  - History has no cover or amendment note (`crop-desk.tsx:987-1041`), so the long improvement arc has no memory. - still open
  - No payback view: the season recap has money rows (`season-recap.tsx:86-120`) but never lines up improvement spend against yield and value change. - still open
  - Auction and purchase surfaces do not explain why weaker soil is cheaper (`land-desk.tsx:563-624`; `action-catalog.ts:829-841`). - still open
  - Refusals are generic: the lime work order needs a spreader with a lime kit (`field-work.ts:612`) and `language.ts` has no sentence for a missing machine or rocky ground (`language.ts:3-38`). - still open
  - No stone-picking work order is registered, so the prompt's rocky-planter recovery has no action to offer. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
