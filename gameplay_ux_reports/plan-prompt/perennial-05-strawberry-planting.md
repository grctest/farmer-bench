# Strawberry planting - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/perennial-05-strawberry-planting.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - strawberry really is the one in-year perennial: its profile bears in year 1 (`perennial-blocks.ts:190`), the engine harvests it in the establishment year after the establishment day and mints a graded fruit lot, and the sale settles that lot at book value. The engine also tags the lot with `provisional`, a 50% haircut and the un-haircut value (`perennial-blocks.ts:1064-1080`), and the sale repeats them (`1234-1245`). No old gap is fully fixed. No dashboard surface carries an Estimate badge or the benchmark sentence, the lot card has no Sell and no provisional fields (`perennial-plan.ts:36-43`, `430-457`; `perennial-desk.tsx:494-528`), the harvest receipt drops the lot id and grade while printing the haircut and pre-haircut value as settled rows, the Shop has no fast-bearing profile or ribbon, and the $6,000-per-acre establishment with its NAV is invisible until the Market desk's asset-sales slice.

## What the prompt asks for

- Strawberry as the only in-year perennial: one-year bearing, harvestable inside a 365-day run.
- Its yield and price marked as provisional - an "unverified estimate" badge wherever they appear, never a bare number.
- The same care rhythm as the other blocks: dormant prune window 340-60, thin to 90-150, once each.
- 400 chill hours shown as a modest sleep requirement.
- The full chain: establish, care, harvest at grade, mint a fruit lot, sell, reconcile the margin.
- NAV and removal visible even for a fast crop.
- Guided Farm: a strawberry profile in the Shop with a "Fast-bearing" ribbon, a Strawberry block card on the map, prune/thin alerts, a harvest suggestion, a fruit-lot card in the inbox.
- Manual: More Tools > Perennials and > Sales, block and lot pickers, Records > Fields > Orchard.
- AI cockpit: the model's full in-year cycle (establish, prune, thin, harvest, sell) with the provisional figures flagged.
- A profile card, an Estimate chip with a tooltip, a block card (age, chill, dial, chips, harvest readiness, NAV), a harvest card (pounds, grade mix, lot id, estimated value with the flag), a sale card (lot, buyer, price, net) and an empty state.
- Warnings: window missed, already pruned or thinned, crop load out of band, cooler full, lien; provenance on every yield or price.
- In-dialog receipts for establish, harvest and sale, and the deal visible before each commitment.
- Failure language for a non-empty field, short cash, a closed window, a duplicate thin, a not-ready harvest and a lien-held lot; a refused action keeps the block and lot untouched.
- Accessibility: the Estimate badge as text plus icon with a keyboard-reachable explanation, the window as a calendar band, the dial with a numeric field, tabular pounds/grade/money, reduced motion, 360 px stacking, 44 px targets and an Estimate chip whose name includes "estimate".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strawberry profile in the Shop | no | no | n/a | Shop tabs exclude perennials (`shop-dialog.tsx:17-32`); Perennials is an Office tab (`office-dialog.tsx:115-118`, `273`) |
| Fast-bearing ribbon | no | no | no | No ribbon or fast-bearing copy anywhere; the profile exists only as `PERENNIAL_PROFILES.strawberry` (`perennial-blocks.ts:183-198`) and the one-year comment (`178-182`) |
| In-year bearing and harvest | yes | yes | partial | `bearingAgeYears: 1` (`perennial-blocks.ts:190`); harvest gate (`980-987`); harvest button (`perennial-desk.tsx:627-633`) |
| Provisional badge on yield and price | no | no | no | The lot carries `provisional`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` (`perennial-blocks.ts:1064-1080`), but the lot card reads only product, quantity and value (`perennial-plan.ts:430-457`; `perennial-desk.tsx:494-528`) |
| Provisional disclosure in the profile | no | no | no | `get_perennial_profiles` publishes it (`registry/perennial-blocks.ts:593-595`); no surface reads it, and the frontend never calls the tool |
| Prune 340-60, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:524-535`); button not window-aware (`perennial-desk.tsx:554-559`, `624-626`) |
| Thin days 90-150, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:582-587`); target 75 (`192`); input cap 100 (`579`) |
| Chill hours (400 h) | no | no | no | `chillHours: 400` (`perennial-blocks.ts:185`) is not projected (`observe.ts:1185-1201`); no block accumulation |
| Harvest mints a graded lot | yes | yes | partial | Grade from the quality factor (`perennial-blocks.ts:1017-1024`); lot minted (`1064-1094`); no harvest card in the UI |
| Sell the lot | partial | yes | partial | `sell_perennial_fruit` (`registry/perennial-blocks.ts:422-440`); lot cards have no Sell (`perennial-desk.tsx:494-528`), only the desk quick action with a lot picker (`entity-options.ts:352-371`) |
| Harvest suggestion | no | n/a | n/a | `buildSuggestions` has no perennial branch (`suggestions.ts:103-463`) |
| Fruit-lot inbox card | no | no | no | Lots appear in the desk panel only (`perennial-desk.tsx:494-528`) |
| NAV and removal on the card | no | partial | no | The block projection has no value (`observe.ts:1185-1201`); structure resale appears in Market > Asset sales (`observe-views.ts:1880-1900`) and removal data (`perennial-blocks.ts:1451-1461`) |
| AI in-year cycle shown | no | n/a | partial | Perennial tools fall to `other` except harvest/sale (`decision-trace.ts:5-103`); counts and error codes only (`decision-trace-panel.tsx:150-249`) |
| Estimate chip keyboard-openable | no | no | no | No chip exists; the limitation text lives only on the engine constant (`perennial-blocks.ts:206-213`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The provisional flag stops at the engine boundary.** The lot persists `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and the pre-haircut value (`perennial-blocks.ts:1064-1080`) and the sale repeats them (`1234-1245`), but `FruitLot` has no such field (`perennial-plan.ts:36-43`, `430-457`) and the lot card shows value only (`perennial-desk.tsx:494-528`).
- **The 50% haircut is invisible.** The value is the un-haircut value times `(1 - 50%)` from the source-register tolerance (`perennial-blocks.ts:215-231`; `source-register.ts:1424-1439`), so comparing `14,000 lb at $1.10` with the lot value shows a large unexplained discount.
- **No Estimate chip or explanation.** The prompt's tooltip has no counterpart; the limitation sentence exists (`perennial-blocks.ts:206-213`) but is not surfaced.
- **No harvest card.** Harvest returns pounds, grade, lot id, value, quality factor and the provisional block (`perennial-blocks.ts:1095-1116`); the shared receipt (`action-dialog.tsx:984-1008`) keeps only settlement-shaped keys (`settlement-preview.ts:63-64`), so it prints quantity, value, haircut percent and pre-haircut value as settled rows while dropping the lot id and grade (`120-127`), and the `provisional` boolean is dropped entirely.
- **Fruit lots have no Sell.** The sale is reachable only through the desk quick action (`perennial-desk.tsx:667-687`) with a lot picker whose label is `product · quantity unit (id)` - no grade, no Estimate flag (`entity-options.ts:352-371`).
- **No harvest suggestion.** The suggestion engine never looks at blocks (`suggestions.ts:103-463`).
- **Chill is not metered.** 400 h (`perennial-blocks.ts:185`) is not in the projection (`observe.ts:1185-1201`) and has no block accumulation.
- **Window alerts bypass the engine.** They parse record fields (`perennial-plan.ts:459-514`) instead of `perennialBlockAlerts` (`perennial-blocks.ts:1678-1717`).
- **Prune/thin are not window-aware.** The buttons check availability only (`perennial-desk.tsx:554-559`, `624-626`) and a closed window returns a generic `PRECONDITION_FAILED` (`language.ts:46-47`).
- **The thin band is a day window.** 90-150 is `thinStartDay`/`thinEndDay` (`perennial-blocks.ts:188-189`); the target is 75 (`192`) and the cap is 100 (`579`).
- **NAV is missing from the block card.** The $6,000/acre structure (`perennial-blocks.ts:193`, `278-292`) has no value line in the block view.
- **No fast-bearing teaching.** The hub empty state is a generic sentence (`perennial-desk.tsx:531-535`), not the prompt's fastest-way-to-learn line, and there is no "only block that pays this year" framing.
- **The AI trace cannot show the in-year cycle.** It splits establish/prune/thin into `other` and harvest/sale into crops and market (`decision-trace.ts:5-103`).
- **(new) The card says "Bearing" and offers Harvest on the establishment day, which the engine refuses.** `perennialBlockView` sets bearing from `yearsToBearing === 0` (`perennial-blocks.ts:1555-1558`) and even names harvest as the next tool (`1593-1595`); the projection publishes that (`observe-alerts.ts:3910-3919`); the desk enables Harvest when the bearing line starts with "Bearing" (`perennial-desk.tsx:545-550`, `627-633`); but `harvestBlock` rejects the establishment day (`perennial-blocks.ts:982-987`).
- **(new) The strawberry field draws as fallow on the farm map.** Field cards read top-level crop keys (`farm-board.tsx:130-196`; `view-model.ts:171-176`) and a pure block publishes only a nested `perennialBlock` (`observe-views.ts:3345-3352`; `observe-alerts.ts:3903-3930`), so the tile says "fallow" (`farm-board.tsx:183`).
- **(new) The full in-year chain can exhaust the owner-hour budget.** Establish 4 + prune 2 + thin 2 + harvest 3 = 11 of the 12 owner hours in a day (`registry/perennial-blocks.ts:30-33`; `labor.ts:522-525`; `labour.json:25`), before any other chore; the forms show no hour cost and a refusal reads `OWNER_HOURS_EXCEEDED` (`language.ts:841`).
- **(new) Skipping prune silently costs 15% of the quality factor.** A missing season prune multiplies the factor by 0.85 (`perennial-blocks.ts:1477-1483`), which can drop a strawberry lot from US No. 1 to US No. 2 (`1017-1024`), and no surface explains that price.

