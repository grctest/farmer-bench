# Strawberry planting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-05-strawberry-planting.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - strawberry really is the one in-year perennial (one-year bearing, harvestable in a 365-day run) and the engine tags its lot with `provisional`, a 50% haircut and the un-haircut value, but no dashboard surface carries an Estimate badge, the lot card has no Sell, the Shop has no fast-bearing profile or ribbon, and the $6,000-per-acre establishment with its NAV is invisible until the structure list.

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
| Strawberry profile in the Shop | no | no | n/a | Shop tabs exclude perennials (`shop-dialog.tsx:9-22`); Perennials is an Office tab (`office-dialog.tsx:103-106`, `261`) |
| Fast-bearing ribbon | no | no | no | No ribbon or fast-bearing copy anywhere; the profile is only `PERENNIAL_PROFILES.strawberry` (`perennial-blocks.ts:184-199`) |
| In-year bearing and harvest | yes | yes | partial | `bearingAgeYears: 1` (`perennial-blocks.ts:191`); harvest gate (`987-993`); harvest button (`perennial-desk.tsx:633-639`) |
| Provisional badge on yield and price | no | no | no | The lot carries `provisional`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` (`perennial-blocks.ts:1078-1085`), but the lot card reads only product, quantity and value (`perennial-plan.ts:428-455`; `perennial-desk.tsx:496-530`) |
| Provisional disclosure in the profile | no | no | no | `get_perennial_profiles` publishes it (`registry/perennial-blocks.ts:592-594`); no surface reads it |
| Prune 340-60, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:525-536`); button not window-aware (`perennial-desk.tsx:555-560`, `631`) |
| Thin days 90-150, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:583-588`); target 75 (`193`); input cap 100 (`580`) |
| Chill hours (400 h) | no | no | no | `chillHours: 400` (`perennial-blocks.ts:186`) is not projected (`observe.ts:1202-1218`); no accumulation |
| Harvest mints a graded lot | yes | yes | partial | Grade from the quality factor (`perennial-blocks.ts:1023-1030`); lot minted (`1070-1099`); no harvest card in the UI |
| Sell the lot | partial | yes | partial | `sell_perennial_fruit` (`registry/perennial-blocks.ts:421-450`); lot cards have no Sell (`perennial-desk.tsx:496-530`) |
| Harvest suggestion | no | n/a | n/a | `buildSuggestions` has no perennial branch (`suggestions.ts:100-462`) |
| Fruit-lot inbox card | no | no | no | Lots appear in the desk panel only (`perennial-desk.tsx:496-530`) |
| NAV and removal on the card | no | partial | no | The block projection has no value (`perennial-blocks.ts:1528-1606`); salvage via `get_perennial_status` (`registry/perennial-blocks.ts:637-689`) and the structure list (`observe-views.ts:1864-1874`) |
| AI in-year cycle shown | no | n/a | partial | Perennial tools fall to `other` except harvest/sale (`decision-trace.ts:20-90`); counts and error codes only (`decision-trace-panel.tsx:163-238`) |
| Estimate chip keyboard-openable | no | no | no | No chip exists; the constant's limitation text is only on the engine object (`perennial-blocks.ts:207-214`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The provisional flag stops at the engine boundary.** The lot persists `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and the pre-haircut value (`perennial-blocks.ts:1078-1085`) and the sale repeats them (`1153-1156`), but `FruitLot` has no such field (`perennial-plan.ts:34-41`, `428-455`) and the lot card shows value only (`perennial-desk.tsx:496-530`).
- **The 50% haircut is invisible.** The value is the un-haircut value times `(1 - 50%)` from the source-register tolerance (`perennial-blocks.ts:216-232`; `catalog/source-register.ts:1423-1437`), so comparing `14,000 lb at $1.10` with the lot value shows a large unexplained discount.
- **No Estimate chip or explanation.** The prompt's tooltip has no counterpart; the limitation sentence exists (`perennial-blocks.ts:207-214`; `catalog/provisional.ts:889-899`) but is not surfaced.
- **No harvest card.** Harvest returns pounds, grade, lot id, value, quality factor and the provisional block (`perennial-blocks.ts:1101-1123`), and the UI shows only the generic outcome receipt, whose detail values print as raw strings (`outcome-banner.tsx:596-607`).
- **Fruit lots have no Sell.** The sale is reachable only through a generic quick action (`perennial-desk.tsx:673-693`), not from the lot.
- **No harvest suggestion.** The suggestion engine never looks at blocks (`suggestions.ts:100-462`).
- **Chill is not metered.** 400 h (`perennial-blocks.ts:186`) is not in the projection (`observe.ts:1202-1218`) and has no weather accumulation.
- **Window alerts bypass the engine.** They parse record fields (`perennial-plan.ts:458-511`) instead of `perennialBlockAlerts` (`perennial-blocks.ts:1695-1720`).
- **Prune/thin are not window-aware.** The buttons check availability only (`perennial-desk.tsx:555-560`, `631-632`) and a closed window returns a generic `PRECONDITION_FAILED` (`language.ts:41-42`).
- **The thin band is a day window.** 90-150 is `thinStartDay`/`thinEndDay` (`perennial-blocks.ts:189-190`); the target is 75 (`193`) and the cap is 100 (`580`).
- **NAV is missing from the block card.** The $6,000/acre structure (`perennial-blocks.ts:194`, `280-293`) has no value line in the block view (`1528-1606`).
- **No not-bearing/empty-state teaching.** The hub empty state is a generic sentence (`perennial-desk.tsx:533-537`), not the prompt's fastest-way-to-learn line.
- **The AI trace cannot show the in-year cycle.** It splits establish/prune/thin into `other` and harvest/sale into crops and market (`decision-trace.ts:20-90`).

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

