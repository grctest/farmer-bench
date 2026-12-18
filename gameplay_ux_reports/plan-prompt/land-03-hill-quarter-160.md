# Hill quarter 160 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-03-hill-quarter-160.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard has the pieces of a fixer-upper story but not the story itself. Soil pH and nutrient readings are per-field (`src/_astro/src/components/game/crop-desk.tsx:858-1005`), compaction is published as a field fact (`src/_astro/src/game/crop-plan.ts:151-159`), stone has a dedicated `stoneSurvey` with a `pick` / `skip` verdict and a plain headline (`src/_astro/src/game/field-ops-plan.ts:7-80`) plus a `Pick stones` action (`src/_astro/src/game/action-catalog.ts:180-187`), amendments carry uptake/water/N profiles and slots (`src/_astro/src/game/input-plan.ts:657-932`), and drainage is tabulated in `mm/day` (`src/_astro/src/components/game/water-desk.tsx:1774-1910`). Lime and soil-amendment actions exist (`action-catalog.ts:335-356`). Missing: no parcel card pairing `C soil` with a `Rent band: low` explanation, no ranked `Soil improvement planner` with cost/effect/lag, no erosion card or post-rain topsoil-loss alert, no zone editor on the parcel, and no spend-vs-gain season summary. The glossary defines runoff (`glossary.ts:801-806`) but no field surface shows slope or erosion exposure.

## What the prompt asks for

