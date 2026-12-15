# Apple orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-01-apple-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Perennial desk groups block records and shows age, crop, acres, crop load against the engine target, bearing, chill fields when a record carries them, prune/thin/harvest buttons, vintage rows, fruit lots and window alerts; but the orchard is only reachable through the Office dialog, the four-year horizon is a hardcoded button tooltip instead of the server's own `bearsWithinHorizon`, the 900-hour chill requirement is never published so no sleep meter can exist, and the strongest biennial swing in the game is never explained.

## What the prompt asks for

- The orchard as a capital asset, present in Holdings and NAV from day one - not a broken crop.
- Honesty about the horizon: an apple block cannot bear inside one 365-day run, said with warmth rather than as an error.
- The annual care rhythm taught: dormant pruning in the winter window and thinning inside the crop-load band, once each per year.
- Chill hours shown as a weather-driven sleep meter.
- The training system as a real choice: more yield versus more establishment cost.
- The biennial and overload effects shown, so a heavy year followed by a light one makes sense.
- Selling or removing the block with a clear salvage story.
- Guided Farm: a Perennials Shop section, an Orchard block card on the map, a prune/thin suggestion, inbox alerts when a window opens or closes, and a NAV card in Holdings.
- Manual: More Tools > Perennials for profiles, establish, prune, thin, harvest, remove and sell fruit; the block picker; Records > Fields > Orchard.
- AI cockpit: the model's establish/prune/thin decisions and the not-bearing outcome as an honest horizon note.
- A profile card (chill, bearing age, cost, yield, price, windows), a block card (age tracker, chill meter, crop-load dial with its band, prune/thin chips, NAV line, next action), a NAV card and a not-bearing panel.
- Alert cards: `Prune window opens in 5 days` and `Thin window closes in 10 days`, each with the enabling action.
- Before/after feedback and warnings: window closed, already done this year, load out of band, cash low, chill behind; a harvest attempt before bearing returns an explanation, not a failure sound.
- Failure language for a non-empty field, short cash, pruning outside the window, an already-pruned block and a pledged fruit lot; a failed establishment rolls back and posts nothing.
- Accessibility: the dormant window as a calendar band with text dates as well as day numbers, the crop-load dial paired with a numeric input and the band in words, chill as a number with a bar and a sentence, `Year N of M` with a timeline, reduced motion stopping the leaf animation, 360 px wrapping with 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Perennials section in the Shop | no | no | n/a | Shop tabs are seeds, inputs, animals, equipment, processing, people (`shop-dialog.tsx:9-22`); Perennials is an Office tab (`office-dialog.tsx:103-106`, `261`) |
| Orchard block card on the farm map | no | no | n/a | Field tiles show crop, stage and basic facts only (`farm-board.tsx:137-186`); no frontend surface reads `perennialBlock` outside the Perennial desk (`perennial-plan.ts:126-179`) |
| Block card with age, crop, acres, load, bearing | partial | yes | no | Hub cards (`perennial-desk.tsx:532-646`) and plan lines (`perennial-plan.ts:182-398`) |
| Age tracker `Year N of 4` with a timeline | partial | partial | no | `Age: 2 yr` (`perennial-plan.ts:205-213`) and `Not bearing (2 yr to bearing)` (`313-344`); no `Year N of M`, no timeline |
| Honest horizon from the engine | partial | partial | partial | Harvest disabled with a hardcoded `first fruit in year 4 or later` (`perennial-desk.tsx:633-639`); the server publishes `yearsToBearing`, `horizonYears` and `bearsWithinHorizon` (`observe-alerts.ts:3912-3938`) and the frontend reads none of them |
| Chill hours sleep meter | partial | partial | no | Only printed when a record carries chill fields (`perennial-plan.ts:215-256`); 900 h exists (`perennial-blocks.ts:117`) but no projection or weather accumulation exposes it |
| Prune in the dormant window, once | partial | partial | partial | Engine enforces 350-70 and once per season (`perennial-blocks.ts:513-536`); the button checks availability only (`perennial-desk.tsx:555-560`, `630-640`); a rejection collapses to `A precondition blocked this action` (`language.ts:41-42`) though the tool returns `expectedWindow` and `nextOpenDay` (`registry/perennial-blocks.ts:110-134`, `287-291`) |
| Thin inside the crop-load band | partial | partial | partial | Load line with `engine target 65%` (`perennial-plan.ts:258-295`); Thin button is generic (`perennial-desk.tsx:558-560`, `632`); no dial, no band words; input capped at 100 (`perennial-blocks.ts:580`) |
| Biennial and overload effects explained | no | no | no | 0.18 biennial strength is the strongest of any block (`perennial-blocks.ts:123`) and is applied after a heavy year (`1504-1509`); overload cuts the factor (`1488-1490`); the UI never says either |
| Training system as a real choice | partial | partial | no | Required at establish (`perennial-blocks.ts:141-213`); 1.00/1.08/1.15/0.96 yield and 1.00/1.05/1.18/0.92 cost factors exist (`243-253`) but appear only in `get_perennial_profiles` (`registry/perennial-blocks.ts:595-601`) |
| NAV in Holdings from day one | no | partial | no | Holdings shows animals, machines, buildings and inventory (`holdings-card.tsx:266-340`), no structure or NAV row; block NAV needs a record field (`perennial-plan.ts:297-304`) and salvage is a structure entry elsewhere (`observe-views.ts:1864-1874`) |
| Establish preview before commit | partial | partial | no | The shared dialog previews every dry-run tool (`action-dialog.tsx:428-530`) and the engine supports it (`perennial-blocks.ts:399-510`), but the preview prints raw detail values (`outcome-banner.tsx:596-607`) and no crop-specific deal is shown |
| Harvest guard | yes | yes | no | Disabled harvest on a non-bearing block (`perennial-desk.tsx:633-639`); engine rejects `NOT_BEARING` (`perennial-blocks.ts:987-993`) |
| Fruit lots and removal with salvage | partial | partial | no | Lots panel (`perennial-desk.tsx:496-530`), remove quick action (`673-693`); salvage only in `get_perennial_status` (`registry/perennial-blocks.ts:637-689`) and the generic structure list |
| Window alerts with an enabling action | partial | partial | no | Alert panel with `WorkWindowStrip` (`perennial-desk.tsx:450-494`; `perennial-plan.ts:458-511`), but it reads record fields, not the engine's care windows, and has no action button |
| Inbox alert when a window opens or closes | partial | partial | no | Engine raises `perennial:prune`/`perennial:thin` with `expectedWindow` and `enablingTool` (`perennial-blocks.ts:1695-1720`); they appear only as generic alerts (`journal-panel.tsx` alert list) |
| Plan-queue prune/thin suggestion | no | no | no | No perennial branch in `buildSuggestions` (`suggestions.ts:100-462`) |
| AI trace of establish/prune/thin | no | no | partial | Perennial tools mostly fall to `other`; harvest lands under crops and fruit sale under market (`decision-trace.ts:20-90`); the panel shows counts and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The orchard lives in one room.** It is an Office tab (`office-dialog.tsx:103-106`) with no Shop entry (`shop-dialog.tsx:9-22`), no map marker (`farm-board.tsx:137-186`) and no plan-queue suggestion.
- **The horizon is hardcoded and crop-blind.** The harvest tooltip says year 4 for every block (`perennial-desk.tsx:633-639`), yet grape bears in year 3, strawberry in 1 and cherry in 5 (`perennial-blocks.ts:131-198`); the engine's own per-block answer is published and ignored (`observe-alerts.ts:3912-3938`).
- **The run horizon is one year.** `PERENNIAL_RUN_HORIZON_YEARS` is `ceil(365/365) = 1` (`perennial-blocks.ts:111`), so `bearsWithinHorizon` is false for a first-year apple block; the UI should use that sentence instead of a generic "this run may end".
- **The age tracker is a status word.** `Not bearing (2 yr to bearing)` is not `Year 2 of 4` and has no timeline (`perennial-plan.ts:313-344`).
- **The chill meter cannot exist.** The requirement 900 h (`perennial-blocks.ts:117`) is absent from the field projection (`observe.ts:1202-1218`) and from the profiles tool (`registry/perennial-blocks.ts:566-604`), and no weather accumulation is wired.
- **Prune/thin are not window-aware.** Buttons read availability only (`perennial-desk.tsx:555-560`, `631-632`); the tool's `expectedWindow`, `windowOpen` and `nextOpenDay` (`registry/perennial-blocks.ts:129-133`) are dropped by the dialog (`language.ts:41-42`).
- **No "schedule for the window".** The prompt's recovery has no counterpart; the player can only retry later.
- **The biennial story is absent.** After a heavy apple year the next factor drops by 18% (`perennial-blocks.ts:1504-1509`), the largest swing in the game, and nothing explains it, so a light year looks like a bug.
- **Training systems are an unlabelled text field.** The establish form asks for `cropId` and `trainingSystem` with no descriptions (crop options come from annual `context.crops`, `entity-options.ts:190`, and training has no option set), while the 1.15x pergola and 0.96x spur trade-off is invisible until the profiles tool is opened.
- **NAV is not a card and the block is not in Holdings.** The structure's resale value appears only in generic structure lists (`observe-views.ts:1864-1874`), never beside the block's age or bearing state.
- **Salvage is buried.** Remove is a quick-action button (`perennial-desk.tsx:673-693`); the salvage figure is in the status tool payload (`registry/perennial-blocks.ts:637-689`).
- **Window alerts are record-dependent.** They scan record fields (`perennial-plan.ts:458-511`) while the engine's own care windows (`perennial-blocks.ts:1695-1720`) never reach them.
- **No not-bearing panel and no glossary.** The explanation exists only as a disabled-button tooltip (`perennial-desk.tsx:633-639`); the glossary has no orchard, chill, crop-load or biennial entry beyond a vernalization note (`glossary.ts:51-56`).

