# Hill quarter 160 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-03-hill-quarter-160.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Lime card already turns pH into a verdict, an engine recommendation, an estimated pH change and a spreader prefill, the Field desk surfaces compaction, stone survey and zones, and stone picking, lime and amendments are catalog actions; but there is no soil-limits panel with consequence sentences, no ranked improvement planner with cost, effect and lag, no erosion card or overlay even though the engine computes slope, cover, runoff and soil loss, and the C-soil rent band is never explained in words.

## What the prompt asks for

- Make weaker soil legible: C-class ground with compaction, stone and erosion exposure in plain terms.
- Show the improvement path: lime for pH, amendments for organic matter, cover crops and drainage for structure.
- Let the player see whether the investment pays or the ground stays poor.
- Keep the economics honest: a lower rent band for C soil, a lower price, and real improvement costs.
- Make erosion and runoff consequences visible near slopes and water.
- Guided Farm: hill-quarter parcel card with `C soil` and `Erosion risk` chips, a `Soil improvement plan` suggestion, lime/amendment/tile cards in the field drawer, an erosion alert after heavy rain.
- Manual: `Land`, `Nutrients` and `Water` tools, field drawer tabs, spreader and amendment forms.
- AI cockpit: a land-improvement view with soil trends, amendments and the model's reasoning about payback.
- Core loop: inspect -> diagnose -> improve -> watch the lag -> compare spend with gain and decide.
- Controls: lime rate bounded in `t/ac` defaulted from the soil test with the cost and expected pH change shown; amendment product and acres with a live cost per acre; cover mix picker with the window end; parcel and spreader pickers over ids.
- Screens: parcel card, soil-limits panel, improvement planner, erosion card, history tab, auction row, purchase and sale quotes.
- Feedback: before improving cost, expected change, lag and effect on the next crop; after improving the bar moves and a journal line posts; erosion events name topsoil lost; season end compares spend with yield and value.
- Failure: no spreader (offer a contractor), too rocky (offer stone picking or another field), not enough cash (show the gap and a cheaper option), erosion too high today (offer the next window).

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card with `C soil`, rent band, erosion exposure | partial | partial | no | Land desk parcel table shows soil class, tenure and rent/acre (`land-desk.tsx:368-450`, `land-plan.ts:142-168`); no band explanation and no erosion exposure; the map has no parcel layer (`farm-board.tsx:481-523`) |
| Soil-limits panel with values, bands and consequences | partial | partial | no | pH verdict and band (`lime-card.tsx:128-145`), compaction chip and stone survey read from the field observation (`crop-plan.ts:149-157`, `field-ops-plan.ts:32-60`, published at `observe-views.ts:3201-3210`, `:3441-3495`); organic matter, infiltration and stone-depth bars have no panel |
| Ranked improvement planner with cost, effect and lag | partial | partial | no | The Lime card ranks the most acidic field and prefills the spreader with an estimated pH delta (`lime-card.tsx:206-359`); no ranking across lime, compost, cover and tile, and no lag |
| Lime rate bounded and defaulted from the soil test | partial | partial | no | `apply_lime` is a catalog action (`action-catalog.ts:332-337`); the rate bounds come from the action schema, not from a soil-test recommendation in the UI |
| Amendment product and acres with live cost | partial | partial | no | `apply_soil_amendment` exists as a tool; the form is the generic action form, with no live per-acre cost |
| Cover-crop mix and window | partial | partial | no | `plant_cover` style actions exist; no saved mix picker and no window end shown in a card |
| Erosion card / overlay after heavy rain | no | no | no | The engine computes slope, cover, runoff P/K and soil loss in `get_erosion_status` (`observability.ts:2525-2557`) and stores `erosionLossKgHa` (`:678`); no component reads it |
| Stone as a limit with a work order | yes | partial | no | Stone picking action (`action-catalog.ts:176-184`), stone survey in `field-ops-plan.ts:32-60` |
| History tab with crops and amendments | partial | partial | no | Crop history rows in the crop desk (`crop-plan.ts:1018-1090`, `crop-desk.tsx:1583`); no amendment notes |
| Auction row and purchase/sale quotes | partial | partial | no | Auction table with opening bid and reserve (`land-desk.tsx:573-632`); no quote card |
| AI land-improvement view with payback reasoning | no | no | partial | `decision-trace.ts:60-110` groups `apply_lime`, `apply_soil_amendment` and `soil_test` under crops but shows tool names and codes only |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The soil story is scattered: a compaction chip in the crop plan, a stone survey in the field-ops plan, pH on the Lime card - with no single panel that ranks the limits.
- The Lime card is the only improvement advisor, and it ranks by pH alone (`lime-card.tsx:227-240`, `:359`); compost, cover and tile have no cost/effect/lag comparison.
- The expected pH change is labelled `est.` (`lime-card.tsx:347-359`), which is right, but the lag ("pH +0.2 expected in 3 phases") is not stated with it.
- Erosion is computed and never shown: slope, cover, runoff and soil loss exist in the engine (`observability.ts:2525-2557`) and there is no card, alert or overlay.
- An untested soil value can read as a healthy zero because the panel that would say `not tested` does not exist; the lime card only says `No field reports soil pH yet` (`lime-card.tsx:133-135`).
- The C-soil rent band is a number in the parcel table with no words explaining why it is lower (`land-desk.tsx:368-450`).
- No improvement receipt; the generic settlement receipt shows costs but not the planned soil change or lag.
- The season summary does not compare improvement spend with yield or value change.