- Carry `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` into the fruit-lot record projection and the sale receipt (`perennial-blocks.ts:1078-1085`, `1153-1156`).
- Publish `provisional` and the limitation sentence for the strawberry profile through the established action metadata (`perennial-blocks.ts:207-214`; `registry/perennial-blocks.ts:592-594`).
- Publish `chillHoursRequired` (400) and any accumulated chill on the block projection (`observe.ts:1202-1218`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:110-134`).
- Publish NAV basis, structure resale and the difference (`perennial-blocks.ts:280-293`).
- Publish harvest readiness (`nextHarvestYearIndex`, `bearsWithinHorizon`) so the button can say `Matures in 6 days` instead of a hardcoded year.
- Add a `perennial` suggestion branch for a ready harvest or open care window (`suggestions.ts:100-462`).
- Add a perennial domain to the trace grouping (`decision-trace.ts:20-90`).

## Accessibility

- The Estimate chip is text plus icon, focusable, and opens its explanation on Enter; its accessible name includes `estimate`.
- The window is a calendar band with text dates.
- The crop-load dial is paired with a numeric field.
- Pounds, grade and money are tabular with units (`lb`, `US No. 1`, `$`).
- Reduced motion stops the berry animation and the harvest count-up lands directly on the final value.
- At 360 px the profile, harvest and sale cards stack in one column with no horizontal overflow, and action targets stay at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the player can read a block card and knows a perennial is normally a multi-year asset.
- **Likely misconception:** "provisional" means the numbers are made up. The Estimate chip must explain that it is a benchmark, not a verified market, and the harvest card must carry the same flag.
- **First success:** establish, prune in the 340-60 window, thin toward 75%, harvest and sell one graded lot in the same run.
- **Teaching order:** the profile with the fast-bearing ribbon -> establishment -> prune and thin -> harvest and grade -> sale and margin.
- **Safe practice:** a refused action keeps the block and lot untouched (`perennial-blocks.ts:987-1005`), so the whole chain can be retried.

## Usability risks

- **Reading the provisional yield as guaranteed** - prevention: the Estimate chip travels with every yield and price, never a bare number; recovery: the chip explains the benchmark source and the haircut.
- **Skipping prune or thin because harvest seems close** - prevention: chips show what is still due before harvest; recovery: a missed window is explained with the next step.
- **Selling a lien-pledged lot (trust risk)** - prevention: the lot card shows any lien and the sale preview repeats it; recovery: a `Release the lien` path is offered (`perennial-blocks.ts:1192-1194`).
- **A disabled Harvest with an invisible reason** - prevention: before maturity the button reads `Matures in 6 days` with the date; recovery: the block shows the readiness state.
- **The estimate read as a settled price** - prevention: the badge stays on every number, including the sale price, until the buyer's price settles it; recovery: the sale receipt shows the actual net.
- **A harvest read as zero while grading is pending** - prevention: the card says `grading` rather than `0 lb`; recovery: the lot card appears with the graded pounds.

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
- [ ] Harvest mints a graded lot and the sale posts proceeds once.
- [ ] Alerts are actionable and history persists.
- [ ] Removal credits salvage once and clears NAV.
- [ ] No raw tool name, block id or lot id appears on the cards or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted.
- [ ] The deal - cost and NAV at establish, expected pounds at harvest, price and net at sale - is visible before each commitment, and each step ends in an in-dialog receipt.
- [ ] The cards stack at 360 px without horizontal overflow, 44 px targets hold, and the Estimate chip is keyboard-openable and axe-clean with a name that says "estimate".

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:114-200`, `1470-1518`).
- The provisional yield and price are catalog estimates; the UI must not present them as verified (`perennial-blocks.ts:207-232`).
- NAV basis versus resale is a scoring detail.
- Frost exposure for tender crops comes from the weather and water-rights systems (`agronomy.ts:1378`).