## Proposed UX

- **Orchard block card (Guided Farm, selected field or map tile):** `Apple orchard · F-3 · 5 ac` with `Year 2 of 4 until bearing`, a four-step age timeline (planted, pruned, thinned, first fruit) with the current step lit, `Chill 640 / 900 h · 71% (estimate)`, `Crop load 65% - engine target 65%`, `NAV $92,000 · removal would pay $18,000`, and one primary action (`Prune`, `Thin` or `Inspect`).
- **Not-bearing panel:** `Apple trees first bear in year 4. This block is year 2. It is earning NAV, not fruit.` with `See the orchard timeline` and `Sell the block`; the harvest button reads `Bearing in year 4 - this run ends first` from `bearsWithinHorizon`, never a literal.
- **Chill meter:** a small bar `Chill 640 / 900 h` with `Cold hours accumulate through winter; below 900 the bloom is weaker (estimate)`; if no accumulation is published, `Chill tracking not yet published` instead of a fake bar.
- **Crop-load dial:** a numeric input paired with words `Thin to the 65% target - the engine caps input at 100%` and a warning `Above 65% cuts this year's yield and feeds next year's light crop` (`perennial-blocks.ts:1488-1509`).
- **Prune/thin actions:** outside the window a disabled button carrying `Opens day 350 (Dec 16) · closes day 70 (Mar 11)` and a `Schedule for the window` secondary that pins a plan-queue reminder; inside, `Prune due - 18 days left`.
- **Establish dialog:** crop cards `Apple orchard · 900 chill h · bears year 4 · $18,000/ac`, training radio cards with cost and yield side by side (`Open centre 1.00x / 1.00x`, `Vertical shoot 1.08x / 1.05x`, `Pergola 1.15x / 1.18x`, `Spur 0.96x / 0.92x`), a field picker that flags occupied fields, and a live preview `Cost $90,000 · cash after $110,000 · NAV added $90,000 · first fruit year 5 · this run cannot reach it`.
- **NAV card in Holdings:** `Block · NAV basis · removal value · difference explained`, grouped with the other structures.
- **Inbox cards:** `Prune window opens in 5 days - schedule it` and `Thin window closes in 10 days`, each with the enabling action.
- **Primary flow:** open the orchard card -> read age, chill and bearing -> prune in the window -> thin toward the target -> watch NAV at season end -> keep, remove or sell the fruit.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and a fraction on the `perennialBlock` projection (`observe.ts:1202-1218`), and add the requirement to `get_perennial_profiles` (`registry/perennial-blocks.ts:566-604`).
- Publish the prune, thin and harvest windows per block on the projection; the engine already computes them (`perennial-blocks.ts:118-121`, `1695-1720`).
- Publish `prunedThisSeason` and `thinnedThisYear` booleans (derivable from `lastPruneYearIndex`/`lastThinYearIndex`, already projected).
- Publish NAV basis, structure resale and the difference on the block projection; `salvageValueCents` exists only in `get_perennial_status` (`registry/perennial-blocks.ts:637-689`).
- Publish a `biennialNote` or last-yield-versus-mean so the card can explain a light year (`perennial-blocks.ts:1501-1509`).
- Publish training-system factors as action field metadata so the establish dialog can compare at the point of choice (`perennial-blocks.ts:234-260`).
- Feed `bearsWithinHorizon` and `horizonYears` into the block plan so the harvest affordance stops hardcoding year 4 (`perennial-desk.tsx:633-639`).
- Add a perennial domain to `decision-trace.ts` so establish, prune and thin group together (`decision-trace.ts:20-90`).