## Proposed UX

- **Hill-quarter parcel card:** `Hill quarter · 160 ac`, chips `C · fair` and `Erosion risk`, `Rent band: low - weaker soil rents for less`, market value, tenure, and a `Soil improvement plan` suggestion when a limit is high.
- **Soil-limits panel (Field desk):** five rows - pH, organic matter, compaction, stone depth, infiltration - each a bar with the value, a band word and one consequence sentence (`Compaction - roots stall, more runoff`); an unmeasured row says `not tested` with a lab action, never zero.
- **Improvement planner:** ranked rows for lime, compost, cover crop and tile with `Cost $X · Expected +Y (est.) · Effect in N phases`; selecting a row opens the matching action prefilled, and the lag is part of the row, not a footnote.
- **Lime form:** rate in `t/ac` bounded by the engine range, defaulted from the soil test, with cost and `pH +0.2 (est.)` shown before `Apply`.
- **Erosion card:** slope, ground cover, next heavy rain, a risk line with expected soil loss in `t/ac`, and actions `Plant cover`, `Terrace`, `Wait for the window`; an erosion alert after heavy rain names the slope and acres.
- **Cover-crop picker:** saved mixes plus the planting window as a date range with the window end, and the nitrogen credit labelled `est.`.
- **Improvement receipt:** cost, planned soil change, lag (`pH +0.2 expected in 3 phases`) and `Do another`; the season summary shows the settled change.
- **Primary flow:** inspect the parcel -> read the limits -> rank the fixes -> apply one -> watch the lag -> compare spend with gain -> buy, lease again or let it go.

## Data and server needs

- A field soil-limits slice that carries pH, organic matter, compaction, stone depth and infiltration together with their bands, plus `not tested` states - most values already exist in the field observation (`observe-views.ts:3201-3210`, `:3441-3495`).
- Promote the erosion readout from `get_erosion_status` (`observability.ts:2525-2557`) into the field projection: slope, cover, soil lost, runoff P/K and waterway condition.
- Expose the lime recommendation (tons/acre and expected pH delta) on the action preview, not only on the Lime card.
- Publish per-product amendment cost and the cover-crop window in the action preview so the planner can price options before spending.
- Add the C-soil rent multiplier explanation to the parcel view as text sourced from the engine.
- Carry the season's improvement spend and the yield/value change into the season summary so payback is settled, not guessed.
- Add a `land` or `soil` group to the decision trace with the model's amendment choices.