## Proposed UX

- **Strawberry block card:** `Strawberry planting · F-1 · 2 ac`, `Year 1 of 1 - bears this run`, `Harvest ready`, `Chill 160 / 400 h (estimate)`, `Crop load 75% - target 75%`, `NAV $12,000 · removal $2,400`.
- **Fast-bearing ribbon:** a small `Fast-bearing` tag on the profile and the block card header, with the sentence `The only block that can pay this year` and a second line `Yield and price are provisional estimates`.
- **Estimate chip:** a `◔ Estimate` chip beside every provisional number - profile yield, price, harvest value, sale price - focusable, opening on Enter: `Yield and price are a provisional benchmark, not a verified market. The lot value is haircut 50% to $X from $Y`.
- **Harvest card:** `Expected 28,000 lb · grade mix pending` with `grading` instead of `0 lb` until the lot mints, then `FRUIT-F-1-0 · Grade US No. 1 · 26,400 lb · value $14,520 (Estimate) · pre-haircut $29,040`.
- **Sale card:** `Lot FRUIT-F-1-0 · 26,400 lb · buyer instant · $14,520 net` with the Estimate chip removed only when the settled net replaces the estimate.
- **Care chips:** `Prune due - window day 340 (Dec 6) to 60 (Mar 1)` and `Thin due - window day 90-150`; outside the window a disabled button carries the dates and a `Schedule` secondary.
- **Block card NAV:** `Book value $12,000 · removal would pay $2,400`, explained in one sentence.
- **Empty state:** `No strawberry planting. It is the fastest way to learn the orchard tools.`
- **Primary flow:** establish -> prune -> thin -> harvest (count-up to the exact pounds, level 3) -> lot card mints with the chip -> sell -> margin line reconciles.