## Accessibility

- The dormant window is a calendar band with text dates as well as day numbers: `Winter pruning, day 350 (Dec 16) - day 70 (Mar 11)`.
- The crop-load dial is paired with a numeric input and the target in words; the dial is never the only control.
- Chill is a number with a progress bar and one sentence, with `estimate` labelled.
- The age tracker is `Year N of M` plus a timeline whose steps are text, not colour alone.
- NAV and removal value are separate labelled rows with `money()` formatting, never one ambiguous number.
- Every block action has an accessible name with the block id (`Prune block F-3`).
- Reduced motion stops the leaf animation and values update instantly.

## Player mental model and learnability

- **Prerequisites:** the player owns a field, can read a season as 365 days, and understands an asset can have value before it produces.
- **Likely misconception:** a Harvest button means fruit this year. The card must say `Year 2 of 4 until bearing` beside it and the not-bearing panel must explain NAV is the crop for now.
- **First success:** establish a block, then prune once inside the dormant window and see the chip change with the cost posted.
- **Teaching order:** profile and cost -> establishment and NAV -> the dormant prune window -> thinning to the target -> the age tracker -> the chill meter.
- **Safe practice:** a failed establishment rolls back and posts nothing (`perennial-blocks.ts:399-510` returns the unchanged state on failure), and the block can be inspected any time.

