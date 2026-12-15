# Vineyard grape - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-02-vineyard-grape.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Perennial desk can show a vineyard block with age, acres, crop load against the 70% target, bearing state, prune/thin/harvest buttons and a vintage table, but the $22,000-per-acre premium is never shown beside its $6,400-per-acre realizable value, the three-year wait and the lightest biennial swing in the game are unexplained, the chill requirement is not published, and the vintage timeline is a five-row record dump rather than a years-as-columns story.

## What the prompt asks for

- The vineyard as a premium, long-horizon asset: $22,000 an acre to establish, $0.80 a pound of fruit when it finally comes.
- Honesty: 700 chill hours and three years to bearing mean no grape sale in a single 365-day run.
- The winter craft taught: prune in the dormant window (345-60), thin to 110-170% crop load, once each per year.
- The lightest biennial swing of any orchard shown - vines bear more steadily than apples or peaches.
- The training system as a style choice with a cost and a yield consequence.
- NAV and block history tracked across the years.
- Guided Farm: a Perennials vineyard profile in the Shop, a Vineyard block card with a row-striped tile, prune/thin alerts and a Holdings NAV card.
- Manual: More Tools > Perennials for establish, prune, thin, harvest, remove and sell fruit; the block picker; Records > Fields > Vineyard.
- AI cockpit: the model's vineyard plan and the "not bearing this run" note in the trace.
- A profile card (700 chill, year 3, cost, yield, price, windows), a block card (row graphic, age, chill meter, crop-load dial, chips, NAV, next action), a vintage timeline with this run highlighted, alert cards and a not-bearing panel.
- Before/after feedback and warnings: outside the window, already pruned or thinned, chill behind, cash low; a gentle biennial note after a heavy year.
- In-dialog receipts for establish, prune and thin, and the deal visible before commitment.
- Failure language for a non-empty field, short cash, a closed window, a duplicate thin and a lien-held lot; a failed establishment changes nothing.
- Accessibility: a calendar band with text, the crop-load control with a numeric field and band words, a keyboard-navigable vintage timeline read as `Year 1: established, no fruit`, a text chill value, reduced motion, 360 px scrolling inside the timeline only, 44 px targets and a matching accessible name.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Perennials profile in the Shop | no | no | n/a | Shop tabs exclude perennials (`shop-dialog.tsx:9-22`); Perennials is an Office tab (`office-dialog.tsx:103-106`, `261`) |
| Vineyard block card with row graphic | partial | yes | no | Hub cards have no crop art (`perennial-desk.tsx:532-646`); the block board groups records (`267-301`) |
| Age tracker, chill meter, crop-load dial | partial | partial | no | `Age: 1 yr` (`perennial-plan.ts:205-213`), chill only if a record carries it (`215-256`), load with `engine target 70%` (`258-295`); no dial |
| Honest horizon this run | partial | partial | partial | Harvest disabled with hardcoded year 4 (`perennial-desk.tsx:633-639`), but grapes bear in year 3 (`perennial-blocks.ts:138`) and `bearsWithinHorizon` is unpublished to the frontend (`observe-alerts.ts:3912-3938`) |
| Prune 345-60, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:525-536`); button availability only (`perennial-desk.tsx:555-560`, `631`); generic rejection (`language.ts:41-42`) despite `expectedWindow` in the tool result (`registry/perennial-blocks.ts:129-133`) |
| Thin to the load band, once | partial | partial | partial | Window is days 110-170 (`perennial-blocks.ts:136-137`); target 70 (`140`); input capped at 100 (`580`); generic button (`perennial-desk.tsx:558-560`, `632`) |
| Vintage timeline with this run lit | partial | partial | no | Table of the last five year/vintage records (`perennial-desk.tsx:400-448`; `perennial-plan.ts:400-426`); no columns, no current-year highlight |
| Training style with cost and yield effect | partial | partial | no | Factors exist (`perennial-blocks.ts:242-253`), published only by `get_perennial_profiles` (`registry/perennial-blocks.ts:595-601`); the establish form is a free-text field |
| NAV card in Holdings | no | partial | no | Holdings has no structure section (`holdings-card.tsx:266-340`); structure resale only appears in generic slices (`observe-views.ts:1864-1874`) |
| Biennial note (0.07, the lightest) | no | no | no | Applied in `perennialBlockFactor` (`perennial-blocks.ts:1504-1509`); no UI mentions it |
| Not-bearing panel | no | no | no | Only a disabled harvest tooltip (`perennial-desk.tsx:633-639`) |
| Window alerts with actions | partial | partial | no | Record-derived alerts with `WorkWindowStrip` (`perennial-desk.tsx:450-494`); engine alerts are generic (`perennial-blocks.ts:1695-1720`) |
| Harvest and fruit lot | yes | yes | partial | Harvest gate (`perennial-blocks.ts:987-993`); lot minted (`1006-1099`); lots panel (`perennial-desk.tsx:496-530`) |
| AI trace of vineyard plan | no | no | partial | Perennial tools fall to `other` except harvest (crops) and fruit sale (market) (`decision-trace.ts:20-90`); counts and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The premium never meets its payoff.** The profile pairs $22,000/acre (`perennial-blocks.ts:141`) with 8,000 lb at 80¢ (`144-145`), yet no surface shows the $6,400/acre realizable value that `get_perennial_status` computes (`registry/perennial-blocks.ts:641-667`), so the most expensive block looks like the best without the comparison.
- **Payback is beyond the horizon and unsaid.** The status tool flags `paybackBeyondHorizon` (`registry/perennial-blocks.ts:668-688`) but the desk shows nothing; the one-year horizon (`perennial-blocks.ts:111`) means a first-year vine can never repay.
- **The horizon is hardcoded.** Harvest says year 4 for a year-3 crop (`perennial-desk.tsx:633-639` versus `perennial-blocks.ts:138`).
- **The vintage timeline is a record dump.** It is a five-row table of year/status/yield/price (`perennial-desk.tsx:423-443`) with no columns per year, no "this run" marker and no sentence per row.
- **The steadiest swing is invisible.** Grape's 0.07 (`perennial-blocks.ts:139`) is the lightest biennial penalty, a genuine selling point, and no copy mentions it.
- **Chill cannot be metered.** 700 h (`perennial-blocks.ts:133`) is not in the field projection (`observe.ts:1202-1218`) or the profiles tool (`registry/perennial-blocks.ts:566-604`).
- **Training style is a raw text field.** `trainingSystem` has no option set (`action-fields.ts` has no vineyard entry), and `cropId` options come from annual crops (`entity-options.ts:190`), not the perennial profiles.
- **Window alerts bypass the engine.** They scan record fields (`perennial-plan.ts:458-511`) instead of `perennialBlockAlerts` (`perennial-blocks.ts:1695-1720`).
- **No NAV, no salvage story on the card.** The block value exists as a structure (`perennial-blocks.ts:481-488`) but is not shown with the block (`perennial-plan.ts:297-304`).
- **No not-bearing panel, no glossary.** The only explanation is a disabled button (`perennial-desk.tsx:633-639`); the glossary has no vineyard, vintage or crop-load entry (`glossary.ts` crops section).
- **The AI trace splits one workflow.** Establish/prune/thin land in `other`, harvest in crops, fruit sale in market (`decision-trace.ts:20-90`), so a model's vineyard plan cannot be read as one story.

## Proposed UX

- **Vineyard block card:** `Vineyard · F-2 · 4 ac`, `Year 1 of 3`, `Chill 340 / 700 h (estimate)`, `Crop load 70% - target 70%`, `NAV $88,000 · removal would pay $17,600`, and one primary action. A thin row stripe motif on the block badge echoes the rows without a map asset.
- **Profile card in the Shop:** `Vineyard - 700 chill h - bears year 3 - $22,000/ac - 8,000 lb/ac at 80¢/lb - best case $6,400/ac of fruit - dormant 345-60 - thin window 110-170`.
- **Honest economics line:** `This run is one year. Vines first crop in year 3; this block builds NAV, not wine.` sourced from `bearsWithinHorizon`.
- **Vintage timeline:** five columns `Year 1 planted · Year 2 trained · Year 3 first crop`, with the current year lit, the caption `This run is one step on a longer road`, and each column readable as text (`Year 1: established, no fruit`).
- **Crop-load dial:** numeric field plus words `110-170% is the engine's thin window; the scoring target is 70%; input caps at 100%`.
- **Biennial note:** `Vines swing least of the orchards - a heavy year costs about 7% next year, not 18%.` (`perennial-blocks.ts:139`, `1504-1509`).
- **Establish dialog:** crop cards with chill, bearing year, cost and best-case fruit value per acre; training style options with cost and yield side by side; preview `Cost $88,000 · cash after $62,000 · NAV added $88,000 · first crop year 4 · cannot pay back this run`.
- **Prune/thin actions:** disabled outside the window with `Opens day 345 (Dec 11) · closes day 60 (Mar 1)` and `Schedule it`; inside, `Prune due - 20 days left`.
- **NAV card:** `Book value $88,000 · removal pays $17,600 · the gap is accumulated wear, not a loss`. 
- **Primary flow:** Shop profile -> establish -> prune in winter -> thin in the 110-170 window -> inspect NAV and the vintage timeline -> keep for a later run.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and a fraction on the block projection (`observe.ts:1202-1218`); add them to `get_perennial_profiles` (`registry/perennial-blocks.ts:566-604`).
- Publish `realizableValueCents`, `establishmentCostCents` and `paybackBeyondHorizon` on the block projection - the status tool already computes them (`registry/perennial-blocks.ts:641-688`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:110-134`).
- Publish pruning and thinning stamps as booleans (from `lastPruneYearIndex`/`lastThinYearIndex`).
- Publish NAV basis, structure resale and the difference on the block projection (`perennial-blocks.ts:280-293`).
- Publish training-style factors in the establish action metadata (`perennial-blocks.ts:234-260`).
- Add a perennial domain to the trace grouping (`decision-trace.ts:20-90`).

## Accessibility

- The dormant window is a calendar band with text dates as well as day numbers.
- The crop-load control has a numeric field and the window/target in words.
- The vintage timeline is keyboard-navigable and reads as `Year 1: established, no fruit`, matching its visible text.
- Chill progress has a text value and an `estimate` label.
- Reduced motion stops the vine-row animation.
- The timeline scrolls inside its own region at 360 px, never pushing the page wide, and every action target is at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the player has seen an orchard block or read the perennials tutorial, and knows a perennial is an asset.
- **Likely misconception:** the priciest block should pay soonest. The profile must state $22,000/acre and year 3 together, with the $6,400/acre fruit value, and the vintage timeline must show where this run sits.
- **First success:** establish a vineyard, then prune it in the dormant window and see the chip update.
- **Teaching order:** profile and cost -> establishment and NAV -> the winter prune -> thinning to the window -> the age tracker -> the vintage timeline.
- **Safe practice:** a failed establishment changes nothing (`perennial-blocks.ts:399-510`), and the block can be inspected without spending.

## Usability risks

- **Expecting a first vintage this run** - prevention: the not-bearing panel says year 1 is the asset, not the fruit; recovery: the vintage timeline shows the later crop year.
- **Pruning after the window closes** - prevention: the window band is on the card and the action disables outside it; recovery: `Schedule it` queues the prune.
- **Thinning outside the window** - prevention: the dial shows days 110-170 and the 70% target with band words; recovery: the card explains the yield-factor effect.
- **Confusing NAV with resale (trust risk)** - prevention: the NAV line and removal salvage appear as separate labelled rows; recovery: the removal preview states both numbers and the receipt posts the actual salvage.

## Emotional experience and pacing

- **Before:** romance of rows on a slope, tempered by the price.
- **During:** winter craft - prune, thin, read the chill meter.
- **After:** pride in a steady asset and a tidy block history.
- **Peak and ending:** the first prune in the window is the peak; the NAV review is the ending. Remove the disappointment of no harvest.

## Juice and feedback moments

- **Establish block** (level 2): rows appear on the tile and the NAV line posts; reduced motion: instant tile and value; sound: stake driving, opt-in.
- **Prune in window** (level 1): the chip turns done with the cost line; reduced motion: static chip; sound: snip, opt-in.
- **Vintage timeline position** (level 1): the current year column lights as the run advances; reduced motion: static highlight; sound: none.

## Open questions

- Do students distinguish the vineyard's steadier biennial swing from apples without a side-by-side?
- Is the training-style choice legible at the profile, or does it need a comparison row?
- What makes a multi-year save worth planning when a single run ends before vintage?

## Acceptance criteria

- [ ] A student can establish and care for a vineyard without reading JSON or a tool name.
- [ ] Establishment cost, NAV and years to bearing are shown before commitment, with the best-case fruit value for comparison.
- [ ] The game says plainly that no grape sale is possible in one 365-day run.
- [ ] Prune and thin respect the window and once-per-year rules, with the window visible when closed.
- [ ] The training system changes both cost and expected yield, shown at the choice.
- [ ] Alerts are actionable and block history persists.
- [ ] Removal credits salvage once and clears NAV.
- [ ] No raw tool name, block id or lot id appears on the card or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The vintage timeline scrolls inside its own region at 360 px with no page overflow, and its accessible name matches its visible text.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:114-200`, `1470-1518`).
- NAV basis versus removal resale is a scoring detail; the UI displays the engine's numbers.
- The bearing-age gate and the one-year horizon are engine rules (`perennial-blocks.ts:111`, `1559-1562`).
- Frost and chilling come from the weather system (`agronomy.ts:1378`).