- Make the weaker soil legible: C-class ground with compaction, stone and erosion exposure in plain terms.
- Show the improvement path: lime for pH, amendments for organic matter, cover crops and drainage for structure.
- Let the player see whether the investment pays or the ground stays poor.
- Keep economics honest: lower rent band for C soil, lower price and real improvement costs.
- Make erosion and runoff consequences visible near slopes and water.
- Guided Farm: parcel card with `C soil` and `Erosion risk`; `Soil improvement plan` suggestion; lime/amendment/tile cards in the field drawer; erosion alert after rain.
- Manual: `More tools` -> `Land`, `Nutrients`, `Water`; field drawer tabs; spreader and amendment forms.
- AI cockpit: land-improvement view with soil trends, amendments and payback reasoning.
- Lime rate bounded stepper (`t/ac`) defaulted from the soil test; amendment product/acres pickers; cover-crop mix and window; pickers over ids.
- Parcel card; soil-limits panel; improvement planner; erosion card; history tab; auction row; purchase/sale quotes.
- Before-improving cost/effect/lag; after-improvement bar and journal; erosion event with topsoil loss; warnings; season-end spend vs gain.
- In-dialog receipt with cost, planned soil change and lag (`est.`); deal before commitment; limit honesty with `not tested`.
- Tutorials, later layers (zone amendment, multi-year plan, `Land doctor` badge), failures, crew/automation and AI reasoning.
- Accessibility: soil class letter plus word, bars with value and consequence, keyboard planner table, units, reduced motion, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card: C soil / price / rent band | partial | partial | no | `parcelRows` publishes soilClass and rentCentsPerAcre (`land-plan.ts:9-20`, `:143-164`); no rent-band explanation |
| Erosion risk chip | no | no | no | Runoff glossary exists (`glossary.ts:801-806`); no field erosion exposure surface |
| Soil-limits panel (pH / compaction / stone) | partial | partial | no | pH gauges (`crop-desk.tsx:979-1005`), compaction fact (`crop-plan.ts:151-159`), `stoneSurvey` headline (`field-ops-plan.ts:57-80`) |
| Stone verdict / picking | yes | yes | no | `Pick stones` action with pick/skip verdict (`action-catalog.ts:180-187`; `field-ops-plan.ts:7-80`) |
| Improvement planner ranked with cost/effect/lag | no | no | no | No planner component; individual cards exist (`lime-card.tsx:208-381`; `crop-desk.tsx:463-592`) |
| Apply lime | yes | yes | partial | `apply_lime` action and Lime card (`action-catalog.ts:335-346`; `lime-card.tsx:208-381`); AI groups under crops (`decision-trace.ts:73`) |
| Apply amendment | yes | yes | partial | `apply_soil_amendment` and Amendment drawer (`action-catalog.ts:347-356`; `crop-desk.tsx:463-592`) |
| Cover crop / mix + window | partial | partial | no | Cover-mix credit parsed (`field-ops-plan.ts:190-193`) and cover N credit (`input-plan.ts:384-389`); no mix picker |
| Tile / drainage improvement | partial | partial | no | Drainage table read-only (`water-desk.tsx:1774-1910`); no install-tile action |
| Erosion event / topsoil-loss alert | no | no | no | No surface reads `runoff`/topsoil loss into a field card (`glossary.ts:801-806`) |
| Unmeasured limit `not tested` | partial | partial | no | `No pH reported - run a soil test` (`lime-card.tsx:134-135`); `Not published` elsewhere (`game-ui.tsx:213`) |
| Zones | no | no | no | `zoneFactors` read-only (`water-desk.tsx:1646-1702`) |
| Purchase / sale quotes | no | no | no | `buy_land` / `sell_land` have no quote fields (`action-catalog.ts:1234-1253`) |
| No ids on surfaces | no | partial | no | Field ids in water table (`water-desk.tsx:1814`), amendment picker ids (`entity-options.ts:301-324`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |

## Gaps

- **No ranked improvement planner.** The prompt's central artifact - cost, expected effect and time to effect for lime, compost, cover and tile - has no component; the player must open four separate desks.
- **No erosion card or alert.** Runoff is only a glossary entry (`glossary.ts:801-806`); no field surface shows slope, ground cover, next heavy rain or topsoil loss.
- **C-soil rent band is unexplained.** `parcelRows` gives soilClass and rent per acre (`land-plan.ts:155-164`) but no `lower rent for weaker soil` wording or soil multiplier explanation.
- **Stone is a verdict, not a limit in a plan.** `stoneSurvey` has its own headline (`field-ops-plan.ts:57-80`) but is not ranked against pH or organic matter.
- **Cover-crop mix and window are not selectable.** The engine publishes a cover N credit (`input-plan.ts:384-389`) and a cover-mix credit (`field-ops-plan.ts:190-193`), but there is no mix picker or date-range input.
- **Tile is read-only.** The drainage table (`water-desk.tsx:1774-1910`) has no install action or capacity preview.
- **No spend-vs-gain summary.** Season recap shows nutrient/amendment evidence (`season-recap.ts:503-538`) but not improvement spend against yield and value change for the quarter.
- **Raw ids remain.** Field ids in the water table (`water-desk.tsx:1814`) and amendment picker ids (`entity-options.ts:301-324`).
- **AI trace has no payback reasoning.** No improvement/payback payload reaches the cockpit.

## Proposed UX

- **Parcel card (reuse `farm-map.tsx` + parcel table):** show `160 ac`, `C - thin, stony soil`, market value, `Rent band: low - weaker soil rents for less` in words, erosion exposure and tenure; use `NotPublished` (`game-ui.tsx:213`) for any unmeasured limit.
- **Soil-limits panel:** one bar per limit - pH, organic matter, compaction, stone depth, infiltration - each with a number, a band word and a one-line consequence (`Compaction - roots stall, more runoff`), sourced from `crop-desk.tsx:858-1005`, `crop-plan.ts:151-159`, `field-ops-plan.ts:7-80` and `input-plan.ts:657-932`.
- **Improvement planner (new table, one shell):** rows for lime, compost, cover crop and tile with cost, expected effect and time to effect, sorted by severity; each row opens the relevant existing form (`lime-card.tsx:208-381`, `crop-desk.tsx:463-592`, `water-desk.tsx:1774-1910`) in `ActionDialog` (`action-dialog.tsx:115`). Expected effect is labelled `est.` beside its lag.
- **Rate/product pickers:** lime rate bounded `t/ac` from the soil test (`action-fields.ts:586-589` needs a max), amendment product and acres with live per-acre cost (`entity-options.ts:301-324`), cover-crop mix plus a window date range with `est.` N credit (`input-plan.ts:384-389`).
- **Erosion card:** slope, ground cover, next heavy rain from `weather-card.tsx` and a risk line with expected topsoil loss; after heavy rain an Inbox alert (`inbox-card.tsx:36`) `N t/acre of topsoil lost on the north slope - plant cover or terrace`, with a repair/cover action.
- **Deal before commitment / receipt:** each improvement confirm shows cost, expected soil change and lag together in a `PreviewPanel` (`game-flows.tsx`); `ReceiptStage` (`action-dialog.tsx:1043`) records cost, planned change and lag with `Do another`.
- **Season summary:** compare improvement spend with yield and value change from `season-recap.ts:503-538` and finance views (`finance-plan.ts:365-397` NAV identity) so the payback is judgeable.
- **Modes:** Guided Farm gets the planner and suggestion; Manual gets `More tools` -> `Land`, `Nutrients`, `Water` with schema forms (`schema-form.tsx`); AI cockpit gets a land-improvement trace with soil trends and payback reasoning (`decision-trace-panel.tsx`).

## Data and server needs

- Publish slope, ground cover and an erosion/topsoil-loss figure per field, plus a post-rain event; only the runoff glossary exists today (`glossary.ts:801-806`).
- Publish a C-soil rent multiplier explanation and a price band in words (`land-plan.ts:155-164`).
- Publish cost and expected effect/lag for each improvement in one slice so the planner can rank them (`lime-card.tsx:208-381`, `input-plan.ts:862-928`, `water-desk.tsx:1819-1822`).
- Publish a cover-crop mix picker and window, with an `est.` N credit (`input-plan.ts:384-389`).
- Publish a tile-install action with a `mm/day` capacity preview (`water-desk.tsx:1774-1910` is read-only).
- Publish an improvement-spend vs gain summary for the season (`season-recap.ts:503-538`).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so soil and amendment facts are safe to show.

## Accessibility

- Soil class is `C` plus a word; every bar has a number and a consequence sentence (`crop-desk.tsx:987-999`, `crop-plan.ts:154-159`).
- Risk chips use text as well as colour (`lime-card.tsx:130-150`).
- The improvement planner is a keyboard-navigable table with cost and effect columns (`components/ui/table.tsx`).
- Units follow the setting (`t/ac` or `t/ha`, mm, kg/ha) (`action-fields.ts:587`, `water-desk.tsx:1872`).
- Reduced motion keeps the erosion overlay static (`hooks/use-reduced-motion.ts`).
- Keyboard path: parcel card -> soil tab -> planner row -> lime/amendment form -> receipt, focus returning to the planner row (`action-dialog.tsx:76`, `:284`).
- At 360 px soil bars, planner table and erosion card stack as labelled rows with no horizontal overflow; rate steppers keep 44 px targets; each bar's accessible name includes its value and band word.

## Player mental model and learnability

- **Prerequisites:** the student knows soil quality varies and that amendments, lime and cover crops change it over time (`glossary.ts:777-797`).
- **Likely misconception:** cheap land is a bargain. The parcel card must pair the low price with the rent band and the costly limits - compaction, stone, low pH, erosion (`land-plan.ts:155-164`, `field-ops-plan.ts:57-80`).
- **First success:** read the soil-limits panel, pick the worst limit and see a planned improvement with its cost and lag.
- **Teaching order:** read the limits, rank the fixes, apply one, watch the lag, compare spend with gain.
- **Safe practice:** the improvement planner prices every option before the player spends.

## Usability risks

- **Spending on the wrong limit** - prevention: planner ranks options with cost, effect and time to effect; recovery: season summary compares spend with yield and value change (`season-recap.ts:503-538`).
- **Working the slope wet** - prevention: erosion card warns and high-risk work is refused; recovery: offer the next window and a cover/terrace action (`water-desk.tsx:1889-1896` trafficability).
- **Expecting rock to vanish** - prevention: stone is a limit with a picking work order (`field-ops-plan.ts:57-80`); recovery: planter failure explains and offers the work order or another field (`language.ts:454`, `:946`).
- **Expected soil change read as settled** - prevention: label `est.` and show the lag; recovery: lag explanation says what would reverse it (`lime-card.tsx:347-352`).
- **Untested limit read as zero** - prevention: `not tested` with a lab action (`lime-card.tsx:134-135`); recovery: planner ranks it unknown, not healthy.
- **Improvement disabled with no reason** - prevention: write the cash/spreader gap under the action with a contractor offer; recovery: form keeps entries and links to the cheaper option.

## Emotional experience and pacing

- **Before:** contrarian curiosity - everyone else walked away.
- **During:** methodical diagnosis and a long improvement arc.
- **After:** justified pride if the ground responds, or a clean lesson in payback if it does not.
- **Peak and ending:** the first soil bar moving after the lag is the peak; the season-end spend-vs-gain comparison is the ending.
- **Feeling to remove:** the suspicion that a cheap parcel hides a bill the game never explains.

## Juice and feedback moments

- **Soil bar moves after lag** (level 3): one bar crosses its band with the consequence sentence updating; reduced motion: instant value and word; sound: none.
- **Erosion alert** (level 2): slope card shows topsoil loss and a repair action; reduced motion: static card; sound: none.
- **Improvement planner ranked** (level 1): cost and effect columns reorder as limits change; reduced motion: same; sound: none.

## Open questions

- Should the quarter's payback be judged over one season or several (`season-recap.ts:503-538`)?
- Which limit should the first plan target by default, and should the game ever choose for the player?
- Is erosion loss best shown in tons, dollars or future yield (`glossary.ts:801-806`)?

## Acceptance criteria

- [ ] A student can name the quarter's main soil limits and the cheapest way to address one.
- [ ] Improvement options show cost, expected effect and lag before spending.
- [ ] Erosion exposure is visible and produces an actionable alert after heavy rain.
- [ ] Soil, crop history and zones persist across seasons (`water-desk.tsx:1646-1702`).
- [ ] Lower soil class is explained in rent and value, not just a letter (`land-plan.ts:155-164`).
- [ ] Buy, sell and improvement costs settle exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] No tool name, JSON or raw product id appears where a product name works (`entity-options.ts:301-324`).
- [ ] The lime rate is bounded, unit-labelled and defaulted from the soil test, and an unmeasured value says `not tested` (`lime-card.tsx:134-135`).
- [ ] Each improvement ends in a receipt, and the expected effect is labelled `est.` beside its lag (`action-dialog.tsx:1043`).
- [ ] 360 px has no horizontal overflow, axe is clean, each bar's name includes its value and band word, and a test names "a rejected spread keeps the cash and the soil unchanged".

## Core dependencies (out of scope)

- Parcel catalog values, soil simulation, erosion and runoff models, amendment effects, drainage and NAV are engine-owned (`field-ops-plan.ts:7-80`, `land-plan.ts:155-164`).
- The C-soil rent multiplier and auction reserve are engine rules.
- Whether stone, compaction and slope can all be improved, and by how much, is engine design (`field-ops-plan.ts:57-80`).
- Crop rotation credits are engine agronomy (`field-ops-plan.ts:190-193`).
