# Hill quarter 160 - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-03-hill-quarter-160.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

A hundred and sixty acres of cheap, stubborn ground: thin topsoil, stones, a slope that sheds water. Everyone else walked away. You see a fixer-upper - lime, compost, cover crops, a little drainage - and decide whether to bet on it or leave it alone.

## Goals

- Make the weaker soil legible: C-class ground with compaction, stone and erosion exposure shown in plain terms.
- Show the improvement path: lime for pH, amendments for organic matter, cover crops and drainage for structure.
- Let the player see whether the investment pays or the ground stays poor.
- Keep the economics honest: lower rent band for C soil, a lower price, and real improvement costs.
- Make erosion and runoff consequences visible near slopes and water.

## Where it appears

- **Guided Farm:** hill-quarter parcel card with `C soil` and `Erosion risk` chips; a `Soil improvement plan` suggestion; lime, amendment and tile cards in the field drawer; erosion alert after heavy rain.
- **Manual:** `More tools` -> `Land`, `Nutrients`, `Water`; field drawer tabs; spreader and amendment forms.
- **AI cockpit:** a land-improvement view with soil trends, amendments and the model's reasoning about payback.

## Core loop

1. **Inspect** - the parcel card shows `160 ac - C soil - $3,400/ac`, and the soil tab shows compaction high, pH low, stone moderate.
2. **Diagnose** - the improvement panel ranks the limiting factors and what each would cost.
3. **Improve** - apply lime, add compost, plant a cover crop, tile the wettest corner.
4. **Watch** - the soil bars move after the lag, the erosion alert fires less often, and the crop card improves.
5. **Decide** - compare the improvement spend with the yield and value gained, then buy, lease another season, or let it go.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View parcel | Farm map / Holdings | - | Acres, C soil, price, rent band, erosion exposure |
| Read soil limits | Field -> Soil | - | Compaction, stone, pH, nutrients, organic matter |
| Apply lime | Field -> Lime | Tons/acre | Raises pH after the lag |
| Apply amendment | Field -> Amendments | Product, acres | Builds organic matter and water holding |
| Plant cover crop | Field -> Plan | Mix, window | Adds ground cover and a nitrogen credit |
| Install tile | Field -> Water | Acres | Improves wet spots |
| Buy or lease | Parcel card | Down payment / term | Secures the parcel |
| Sell parcel | Parcel card | Confirm | Net cash, lien, capital gain |

## Screens and panels

- **Parcel card:** acres, `C soil`, market value, `Rent band: low` with the soil multiplier explained in words, erosion exposure and tenure.
- **Soil-limits panel:** bars for pH, organic matter, compaction, stone depth and infiltration, each with a word and a one-line consequence (`Compaction - roots stall, more runoff`).
- **Improvement planner:** ranked options - lime, compost, cover crop, tile - with cost, expected effect and time to effect.
- **Erosion card:** slope, ground cover, next heavy rain, and a risk line with the expected soil loss.
- **History tab:** last four seasons with crop, yield and a note on cover or amendments.
- **Auction row:** reserve per acre, C-soil rent multiplier in words (`lower rent for weaker soil`), closes on Day N.
- **Purchase and sale quotes:** price, closing costs, down payment, mortgage; on sale the lien, net cash and capital gain.

## Feedback and consequences

- **Before improving:** cost, expected soil change, lag and the effect on the next crop.
- **After improving:** the soil bar moves after the lag, the field card changes and a journal line posts.
- **Erosion events:** `12 t/acre of topsoil lost on the north slope - plant cover or terrace` with a repair action.
- **Warnings:** `pH low for this crop`, `Compaction high - avoid working wet`, `Runoff risk near the creek`.
- **At season end:** improvement spend vs yield and value change for the quarter.

## Progression and unlocks

- Unlocks when the parcel is listed or through the `Fix the land` objective.
- Tutorial 1: read the limiting factors. Tutorial 2: fix the worst one. Tutorial 3: compare the cost with the gain.
- Later layers: zone-based amendment, a multi-year soil plan, and a `Land doctor` badge.

## Failure and recovery

- `No lime spreader available.` Offers a contractor.
- `This ground is too rocky for the planter.` Offers a stone-picking work order or another field.
- `Not enough cash for this improvement.` Shows the gap and a cheaper option.
- `Erosion risk too high to work this slope today.` Offers the next window.
- A rejected action changes no soil, cash or ownership.

## Workers and automation

- Stone picking, spreading, cover planting and tiling run as work orders with machines and crews.
- Automation can alert `Erosion risk high` and `Cover crop window closing`; the player decides.
- In AI mode the cockpit shows the model's improvement choices and the payback it expected.

## Accessibility and comfort

- Soil class is `C` plus a word; every soil bar has a number and a consequence sentence.
- Risk chips use text as well as colour.
- The improvement planner is a keyboard-navigable table with cost and effect columns.
- Units follow the setting (t/ac or t/ha, mm, kg/ha).
- Reduced motion keeps the erosion overlay static.

## Player mental model and learnability

- **Prerequisites:** the student knows soil quality varies and that amendments, lime and cover crops can change it over time.
- **Likely misconception:** cheap land is a bargain. The parcel card must pair the low price with the rent band and the costly limits - compaction, stone, low pH, erosion.
- **First success:** read the soil-limits panel, pick the worst limit and see a planned improvement with its cost and lag.
- **Teaching order:** read the limits, rank the fixes, apply one, watch the lag, compare spend with gain.
- **Safe practice:** the improvement planner prices every option before the player spends.

## Usability risks

- **Spending on the wrong limit** - prevention: the planner ranks options with cost, expected effect and time to effect; recovery: the season summary compares improvement spend with yield and value change.
- **Working the slope wet** - prevention: the erosion card warns and the field refuses high-risk work; recovery: it offers the next window and a cover-crop or terrace action.
- **Expecting rock to vanish** - prevention: stone is shown as a limit with a stone-picking work order; recovery: the planter failure explains and offers the work order or another field.

## Emotional experience and pacing

- **Before:** contrarian curiosity - everyone else walked away.
- **During:** methodical diagnosis and a long improvement arc.
- **After:** justified pride if the ground responds, or a clean lesson in payback if it does not.
- **Peak and ending:** the first soil bar moving after the lag is the peak; the season-end spend-vs-gain comparison is the ending.

## Juice and feedback moments

- **Soil bar moves after lag** (level 3): one bar crosses its band with the consequence sentence updating; reduced motion: instant value and word; sound: none.
- **Erosion alert** (level 2): the slope card shows the topsoil loss and a repair action; reduced motion: static card; sound: none.
- **Improvement planner ranked** (level 1): cost and effect columns reorder as limits change; reduced motion: same; sound: none.

## Open questions

- Should the quarter's improvement payback be judged over one season or several?
- Which limit should the first plan target by default, and should the game ever choose for the player?
- Is erosion loss best shown in tons, dollars or future yield?

## Acceptance criteria

- [ ] A student can name the quarter's main soil limits and the cheapest way to address one.
- [ ] Improvement options show cost, expected effect and lag before spending.
- [ ] Erosion exposure is visible and produces an actionable alert after heavy rain.
- [ ] Soil, crop history and zones persist across seasons.
- [ ] Lower soil class is explained in rent and value, not just a letter.
- [ ] Buy, sell and improvement costs settle exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The parcel catalog values, soil simulation, erosion and runoff models, amendment effects, drainage and NAV are engine-owned.
- The C-soil rent multiplier and auction reserve are engine rules.
- Whether stone, compaction and slope can all be improved, and by how much, is engine design.
- Crop rotation credits are engine agronomy.
