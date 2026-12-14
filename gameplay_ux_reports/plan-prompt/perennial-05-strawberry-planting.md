# Strawberry planting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-05-strawberry-planting.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Strawberry is the one perennial that can pay inside a run, and the engine runs the full establish → prune → thin → harvest → sell chain with a provisional yield haircut, but the dashboard never marks the provisional numbers, never mints a visible harvest card, and offers no sale verb from the fruit-lot list.

## What the prompt asks for

- Strawberry as the only in-year perennial: one-year bearing, harvestable inside a 365-day run.
- Yield and price marked as provisional - an "unverified estimate" badge wherever they appear.
- The same care rhythm as other blocks: dormant prune 340-60, thin to the band, once each.
- 400 chill hours shown as a modest sleep requirement.
- The full chain: establish, care, harvest at grade, mint a fruit lot, sell, reconcile the margin.
- NAV and removal kept visible even for a fast crop.
- Guided Farm: a Shop > Perennials profile with a "Fast-bearing" ribbon, a block card, prune/thin alerts, a harvest suggestion and a fruit-lot card in the inbox.
- Manual: the perennial and sales tools, the block and lot pickers, Records > Fields > Orchard.
- An AI trace of the full in-year cycle with the provisional figures flagged.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Profile card: 400 chill, year 1, $6,000/ac, 14,000 lb at 110¢ provisional, window 340-60 | no | partial | partial | constants at `perennial-blocks.ts:184-199`; provisional constant `:207-214`; only `get_perennial_profiles` exposes them (`registry/perennial-blocks.ts:461-515`); no Perennials shop (`shop-dialog.tsx:8-15`) |
| "Fast-bearing" ribbon and in-year framing | no | no | no | no frontend mention of the fast-bearing profile; the shop has no perennial tab |
| Provisional badge on every yield and price | no | no | no | the lot carries `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` (`perennial-blocks.ts:1080-1083`), but `fruitLots` reads only product, quantity, unit, grade and value (`perennial-plan.ts:366-392`) and the panel shows no badge (`perennial-desk.tsx:466-500`) |
| Prune in window 340-60, once | no | partial | partial | guard `perennial-blocks.ts:513-565`; alert `:1649-1700`; no calendar band |
| Thin to the band, once | no | partial | partial | engine `perennial-blocks.ts:567-646`, input capped at 100 (`:580-582`); target 75 (`:193`); no dial |
| Harvest at grade and mint a lot | partial | partial | partial | `harvest_perennial_block` (`registry/perennial-blocks.ts:337-375`); grade bands at `perennial-blocks.ts:1024-1032`; no harvest card, no expected pounds or grade mix before committing |
| Sell the lot and reconcile the margin | partial | partial | partial | `sell_perennial_fruit` (`registry/perennial-blocks.ts:378-395`); the lot list has no sell button (`perennial-desk.tsx:466-500`); the margin is a ledger line |
| NAV and removal visible | partial | partial | partial | NAV/resale merged and usually absent (`perennial-plan.ts:234-241`); removal is a tool with no preview (`registry/perennial-blocks.ts:437-458`) |
| Harvest suggestion in the plan queue | no | no | no | `suggestions.ts` has no perennial case; only the generic alert path (`suggestions.ts:288-305`) |
| Fruit-lot card in the inbox | no | no | no | the inbox shows tool results, not a lot card with id and grade (`journal-panel.tsx:290-310`) |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The provisional badge is dropped at the last step.** The engine persists the flag and the haircut on the lot (`perennial-blocks.ts:1080-1083`), and the desk's `FruitLot` type has no provisional field (`perennial-plan.ts:33-40`). A student sees a bare dollar value and cannot tell it is a benchmark.
- **The harvest has no card.** Harvest is a quick action (`perennial-desk.tsx:553-573`) opening a schema form; there is no expected pounds, grade mix, lot id or estimated value before the commit.
- **The sale has no verb in the lot panel.** Lots list grade, quantity and value (`perennial-desk.tsx:466-500`) but not `sell_perennial_fruit`; the player must find the tool elsewhere.
- **The block record loses its field id.** The nested block is named from `cropId` (`records.ts:99-122`), so two strawberry plantings collapse into one `perennialBlock:strawberry` record.
- **The band is inconsistent.** The prompt teaches 90-150%, the engine rejects above 100 (`perennial-blocks.ts:580-582`), and the target is 75 (`:193`).
- **Chill and NAV are missing from the projection.** `observe.ts:1072-1093` has no chill accrual and no NAV/resale, so the desk prints no chill line and no value line.
- **The "in-year" promise is not stated anywhere.** `bearsWithinHorizon` is projected (`observe.ts:1086-1088`) and the desk never reads it; no surface says this block can actually pay this run.
- **Prune and thin read as ceremony.** With harvest possible in the same year, nothing explains why the care steps matter before picking.
- **No suggestion, no tutorial step, no hint.** The tutorial chain has no orchard objective (`tutorial.ts:74-107`) and `hints.ts` has no strawberry hint (`hints.ts:3-35`).
- **The refusal path is opaque.** `sample` grade fruit is refused at sale and must be disposed at a cost (`perennial-blocks.ts:296-338`); no UI copy explains it.
- **The estimate chip has no explanation surface.** A provisional price with no tooltip contradicts the prompt's "never a bare number".