## Accessibility

- Soil class is `C` plus a word; every bar has a number, a band word and the consequence sentence in its accessible name, not only its colour.
- Risk chips use text as well as colour; erosion loss carries `t/ac` and the slope `%`.
- The improvement planner is a keyboard-navigable table with cost, effect and lag columns and a caption.
- Units follow the setting (`t/ac` or `t/ha`, `mm`, `kg/ha`) and are shown on every value.
- Reduced motion keeps the erosion overlay static and the bar change instant with the same value and word.
- At 360 px the soil bars, planner and erosion card stack as labelled rows with no horizontal overflow, and the rate steppers keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows soil quality varies and that amendments, lime and cover crops can change it over time.
- **Likely misconception:** cheap land is a bargain. The parcel card must pair the low price with the rent band and the costly limits - compaction, stone, low pH, erosion.
- **First success:** read the soil-limits panel, pick the worst limit and see a planned improvement with its cost and lag.
- **Teaching order:** read the limits -> rank the fixes -> apply one -> watch the lag -> compare spend with gain.
- **Safe practice:** the improvement planner prices every option before the player spends.

## Usability risks

- **Spending on the wrong limit** - prevention: the planner ranks options with cost, expected effect and time to effect; recovery: the season summary compares improvement spend with yield and value change.
- **Working the slope wet** - prevention: the erosion card warns and the field refuses high-risk work; recovery: it offers the next window and a cover or terrace action.
- **Expecting rock to vanish** - prevention: stone is shown as a limit with a stone-picking work order; recovery: the planter failure explains and offers the work order or another field.
- **Trust risk: an expected soil change read as settled** - prevention: the planner labels the expected effect `est.` and shows the lag, while the season summary shows the settled change; recovery: the lag explanation says what would reverse it.
- **An untested limit read as zero** - prevention: the panel says `not tested` with a lab action; recovery: the planner ranks that limit as unknown, not healthy.
- **An improvement disabled with no reason** - prevention: when cash or a spreader blocks the action, the reason and gap are written under it with a contractor offer; recovery: the form keeps its entries and links to the cheaper option.

## Emotional experience and pacing

- **Before:** contrarian curiosity - everyone else walked away.
- **During:** methodical diagnosis and a long improvement arc.
- **After:** justified pride if the ground responds, or a clean lesson in payback if it does not.
- **Peak and ending:** the first soil bar moving after the lag is the peak; the season-end spend-vs-gain comparison is the ending.
- **Feeling to remove:** the fear that improvements are money poured into dirt, by showing the expected change and the lag up front.

## Juice and feedback moments

- **Soil bar moves after lag** (level 3): one bar crosses its band with the consequence sentence updating; reduced motion: instant value and word; sound: none.
- **Erosion alert** (level 2): the slope card shows the topsoil loss and a repair action; reduced motion: static card; sound: none.
- **Improvement planner ranked** (level 1): cost and effect columns reorder as limits change; reduced motion: same; sound: none.

## Open questions

- Should the quarter's improvement payback be judged over one season or several?
- Which limit should the first plan target by default, and should the game ever choose for the player?
- Is erosion loss best shown in tons, dollars or future yield?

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
- [ ] Improvement dialogs share one shell, and no tool name, JSON or raw product id appears where a product name works.
- [ ] The lime rate is bounded, unit-labelled and defaulted from the soil test, and an unmeasured soil value says `not tested`, not zero.
- [ ] Each improvement ends in a receipt, and the expected effect is labelled `est.` beside its lag.
- [ ] At 360 px there is no horizontal overflow, each soil bar's name includes its value and band word, and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The parcel catalog values, soil simulation, erosion and runoff models, amendment effects, drainage and NAV are engine-owned.
- The C-soil rent multiplier and auction reserve are engine rules.
- Whether stone, compaction and slope can all be improved, and by how much, is engine design.
- Crop rotation credits are engine agronomy.
