# Hill quarter 160 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-03-hill-quarter-160.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the C-soil limits are in the observation and lime, amendment, tillage, cover and tile tools exist, but there is no parcel card, soil-limits panel, improvement planner or erosion alert.

## What the prompt asks for

- Make the weaker soil legible: C-class ground with compaction, stone and erosion exposure in plain terms.
- Show the improvement path: lime for pH, amendments for organic matter, cover crops and drainage for structure.
- Let the player see whether the investment pays or the ground stays poor.
- Keep the economics honest: lower rent band for C soil, a lower price and real improvement costs.
- Make erosion and runoff consequences visible near slopes and water.
- Guided Farm: hill-quarter parcel card with `C soil` and `Erosion risk` chips, a `Soil improvement plan` suggestion, lime/amendment/tile cards in the field drawer, an erosion alert after heavy rain.
- Manual: `More tools` -> `Land`, `Nutrients`, `Water`, field drawer tabs, spreader and amendment forms.
- AI cockpit: a land-improvement view with soil trends, amendments and payback reasoning.
- Soil-limits panel, improvement planner, erosion card, history tab, auction row, purchase and sale quotes, warnings and specific failures.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View parcel acres, C class, price and rent band | partial | partial | partial | Parcel resale quotes are in the observation and lease records are in the Records directory; no parcel card is rendered, and `holdings-card.tsx` has no land section |
| Read soil limits (pH, organic matter, compaction, stone) | partial | partial | no | `get_field_status` is a read tool; `FieldObservation` carries `ph`, `compaction`, `stoneLoad`, `waterFilledPoreSpace` and organic-matter fields, but `view-model.ts` keeps only crop/stage/acres |
| Apply lime | partial | partial | partial | `apply_lime` (`field-work.ts`) is a Guided chore; no recommendation, pH band or lag preview is shown |
| Apply compost or other amendments | partial | partial | partial | `apply_soil_amendment` (`soil-amendments.ts`) is a Guided chore; active effects are read via `get_amendment_status` into the inbox |
| Plant a cover crop | partial | partial | partial | Cover crops go through `plant_field` or `start_work_order` with a crop/operation; no cover-specific card or nitrogen credit display exists |
| Install tile on the wettest corner | partial | partial | partial | `install_tile` is a specialist work-order form; drainage state is read via `get_drainage_status` |
| Erosion risk and loss alert | partial | partial | no | `FieldObservation` carries `soilLostKgHa`, `fieldErosionLossKgHa` and `runoffPKgHa`; alerts render as text in `journal-panel.tsx`, with no slope map or repair action |
| Improvement cost vs expected gain | no | no | no | No planner compares cost, expected soil change, lag and yield/value change |
| AI improvement view | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/game/view-model.ts` drops every soil-limit value the prompt centres on. A C-soil field looks identical to A ground on the farm board.
- `src/_astro/src/game/action-catalog.ts` spreads improvements across unrelated specialist forms (`apply_lime` is a chore; amendments, tile and cover work are elsewhere), with no `Soil improvement plan` grouping.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show expected effect, lag or cost per improvement; the preview is a dry-run.
- `src/_astro/src/game/suggestions.ts` never ranks limiting factors or proposes the cheapest fix.
- There is no erosion card, no slope/cover visual and no repair action linked to an erosion alert.
- The rent band and C-soil multiplier are in the lease record but not explained on a parcel card.
- No improvement history or payback summary exists.
- The AI cockpit has no land-improvement view.

## Proposed UX

- **Parcel card (Holdings > Land):** acres, `C soil` chip, market value, `Rent band: low` with a one-line explanation (`weaker soil lowers the rent multiplier`), erosion exposure and tenure.
- **Soil-limits panel (field drawer, Soil tab):** bars for pH, organic matter, compaction, stone depth and infiltration, each with a word and a consequence sentence (`Compaction - roots stall, more runoff`).
- **Improvement planner:** ranked options - lime, compost, cover crop, tile - each with cost, expected effect, time to effect and a plain rank reason. A `Total plan` line shows spend vs expected yield/value gain, with the lag stated.
- **Erosion card:** slope, ground cover, next heavy rain and a risk line with expected soil loss; after an event, `12 t/acre of topsoil lost on the north slope - plant cover or terrace` with an action.
- **Field drawer tabs:** Soil, Water, History, Zones, all fed from the existing observation.
- **Buy/lease and sell quotes:** price, closing costs, down payment, mortgage; on sale the lien, net cash and capital gain.
- **Auction row:** reserve per acre, C-soil rent multiplier in words, close day, `Bid` with reserve gap.
- **Warnings:** `pH low for this crop`, `Compaction high - avoid working wet`, `Runoff risk near the creek`.
- **Failure copy:** `No lime spreader available` offers a contractor; `This ground is too rocky for the planter` offers a stone-picking work order or another field; `Not enough cash for this improvement` shows the gap and a cheaper option; `Erosion risk too high to work this slope today` offers the next window.
- **AI cockpit:** a land-improvement view with soil trends, amendments applied and the payback the model expected.

## Data and server needs

- Project parcel/lease/auction data into `TurnContext` (`protocol.ts`), as with the other land reports.
- Field detail: pH, organic matter, compaction, stone load, infiltration, erosion loss, ground cover and slope. Most are already in `FieldObservation`; add a typed projection so the client does not guess.
- Extend `PreviewResult.details` for lime, amendment, cover and tile calls: cost, expected soil delta, lag and effect on the next crop.
- Improvement history from the field's amendment records plus the run report.
- A slope/water geometry source for the erosion card; a schematic diagram is acceptable if the engine only exposes per-field values.
- `suggestions.ts` rules ranking limiting factors; `tutorial.ts` a `Fix the land` objective.
- Rent multiplier explanation from lease data.

## Accessibility

- Soil class is `C` plus a word; every soil bar has a number and a consequence sentence.
- Risk chips use text as well as colour.
- The improvement planner is a keyboard-navigable table with cost and effect columns.
- Units follow the setting (`t/ac` or `t/ha`, mm, `kg/ha`).
- Reduced motion keeps the erosion overlay static.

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

- Parcel catalog values, soil simulation, erosion and runoff models, amendment effects, drainage and NAV are engine-owned.
- The C-soil rent multiplier and auction reserve are engine rules.
- Whether stone, compaction and slope can all be improved, and by how much, is engine design.
- Crop rotation credits are engine agronomy.