## Proposed UX

- **Strawberry card** in a Perennials hub, with a `Fast-bearing` ribbon and the line "The only orchard that can pay this year." Chips: `Year 1`, `Chill 260/400 h`, `Prune due`, `Thin due`, `Harvest ready`, `NAV $24,000`.
- **Profile card** with the prompt's one-liner, an `Estimate` chip beside yield and price, and a tooltip on focus: "Yield and price are a provisional benchmark, not a verified market."
- **Establish flow**: field picker, acres, training cards, preview (`Total cost $24,000`, `NAV added`, `First harvest this year`, `Provisional yield 14,000 lb/ac`), confirm.
- **Care row**: prune and thin chips with windows and a one-line reason ("thinning lowers the load and raises grade"), so the rhythm is not ceremony.
- **Harvest card**: expected pounds, grade range, provisional badge, estimated value, lot id after commit. `Harvest` confirms with a preview, then mints the lot.
- **Sale card**: lot id, grade, pounds, price, gross, fees and net, with `Sell` and a `Margin this season` line that reconciles against the establishment and care costs.
- **Provisional badge travels**: on the profile, the harvest card, the lot card and the sale card, always text plus icon, never a bare number.
- **NAV and removal**: book value beside removal value with the same-year charge if any.
- **Empty state**: "No strawberry planting. It is the fastest way to learn the orchard tools."

## Data and server needs

- Extend `perennialBlock` (`observe.ts:1072-1093`) with `fieldId`, `acres`, `trainingSystem`, chill accrued/required, windows, `targetCropLoadPct`, `bearsWithinHorizon`, `establishmentCostCents` and `salvageValueCents`.
- Carry the lot's provisional fields through `FruitLot` (`perennial-plan.ts:33-40`, `366-392`) and the lot panel (`perennial-desk.tsx:466-500`).
- A harvest preview from the same math as `harvestBlock` (`perennial-blocks.ts:968-1128`): expected pounds, grade band, provisional value and haircut.
- A sale result with gross, fees and net, linked to the ledger line, from `sellPerennialFruitLot` (`perennial-blocks.ts:1135-1265`).
- A `desks.perennial` projection folding `get_perennial_status` and `get_perennial_profiles` (`registry/perennial-blocks.ts:461-600`).
- Keep cents in the payload and format dollars in the view; the provisional haircut must be shown, not silently applied.

## Accessibility

- The `Estimate` badge is text plus icon, with the explanation reachable by keyboard and announced on focus.
- Windows are calendar bands with text dates.
- The crop-load control is a numeric input plus a dial.
- Pounds, grade and money are tabular with units.
- The harvest and sale cards announce results politely and never move focus.
- Reduced motion stops the berry animation; the final figures appear with a static highlight.
- Grade is a word (`US No. 1`), not a colour.

## Player mental model and learnability

- **Prerequisites:** the student can read a block card and knows a perennial is normally a multi-year asset.
- **Likely misconception:** "provisional" means the numbers are made up. The Estimate chip explains it is a benchmark, not a verified market, and the harvest card carries the same flag.
- **First success:** establish the planting, prune in the 340-60 window, thin to the target, harvest and sell one graded lot in the same run.
- **Teaching order:** the profile with the fast-bearing ribbon → establishment → prune and thin with their reasons → harvest and grade → sale with the margin.
- **Safe practice:** a refused action keeps the block and lot untouched (`perennial-blocks.ts:1135-1265`), so the chain can be retried.

## Usability risks

