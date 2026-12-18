# Vineyard grape - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/perennial-02-vineyard-grape.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Perennial desk can show a vineyard block with crop, acres, age, bearing state from the engine's `yearsToBearing`, crop load against the 70% engine target, prune/thin/harvest buttons, a five-row vintage table, fruit lots and record-derived window strips, and the inbox raises a per-block payback alert that names the bearing year, the one-year run horizon and realizable against establishment value (`observe-alerts.ts:1112-1143`). No old gap is fully fixed: the alert states the payback the previous report called unsaid, but the $22,000-per-acre premium is still never shown beside the $6,400-per-acre realizable fruit value the profiles tool already computes, the three-year wait is a hardcoded year-4 tooltip, the 700-hour chill requirement has no meter, the 0.07 biennial swing - the lightest in the game - is unexplained, and the vintage "timeline" is a record dump with no columns or current-year marker.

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
| Perennials profile in the Shop | no | no | n/a | Shop tabs exclude perennials (`shop-dialog.tsx:17-32`); Perennials is an Office tab (`office-dialog.tsx:115-118`, `273`) |
| Vineyard block card with row graphic | partial | yes | no | Block hub cards have no crop art (`perennial-desk.tsx:530-640`); the block board groups records (`268-302`) |
| Age tracker, chill meter, crop-load dial | partial | partial | no | `Age: 1 yr` (`perennial-plan.ts:211-215`), chill only if a record carries it (`217-258`), load with `engine target 70%` (`260-297`); no dial |
| Honest horizon this run | partial | partial | partial | Harvest disabled with hardcoded year 4 (`perennial-desk.tsx:627-633`), but grapes bear in year 3 (`perennial-blocks.ts:137`); `bearsWithinHorizon` is projected (`observe-alerts.ts:3911-3914`) and unread; the inbox payback alert states it (`observe-alerts.ts:1112-1143`) |
| Premium versus realizable value | no | no | no | $22,000/ac establishment (`perennial-blocks.ts:140`) against 8,000 lb at 80¢ (`143-144`); `realizableValueCentsPerAcre` is published by the profiles tool (`registry/perennial-blocks.ts:586-588`) and no frontend calls it |
| Prune 345-60, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:524-535`); button availability only (`perennial-desk.tsx:554-559`, `624-626`); generic rejection (`language.ts:46-47`) despite `expectedWindow` in the tool result (`registry/perennial-blocks.ts:129-133`, `288-292`) |
| Thin to the load band, once | partial | partial | partial | Window is days 110-170 (`perennial-blocks.ts:135-136`); target 70 (`139`); input capped at 100 (`579`); shared Thin button (`perennial-desk.tsx:557-559`) |
| Vintage timeline with this run lit | partial | partial | no | Table of the last five year/vintage rows (`perennial-desk.tsx:401-449`; `perennial-plan.ts:402-428`); no columns, no current-year highlight, no per-row sentence |
| Training style with cost and yield effect | partial | partial | no | Factors exist (`perennial-blocks.ts:242-252`), published only by `get_perennial_profiles` (`registry/perennial-blocks.ts:596-602`); the establish form turns `cropId` into a select of annual crops (`entity-options.ts:190-192`; `action-catalog.ts:2118-2185`) and `trainingSystem` is free text (no entry in `action-fields.ts`) |
| NAV card in Holdings | no | partial | no | Holdings has no structure section (`holdings-card.tsx:257-350`); the structure feeds the NAV bucket (`scoring.ts:790-796`) and appears in Market > Asset sales (`observe-views.ts:1880-1900`; `market-desk.tsx:1349-1353`) |
| Biennial note (0.07, the lightest) | no | no | no | Applied in `perennialBlockFactor` (`perennial-blocks.ts:1500-1505`); no UI mentions it |
| Not-bearing panel | no | no | no | Only a disabled harvest tooltip (`perennial-desk.tsx:627-633`) |
| Window alerts with actions | partial | partial | no | Record-derived alerts with `WorkWindowStrip` (`perennial-desk.tsx:451-492`; `perennial-plan.ts:459-514`); inbox alerts carry a tool link (`game-ui.tsx:99-115`) but no schedule |
| Harvest and fruit lot | yes | yes | partial | Harvest gate (`perennial-blocks.ts:977-999`); lot minted (`1064-1094`); lots panel (`perennial-desk.tsx:494-528`) |
| AI trace of vineyard plan | no | no | partial | Perennial tools fall to `other` except harvest (crops) and fruit sale (market) (`decision-trace.ts:5-103`); counts and error codes only (`decision-trace-panel.tsx:150-249`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The premium never meets its payoff.** The profile pairs $22,000/acre (`perennial-blocks.ts:140`) with 8,000 lb at 80¢ (`143-144`), yet no surface shows the $6,400/acre realizable value that `get_perennial_profiles` computes (`registry/perennial-blocks.ts:586-588`) or that `get_perennial_status` computes per block (`642-649`), so the most expensive block looks like the best without the comparison.
- **Payback beyond the horizon is only half said.** The status tool flags `paybackBeyondHorizon` (`registry/perennial-blocks.ts:658-689`) and the desk shows nothing, but the inbox carries a payback alert with `horizon ends before bearing` and realizable versus establishment (`observe-alerts.ts:1112-1143`); the dedicated `perennialPayback` slice (`observe.ts:2835`, `4483`) is unread by the frontend.
- **The horizon is hardcoded.** Harvest says year 4 for a year-3 crop (`perennial-desk.tsx:627-633` versus `perennial-blocks.ts:137`).
- **The vintage timeline is a record dump.** It is a four-column table of year/status/yield/price sliced to five rows (`perennial-desk.tsx:401-449`; `perennial-plan.ts:402-428`) with no columns per year, no "this run" marker and no sentence per row.
- **The steadiest swing is invisible.** Grape's 0.07 (`perennial-blocks.ts:138`) is the lightest biennial penalty, a genuine selling point, and no copy mentions it.
- **Chill cannot be metered.** 700 h (`perennial-blocks.ts:132`) is not in the field projection (`observe.ts:1185-1201`) or the profiles tool (`registry/perennial-blocks.ts:562-607`), and no block accumulation exists.
- **Training style is a raw text field.** `trainingSystem` has no option set, and `cropId` options come from the annual crop catalog (`entity-options.ts:190-192`; `observation.ts:5877-5904`, `6162`), so grape may not even be selectable.
- **Window alerts bypass the engine.** They scan record fields (`perennial-plan.ts:459-514`) instead of `perennialBlockAlerts` (`perennial-blocks.ts:1678-1717`); the panel is empty for a normal block record.
- **No NAV, no salvage story on the card.** The block value exists as a structure (`perennial-blocks.ts:480-487`) but is not shown with the block (`perennial-plan.ts:299-306`); removal figures live in the result (`perennial-blocks.ts:1451-1461`).
- **No not-bearing panel, no glossary.** The only explanation is a disabled button (`perennial-desk.tsx:627-633`); the glossary has no vineyard, vintage or crop-load entry (`glossary.ts:51-56`).
- **The AI trace splits one workflow.** Establish/prune/thin land in `other`, harvest in crops, fruit sale in market (`decision-trace.ts:5-103`), so a model's vineyard plan cannot be read as one story.
- **(new) The vineyard field draws as fallow on the farm map.** Field cards read top-level crop keys (`farm-board.tsx:130-196`; `view-model.ts:171-176`) and a pure block publishes only a nested `perennialBlock` (`observe-views.ts:3345-3352`; `observe-alerts.ts:3903-3930`), so the tile says "fallow" (`farm-board.tsx:183`).
- **(new) The block projection is richer than the card.** `perennialBlockView` already knows the next tool, horizon and harvest year (`perennial-blocks.ts:1555-1600`); the projection publishes `horizonYears`, `bearsWithinHorizon`, `nextHarvestYearIndex`, `lastPruneYearIndex`, `lastThinYearIndex` and `enablingTool` (`observe-alerts.ts:3908-3927`) and the card shows only crop load, target and bearing.
- **(new) Owner hours are charged invisibly.** Establish/prune/thin/harvest/remove cost 4/2/2/3/2 owner hours (`registry/perennial-blocks.ts:30-33`) against a 12-hour day (`labor.ts:522-525`; `labour.json:25`), with `OWNER_HOURS_EXCEEDED` (`language.ts:841`) and no hour cost in the forms.

## Proposed UX

- **Vineyard block card:** `Vineyard · F-2 · 4 ac`, `Year 1 of 3`, `Chill 340 / 700 h (estimate)`, `Crop load 70% - target 70%`, `NAV $88,000 · removal would pay $17,600`, and one primary action. A thin row-stripe motif on the block badge echoes the rows without a map asset.
- **Profile card in the Shop:** `Vineyard - 700 chill h - bears year 3 - $22,000/ac - 8,000 lb/ac at 80¢/lb - best case $6,400/ac of fruit - dormant 345-60 - thin window 110-170`.
- **Honest economics line:** `This run is one year. Vines first crop in year 3; this block builds NAV, not wine.` sourced from `bearsWithinHorizon`.
- **Vintage timeline:** three columns `Year 1 planted · Year 2 trained · Year 3 first crop`, with the current year lit, the caption `This run is one step on a longer road`, and each column readable as text (`Year 1: established, no fruit`).
- **Crop-load control:** numeric field plus words `110-170% is the engine's thin day window; the scoring target is 70%; input caps at 100%`.
- **Biennial note:** `Vines swing least of the orchards - a heavy year costs about 7% next year, not 18%.` (`perennial-blocks.ts:138`, `1500-1505`).
- **Establish dialog:** crop cards with chill, bearing year, cost and best-case fruit value per acre; training style options with cost and yield side by side; preview `Cost $88,000 · cash after $62,000 · NAV added $88,000 · first crop year 4 · cannot pay back this run`.
- **Prune/thin actions:** disabled outside the window with `Opens day 345 (Dec 11) · closes day 60 (Mar 1)` and `Schedule it`; inside, `Prune due - 20 days left`.
- **NAV card:** `Book value $88,000 · removal pays $17,600 · the gap is accumulated wear, not a loss`.
- **Primary flow:** Shop profile -> establish -> prune in winter -> thin in the 110-170 day window -> inspect NAV and the vintage timeline -> keep for a later run.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and a fraction on the block projection (`observe.ts:1185-1201`); add them to `get_perennial_profiles` (`registry/perennial-blocks.ts:562-607`).
- Publish `realizableValueCents`, `establishmentCostCents` and `paybackBeyondHorizon` on the block projection - the status tool already computes them (`registry/perennial-blocks.ts:642-689`) - and surface the existing `perennialPayback` slice (`observe.ts:4483`) in Guided Farm.
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:109-134`).
- Publish pruning and thinning stamps as booleans (from `lastPruneYearIndex`/`lastThinYearIndex`, already projected at `observe-alerts.ts:3917-3918`).
- Publish NAV basis, structure resale and the difference on the block projection (`perennial-blocks.ts:278-292`).
- Publish training-style factors in the establish action metadata (`perennial-blocks.ts:242-252`) and offer the perennial crop ids in the `cropId` control.
- Add a perennial domain to the trace grouping (`decision-trace.ts:5-103`).

## Accessibility

- The dormant window is a calendar band with text dates as well as day numbers; `WorkWindowStrip` already gives the band a text twin (`work-window-strip.tsx:43-69`).
- The crop-load control has a numeric field and the window/target in words.
- The vintage timeline is keyboard-navigable and reads as `Year 1: established, no fruit`, matching its visible text; the table sits in an `overflow-auto` region so it scrolls inside itself rather than widening the page (`perennial-desk.tsx:405`).
- Chill progress has a text value and an `estimate` label.
- Reduced motion stops the vine-row animation; no vine animation exists yet.
- Every action target is at least 44 px; the block-hub buttons are `size="sm"`, 28 px tall (`perennial-desk.tsx:569`; `button.tsx:21-26`).

## Player mental model and learnability

- **Prerequisites:** the player has seen an orchard block or read the perennials tutorial, and knows a perennial is an asset.
- **Likely misconception:** the priciest block should pay soonest. The profile must state $22,000/acre and year 3 together, with the $6,400/acre fruit value, and the vintage timeline must show where this run sits.
- **First success:** establish a vineyard, then prune it in the dormant window and see the chip update.
- **Teaching order:** profile and cost -> establishment and NAV -> the winter prune -> thinning to the window -> the age tracker -> the vintage timeline.
- **Safe practice:** a failed establishment changes nothing (`perennial-blocks.ts:397-509`), and the block can be inspected without spending.

## Usability risks

- **Expecting a first vintage this run** - prevention: the not-bearing panel says year 1 is the asset, not the fruit; recovery: the vintage timeline shows the later crop year.
- **Pruning after the window closes** - prevention: the window band is on the card and the action disables outside it; recovery: `Schedule it` queues the prune.
- **Thinning outside the band** - prevention: the control shows days 110-170 and the 70% target in words; recovery: the card explains the yield-factor effect.
- **Confusing NAV with resale (trust risk)** - prevention: the NAV line and removal salvage appear as separate labelled rows; recovery: the removal preview states both numbers and the receipt posts the actual salvage (`perennial-blocks.ts:1451-1461`).
- **(new) Never seeing the premium's arithmetic** - prevention: show $22,000/ac establishment beside $6,400/ac best-case fruit in the profile and establish preview; recovery: the status tool's realizable-minus-establishment line.
- **(new) Losing owner hours to a refused care action** - prevention: show hours per action and hours left today; recovery: `end_day` (`registry/perennial-blocks.ts:59`).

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

- [ ] A student can establish and care for a vineyard without reading JSON or a tool name, with grape selectable in the crop control.
- [ ] Establishment cost, NAV and years to bearing are shown before commitment, with the best-case fruit value for comparison.
- [ ] The game says plainly that no grape sale is possible in one 365-day run.
- [ ] Prune and thin respect the window and once-per-year rules, with the window visible when closed.
- [ ] The training system changes both cost and expected yield, shown at the choice.
- [ ] Alerts are actionable and block history persists.
- [ ] Removal credits salvage once and clears NAV, with both figures previewed.
- [ ] No raw tool name, block id or lot id appears on the card or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The vintage timeline scrolls inside its own region at 360 px with no page overflow, and its accessible name matches its visible text.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:113-199`, `1465-1515`).
- NAV basis versus removal resale is a scoring detail (`scoring.ts:790-796`); the UI displays the engine's numbers.
- The bearing-age gate and the one-year horizon are engine rules (`perennial-blocks.ts:104-110`, `1555-1557`).
- Frost and chilling come from the weather system (`observe.ts:1232-1244`; `perennial-blocks.ts:690-718`).