## Data and server needs

- Carry `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` into the fruit-lot record projection and the lot card (`perennial-blocks.ts:1064-1080`, `1234-1245`).
- Publish `provisional` and the limitation sentence for the strawberry profile through the established action metadata (`perennial-blocks.ts:206-213`; `registry/perennial-blocks.ts:593-595`).
- Publish `chillHoursRequired` (400) and any accumulated chill on the block projection (`observe.ts:1185-1201`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:109-134`).
- Publish NAV basis, structure resale and the difference (`perennial-blocks.ts:278-292`).
- Publish harvest readiness (`nextHarvestYearIndex`, `bearsWithinHorizon`) and the establishment-day guard (`perennial-blocks.ts:982-987`) so the button can say `Matures in 6 days` instead of a hardcoded year or a false "Bearing".
- Add a `perennial` suggestion branch for a ready harvest or open care window (`suggestions.ts:103-463`).
- Add a perennial domain to the trace grouping (`decision-trace.ts:5-103`).

## Accessibility

- The Estimate chip is text plus icon, focusable, and opens its explanation on Enter; its accessible name includes `estimate`.
- The window is a calendar band with text dates; `WorkWindowStrip` already pairs the band with a sentence (`work-window-strip.tsx:43-69`).
- The crop-load control is paired with a numeric field.
- Pounds, grade and money are tabular with units (`lb`, `US No. 1`, `$`).
- Reduced motion stops the berry animation and the harvest count-up lands directly on the final value.
- At 360 px the profile, harvest and sale cards stack in one column with no horizontal overflow, and action targets stay at least 44 px - the block-hub buttons are `size="sm"`, 28 px tall (`perennial-desk.tsx:569`; `button.tsx:21-26`).

## Player mental model and learnability

- **Prerequisites:** the player can read a block card and knows a perennial is normally a multi-year asset.
- **Likely misconception:** "provisional" means the numbers are made up. The Estimate chip must explain that it is a benchmark, not a verified market, and the harvest card must carry the same flag.
- **First success:** establish, prune in the 340-60 window, thin toward 75%, harvest and sell one graded lot in the same run.
- **Teaching order:** the profile with the fast-bearing ribbon -> establishment -> prune and thin -> harvest and grade -> sale and margin.
- **Safe practice:** a refused action keeps the block and lot untouched (`perennial-blocks.ts:977-999`), so the whole chain can be retried.

## Usability risks

- **Reading the provisional yield as guaranteed** - prevention: the Estimate chip travels with every yield and price, never a bare number; recovery: the chip explains the benchmark source and the haircut.
- **Skipping prune or thin because harvest seems close** - prevention: chips show what is still due before harvest and the card states the 15% prune penalty; recovery: a missed window is explained with the next step.
- **Selling a lien-pledged lot (trust risk)** - prevention: the lot card shows any lien and the sale preview repeats it; recovery: a `Release the lien` path is offered (`perennial-blocks.ts:1182-1185`).
- **A disabled Harvest with an invisible reason** - prevention: before maturity the button reads `Matures in 6 days` with the date; recovery: the block shows the readiness state.
- **The estimate read as a settled price** - prevention: the badge stays on every number, including the sale price, until the buyer's price settles it; recovery: the sale receipt shows the actual net.
- **A harvest read as zero while grading is pending** - prevention: the card says `grading` rather than `0 lb`; recovery: the lot card appears with the graded pounds.
- **(new) Harvest offered on the establishment day** - prevention: the card must apply the same establishment-day guard as the engine; recovery: the NOT_BEARING sentence (`language.ts:771-772`).
- **(new) Running out of owner hours mid-chain** - prevention: show each action's owner hours and today's remaining budget in the form; recovery: `end_day` (`registry/perennial-blocks.ts:59`).

## Emotional experience and pacing

- **Before:** excitement - the only orchard that pays this year.
- **During:** busy and hands-on - care tasks, then a picking peak.
- **After:** satisfaction at a full cycle with a real sale, tempered by honest provisional numbers.
- **Peak and ending:** the harvest that mints a graded lot is the peak; the sale and margin reconciliation is the ending.

## Juice and feedback moments

- **Harvest** (level 3): pounds count up to the exact value and the lot card mints with its id and Estimate chip; reduced motion: final values with a highlight; sound: berry patter, opt-in.
- **Sale** (level 2): proceeds post once and the season margin line settles; reduced motion: static figures; sound: cash register, opt-in.
- **Estimate chip** (level 1): expands to the benchmark explanation on focus; reduced motion: same; sound: none.

## Open questions

- Do students understand "provisional" after one tooltip, or does it need a second touchpoint at the sale?
- Is the prune-and-thin rhythm on a one-year crop useful teaching or just ceremony?
- Should strawberries be the tutorial crop for all perennials, given the long waits of the others?

## Acceptance criteria

- [ ] A student can run a full strawberry cycle - establish, care, harvest, sell - without reading JSON or a tool name.
- [ ] The provisional yield and price are marked wherever they appear, including the harvest value and sale price.
- [ ] Cost and NAV are shown before establishment.
- [ ] Prune and thin respect the window and once-per-year rules, with the window shown when closed.
- [ ] Harvest mints a graded lot and the sale posts proceeds once; the lot id and grade appear in the receipt.
- [ ] Alerts are actionable and history persists.
- [ ] Removal credits salvage once and clears NAV, with both figures previewed.
- [ ] No raw tool name, block id or lot id appears on the cards or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted.
- [ ] The deal - cost and NAV at establish, expected pounds at harvest, price and net at sale - is visible before each commitment, and each step ends in an in-dialog receipt.
- [ ] The cards stack at 360 px without horizontal overflow, 44 px targets hold, and the Estimate chip is keyboard-openable and axe-clean with a name that says "estimate".

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:113-199`, `1465-1515`).
- The provisional yield and price are catalog estimates; the UI must not present them as verified (`perennial-blocks.ts:206-231`).
- NAV basis versus resale is a scoring detail (`scoring.ts:790-796`).
- Frost exposure for tender crops comes from the weather and water-rights systems (`observe.ts:1232-1244`; `perennial-blocks.ts:690-718`).