## Usability risks

- **Expecting fruit in the first run** - prevention: the profile and establish preview state the four-year wait from the server's horizon fields; recovery: the not-bearing panel offers the timeline instead of an error.
- **Pruning outside the dormant window** - prevention: the prune action carries the window band and disables outside it; recovery: `Schedule for the window` queues the task.
- **Thinning outside the target band** - prevention: the dial shows 65% target and the 100% cap in words; recovery: the card explains the overload penalty.
- **Mistaking NAV for cash (trust risk)** - prevention: the NAV card separates book value from removal value and explains the difference in a sentence; recovery: the removal receipt posts the actual salvage.

## Emotional experience and pacing

- **Before:** curiosity about a long bet and the price of trees.
- **During:** patient stewardship - prune once, thin once, watch chill fill and NAV grow.
- **After:** quiet satisfaction that the asset grew while nothing was harvested.
- **Peak and ending:** the first prune inside the window is the peak; reading the NAV line at season end is the ending. Remove the feeling of a broken crop.

## Juice and feedback moments

- **Establish block** (level 2): the orchard tile appears with its structure and the NAV card posts; reduced motion: instant tile and value; sound: planting thud, opt-in.
- **Prune in window** (level 1): the chip turns done and the cost line shows; reduced motion: static chip; sound: shears, opt-in.
- **Biennial note after a heavy year** (level 1): the card gently says the next crop is lighter because this one was heavy; reduced motion: same; sound: none.

## Open questions

- Is a four-year horizon motivating or discouraging for a student who may only play one season?
- Does the training-system trade-off read as a real choice at the establish dialog, or only as a table?
- Should the chill meter explain what chill hours are, or assume a fruit-growing student knows?

## Acceptance criteria

- [ ] A student can establish an apple block without reading JSON or a tool name.
- [ ] Cost, NAV added and years to bearing are shown before establishment, with money formatted.
- [ ] The game states plainly that no apple sale is possible in a single 365-day run, using the server's horizon fields.
- [ ] Prune and thin are only possible inside their windows and once per year, with the window shown when closed.
- [ ] Crop load above the target changes the outcome, and the block explains the penalty and the biennial swing.
- [ ] Window-opening and window-closing alerts are actionable.
- [ ] Removal credits salvage once and removes the NAV structure, with both figures shown before confirmation.
- [ ] No raw tool name, block id or field id appears on the card or dialog; entities are labelled pickers.
- [ ] Acres, crop load and training options are bounded, unit-labelled and defaulted; the chill line states hours against requirement.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The card and dialogs work at 360 px with no horizontal overflow and 44 px action targets.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:114-200`, `1470-1518`).
- NAV basis versus removal resale is a scoring detail; the UI must show the numbers the engine uses.
- Whether a block can bear within a run is set by the bearing-age rule and the one-year horizon (`perennial-blocks.ts:111`).
- Frost and chilling come from the weather system; the UI only displays the signal (`agronomy.ts:1378`).