- **Reading the provisional yield as guaranteed** - prevention: the Estimate chip travels with every yield and price; recovery: the tooltip names the benchmark source.
- **Skipping prune or thin because harvest looks close** - prevention: chips show what is still due before harvest and the reason for each; recovery: a missed window is explained with the next step.
- **Thinning to the prompt's 90-150% band** - prevention: the dial caps at 100 with the 75% target; recovery: the card explains the above-target penalty and preserves the entry.
- **Selling a lien-pledged or refused-grade lot** - prevention: the lot card shows the lien or refusal; recovery: the release or paid-disposal path is offered with its cost.
- **Losing the harvest's lot id** - prevention: the harvest receipt keeps the lot id and links to the sale card; recovery: the fruit-lot panel is searchable by id.

## Emotional experience and pacing

- **Before:** excitement - the only orchard that pays this year.
- **During:** busy and hands-on - care tasks, then a picking peak.
- **After:** satisfaction at a full cycle with a real sale, tempered by honest provisional numbers.
- **Peak and ending:** the harvest that mints a graded lot is the peak; the sale and margin reconciliation is the ending.

## Juice and feedback moments

- **Harvest** (level 3): the pounds count up to the exact value and the lot card mints with its id and Estimate badge; reduced motion: final values with a highlight; sound: a berry patter, opt-in.
- **Sale** (level 2): the proceeds post once and the season margin line settles; reduced motion: static figures; sound: a cash register, opt-in.
- **Estimate chip** (level 1): expands to the benchmark explanation on focus; reduced motion: same; sound: none.
- **First in-year harvest** (level 3, milestone): the card marks the one block that paid inside the run; reserved for the first time, never repeated.

## Open questions

- Do students understand "provisional" after one tooltip, or does it need a second touchpoint at the sale?
- Is the prune-and-thin rhythm on a one-year crop useful teaching or just ceremony?
- Should strawberries be the tutorial crop for all perennials, given the long waits of the others?
- Does the in-year payoff make the other orchards feel pointless, or does it make them feel like the next step?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Provisional yield and price are marked wherever they appear.
- [ ] Cost and NAV are shown before establishment.
- [ ] Prune and thin respect the window and once-per-year rules.
- [ ] Harvest mints a graded lot and the sale posts proceeds once.
- [ ] Alerts are actionable and history persists.
- [ ] Removal credits salvage once and clears NAV.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:184-199`, `1470-1520`).
- The provisional yield and price are catalog estimates (`perennial-blocks.ts:207-232`); the UI must not present them as verified.
- NAV basis versus resale is a scoring detail.
- Frost exposure for tender crops comes from the weather and water-rights systems.
- Whether the provisional haircut is a fixed 50% or a sourced tolerance is engine configuration (`perennial-blocks.ts:216-232`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - **The provisional badge is dropped at the last step.** The engine persists the flag and the haircut on the lot (`perennial-blocks.ts:1080-1083`), and the desk's `FruitLot` type has no provisional field (`perennial-plan.ts:33-40`). A student sees a bare dollar value and cannot tell it is a benchmark. - still open
  - **The harvest has no card.** Harvest is a quick action (`perennial-desk.tsx:553-573`) opening a schema form; there is no expected pounds, grade mix, lot id or estimated value before the commit. - still open
  - **The sale has no verb in the lot panel.** Lots list grade, quantity and value (`perennial-desk.tsx:466-500`) but not `sell_perennial_fruit`; the player must find the tool elsewhere. - still open
  - **The block record loses its field id.** The nested block is named from `cropId` (`records.ts:99-122`), so two strawberry plantings collapse into one `perennialBlock:strawberry` record. - still open
  - **The band is inconsistent.** The prompt teaches 90-150%, the engine rejects above 100 (`perennial-blocks.ts:580-582`), and the target is 75 (`:193`). - still open
  - **Chill and NAV are missing from the projection.** `observe.ts:1072-1093` has no chill accrual and no NAV/resale, so the desk prints no chill line and no value line. - still open
  - **The "in-year" promise is not stated anywhere.** `bearsWithinHorizon` is projected (`observe.ts:1086-1088`) and the desk never reads it; no surface says this block can actually pay this run. - still open
  - **Prune and thin read as ceremony.** With harvest possible in the same year, nothing explains why the care steps matter before picking. - still open
  - **No suggestion, no tutorial step, no hint.** The tutorial chain has no orchard objective (`tutorial.ts:74-107`) and `hints.ts` has no strawberry hint (`hints.ts:3-35`). - still open
  - **The refusal path is opaque.** `sample` grade fruit is refused at sale and must be disposed at a cost (`perennial-blocks.ts:296-338`); no UI copy explains it. - still open
  - **The estimate chip has no explanation surface.** A provisional price with no tooltip contradicts the prompt's "never a bare number". - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
