# Apple orchard - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/perennial-01-apple-orchard.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Perennial desk still renders an apple block with crop, acres, age, bearing state read from the engine's `yearsToBearing`, crop load against the engine's 65% target, prune/thin/harvest buttons, vintage rows, fruit lots and record-derived window strips, and the inbox carries a per-block payback alert that names the bearing year, the one-year run horizon and realizable versus establishment value (`observe-alerts.ts:1112-1143`). No old gap is fully fixed: that alert, which the previous report did not record, states the horizon, but the orchard has no Shop profile, no map marker - an established block field draws as "fallow" because the tile reads a top-level crop the block never publishes - the 900-hour chill requirement has no meter, prune and thin stay availability-only and a rejected window prints `Expected window [object Object]`, the strongest 0.18 biennial swing in the game is never explained, and the block's NAV appears only as a raw structure row in the Market desk's asset-sales slice.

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
| Perennials section in the Shop | no | no | n/a | Shop tabs are seeds, inputs, animals, equipment, processing, people (`shop-dialog.tsx:17-32`); Perennials is an Office tab (`office-dialog.tsx:115-118`, `273`) |
| Orchard block card on the farm map | no | no | n/a | Field cards show top-level crop, stage, acres and sensors (`farm-board.tsx:130-196`); the tile reads `crop`/`cropId` from the field row (`view-model.ts:171-176`) but a pure block publishes only a nested `perennialBlock` (`observe-views.ts:3345-3352`; `observe-alerts.ts:3903-3930`), so an orchard tile says "fallow" (`farm-board.tsx:183`) |
| Block card with age, crop, acres, load, bearing | partial | yes | no | Block hub cards (`perennial-desk.tsx:530-640`) over plan lines (`perennial-plan.ts:184-400`); age `211-215`, load `260-297`, bearing `315-347` |
| Age tracker `Year N of 4` with a timeline | partial | partial | no | `Age: 2 yr` (`perennial-plan.ts:211-215`) and `Not bearing (2 yr to bearing)` (`315-347`); no `Year N of M` and no timeline |
| Honest horizon from the engine | partial | partial | partial | Harvest is disabled with a hardcoded `first fruit in year 4 or later` tooltip (`perennial-desk.tsx:627-633`) even though the profile says 4 (`perennial-blocks.ts:121`) and the projection publishes `yearsToBearing`, `horizonYears` and `bearsWithinHorizon` (`observe-alerts.ts:3910-3914`; type `observe.ts:1185-1201`) which the desk never reads; the inbox payback alert does state the horizon (`observe-alerts.ts:1112-1143`) |
| Chill hours sleep meter | partial | partial | no | A chill line appears only when a record carries chill fields (`perennial-plan.ts:217-258`); 900 h exists (`perennial-blocks.ts:116`) but the block projection has no chill field (`observe.ts:1185-1201`), the profiles tool publishes none (`registry/perennial-blocks.ts:562-607`) and no block accumulation is wired |
| Prune in the dormant window, once | partial | partial | partial | Engine enforces days 350-70 and once per season (`perennial-blocks.ts:524-535`); the button checks availability only (`perennial-desk.tsx:554-559`, `624-626`); a rejection collapses to `A precondition blocked this action` (`language.ts:46-47`) though the tool returns `expectedWindow`, `windowOpen` and `nextOpenDay` (`registry/perennial-blocks.ts:129-133`, `288-292`), which preview as raw rows including `[object Object]` (`outcome-banner.tsx:596-609`) and are filtered out of the receipt (`settlement-preview.ts:63-64`) |
| Thin inside the crop-load band | partial | partial | partial | Target line `engine target 65%` (`perennial-plan.ts:260-297`); the Thin button is the shared tool (`perennial-desk.tsx:557-559`); input is capped at 100 (`perennial-blocks.ts:579`); no dial and no band words, and the day window 100-160 (`perennial-blocks.ts:119-120`) appears only in the inbox message |
| Biennial and overload effects explained | no | no | no | 0.18 is the strongest biennial strength (`perennial-blocks.ts:122`) and is applied after a heavy year (`1500-1505`); overload cuts the factor (`1484-1487`); no UI says either |
| Training system as a real choice | partial | partial | no | Factors exist (`perennial-blocks.ts:242-252`) and only `get_perennial_profiles` publishes them (`registry/perennial-blocks.ts:596-602`); the establish form turns `cropId` into a `<select>` of annual catalog crops (`entity-options.ts:190-192`; `observation.ts:5877-5904`, `6162`; `action-catalog.ts:2118-2185`) with no apple option, and `trainingSystem` is a free-text field (no entry in `action-fields.ts`) |
| NAV in Holdings from day one | no | partial | no | Holdings lists animals, machines, workers, housings and inventory (`holdings-card.tsx:257-350`) with buildings read from `context.housings` (`272`), never structures; the block structure does feed the NAV bucket (`scoring.ts:790-796`) and appears in Market > Asset sales (`observe-views.ts:1880-1900`; `market-desk.tsx:1349-1353`); a block NAV line exists only if a record carries such a field (`perennial-plan.ts:299-306`) |
| Establish preview before commit | partial | partial | no | The shared dialog previews every dry-run tool (`action-dialog.tsx:506-560`) and the engine supports it (`perennial-blocks.ts:397-509`), but the preview prints raw detail values (`outcome-banner.tsx:596-609`) and no crop-specific deal is shown |
| Harvest guard | yes | yes | no | Disabled harvest with a tooltip on a non-bearing block (`perennial-desk.tsx:627-633`); the engine rejects `NOT_BEARING` (`perennial-blocks.ts:980-987`) with a plain sentence (`language.ts:771-772`) |
| Fruit lots and removal with salvage | partial | partial | no | Lots panel (`perennial-desk.tsx:494-528`), remove in quick actions (`667-687`); salvage is only in `get_perennial_status` (`registry/perennial-blocks.ts:638-690`) and the asset-sales slice |
| Window alerts with an enabling action | partial | partial | no | Desk alerts with `WorkWindowStrip` (`perennial-desk.tsx:451-492`; `perennial-plan.ts:459-514`) read record fields, not the engine's care windows, and carry no action; inbox alerts do carry `Open <tool>` (`game-ui.tsx:99-115`) but no scheduling |
| Inbox alert when a window opens or closes | partial | partial | no | The engine raises `perennial:prune`/`perennial:thin` care-debt alerts with a window and enabling tool (`perennial-blocks.ts:1678-1717`) plus a payback alert (`observe-alerts.ts:1112-1143`); they render as generic alert rows with a tool link (`journal-panel.tsx:741-796`) |
| Plan-queue prune/thin suggestion | no | no | no | `buildSuggestions` has no perennial branch (`suggestions.ts:103-463`) |
| AI trace of establish/prune/thin | no | no | partial | Perennial tools fall to `other`; harvest lands under crops and fruit sale under market (`decision-trace.ts:5-103`); the panel shows round counts and error codes only (`decision-trace-panel.tsx:150-249`; mounted at `RunDetail.tsx:668`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The orchard lives in one room.** The dedicated surface is the Office's Perennials tab (`office-dialog.tsx:115-118`); the Shop has no perennial entry (`shop-dialog.tsx:17-32`), the farm board draws a block field as fallow (`farm-board.tsx:183`; `view-model.ts:171-176`) and the plan queue never suggests orchard work (`suggestions.ts:103-463`).
- **The horizon is hardcoded and crop-blind.** The harvest tooltip says year 4 for every block (`perennial-desk.tsx:627-633`), yet the profiles bear in years 3-5 (`perennial-blocks.ts:121`, `137`, `153`, `169`, `190`); the engine's own per-block answer is projected (`observe-alerts.ts:3911-3914`) and unread by the card. The inbox payback alert does state it (`observe-alerts.ts:1112-1143`), and its dedicated `perennialPayback` projection (`observe.ts:2835`, `4483`; protocol `protocol.ts:3231`; assembled `observation.ts:5366-5380`) is not read by any frontend surface either.
- **The run horizon is one year.** `PERENNIAL_RUN_HORIZON_YEARS` is `ceil(365/365) = 1` (`perennial-blocks.ts:104-110`), so `bearsWithinHorizon` is false for a first-year apple block; the UI should use that sentence instead of a generic "this run may end".
- **The age tracker is a status word.** `Not bearing (2 yr to bearing)` is not `Year 2 of 4` and has no timeline (`perennial-plan.ts:315-347`).
- **The chill meter cannot exist.** The 900 h requirement (`perennial-blocks.ts:116`) is absent from the field projection (`observe.ts:1185-1201`) and from the profiles tool (`registry/perennial-blocks.ts:562-607`), and no block-level weather accumulation is published.
- **Prune/thin are not window-aware.** Buttons read availability only (`perennial-desk.tsx:554-559`, `624-626`); the tool's `expectedWindow`, `windowOpen` and `nextOpenDay` (`registry/perennial-blocks.ts:129-133`) surface as raw preview rows - `Expected window` stringifies to `[object Object]` (`outcome-banner.tsx:596-609`) - and are filtered out of the receipt (`settlement-preview.ts:63-64`).
- **No "schedule for the window".** The prompt's recovery has no counterpart; the player can only retry later. The plan queue cannot hold an unavailable action.
- **The biennial story is absent.** After a heavy apple year the next factor drops by 18% (`perennial-blocks.ts:1500-1505`), the largest swing in the game, and nothing explains it, so a light year looks like a bug.
- **Training systems are an unlabelled text field.** `trainingSystem` has no option set (`action-fields.ts`) while `cropId` is a select of annual crops (`entity-options.ts:190-192`; `action-catalog.ts:2118-2185`) with no apple entry, so the most basic choice - which orchard to plant - cannot be made through the form.
- **NAV is not a card and the block is not in Holdings.** The structure's resale value appears only in the Market desk's asset-sales slice (`observe-views.ts:1880-1900`), never beside the block's age or bearing state; the Holdings "Buildings" section reads housings, not structures (`holdings-card.tsx:272`).
- **Salvage is buried.** Remove is a quick-action button (`perennial-desk.tsx:667-687`); the salvage, NAV basis and haircut figures live in the removal result (`perennial-blocks.ts:1451-1461`) and the status tool (`registry/perennial-blocks.ts:638-690`).
- **Window alerts are record-dependent.** They scan record fields (`perennial-plan.ts:459-514`) while the engine's own care windows (`perennial-blocks.ts:1678-1717`) never reach them; the panel is empty for a normal block record that carries no window keys.
- **No not-bearing panel and no glossary.** The explanation exists only as a disabled-button `title` (`perennial-desk.tsx:627-633`); the glossary has no orchard, chill, crop-load or biennial entry beyond a vernalization note (`glossary.ts:51-56`).
- **(new) The block projection is richer than the card.** `perennialBlockView` computes next tool, health, disease and horizon (`perennial-blocks.ts:1524-1602`), the projection keeps `nextHarvestYearIndex`, `horizonYears`, `bearsWithinHorizon`, `lastPruneYearIndex`, `lastThinYearIndex` and `enablingTool` (`observe-alerts.ts:3908-3927`), and the card shows none of them; `standHealthPct` and `diseasePressurePct` are computed but dropped from the projection.
- **(new) Extra care alerts have no block line.** The alert set also carries winter injury, stand disease and an unharvested bearing year (`perennial-blocks.ts:1718-1782`) and they only appear in the inbox stream.
- **(new) Owner hours are charged invisibly.** Establish, prune, thin, harvest and remove cost 4/2/2/3/2 owner hours (`registry/perennial-blocks.ts:30-33`) against a 12-hour day (`labor.ts:522-525`; `labour.json:25`), and a refusal reads `OWNER_HOURS_EXCEEDED` (`language.ts:841`) with no hour cost shown in the orchard forms.

## Proposed UX

- **Orchard block card (Guided Farm, selected field or map tile):** `Apple orchard · F-3 · 5 ac` with `Year 2 of 4 until bearing`, a four-step age timeline (planted, pruned, thinned, first fruit) with the current step lit, `Chill 640 / 900 h · 71% (estimate)`, `Crop load 65% - engine target 65%`, `NAV $92,000 · removal would pay $18,000`, and one primary action (`Prune`, `Thin` or `Inspect`).
- **Not-bearing panel:** `Apple trees first bear in year 4. This block is year 2. It is earning NAV, not fruit.` with `See the orchard timeline` and `Sell the block`; the harvest button reads `Bearing in year 4 - this run ends first` from `bearsWithinHorizon`, never a literal.
- **Chill meter:** a small bar `Chill 640 / 900 h` with `Cold hours accumulate through winter; below 900 the bloom is weaker (estimate)`; if no accumulation is published, `Chill tracking not yet published` instead of a fake bar.
- **Crop-load dial:** a numeric input paired with words `Thin to the 65% target - the engine caps input at 100%` and a warning `Above 65% cuts this year's yield and feeds next year's light crop` (`perennial-blocks.ts:1484-1505`).
- **Prune/thin actions:** outside the window a disabled button carrying `Opens day 350 (Dec 16) · closes day 70 (Mar 11)` and a `Schedule for the window` secondary that pins a plan-queue reminder; inside, `Prune due - 18 days left`.
- **Establish dialog:** crop cards `Apple orchard · 900 chill h · bears year 4 · $18,000/ac`, training radio cards with cost and yield side by side (`Open centre 1.00x / 1.00x`, `Vertical shoot 1.08x / 1.05x`, `Pergola 1.15x / 1.18x`, `Spur 0.96x / 0.92x`), a field picker that flags occupied fields, and a live preview `Cost $90,000 · cash after $110,000 · NAV added $90,000 · first fruit year 5 · this run cannot reach it`.
- **NAV card in Holdings:** `Block · NAV basis · removal value · difference explained`, grouped with the other structures.
- **Inbox cards:** `Prune window opens in 5 days - schedule it` and `Thin window closes in 10 days`, each with the enabling action.
- **Primary flow:** open the orchard card -> read age, chill and bearing -> prune in the window -> thin toward the target -> watch NAV at season end -> keep, remove or sell the fruit.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and a fraction on the `perennialBlock` projection (`observe.ts:1185-1201`), and add the requirement to `get_perennial_profiles` (`registry/perennial-blocks.ts:562-607`).
- Publish the prune, thin and harvest windows per block on the projection; the engine already computes them (`perennial-blocks.ts:113-199`, `1678-1717`).
- Publish `prunedThisSeason` and `thinnedThisYear` booleans (derivable from `lastPruneSeasonStartYear`/`lastThinYearIndex`, already projected at `observe-alerts.ts:3917-3918`).
- Publish `standHealthPct` and `diseasePressurePct` from `perennialBlockView` (`perennial-blocks.ts:1573-1577`), which the projection currently drops.
- Publish NAV basis, structure resale and the difference on the block projection; `salvageValueCents`/`navBasisCents` exist in removal data (`perennial-blocks.ts:1451-1461`) and `get_perennial_status` (`registry/perennial-blocks.ts:638-690`).
- Publish a `biennialNote` or last-yield-versus-mean so the card can explain a light year (`perennial-blocks.ts:1497-1505`).
- Publish training-system factors as action field metadata so the establish dialog can compare at the point of choice (`perennial-blocks.ts:242-252`), and provide the perennial crop ids as options for `establish_perennial_block` (`registry/perennial-blocks.ts:201-219`).
- Feed `bearsWithinHorizon` and `horizonYears` into the block plan so the harvest affordance stops hardcoding year 4 (`perennial-desk.tsx:627-633`), and read the existing `perennialPayback` slice (`observe.ts:4483`) instead of duplicating it.
- Add a perennial domain to `decision-trace.ts` so establish, prune and thin group together (`decision-trace.ts:5-103`).

## Accessibility

- The dormant window is a calendar band with text dates as well as day numbers: `Winter pruning, day 350 (Dec 16) - day 70 (Mar 11)`; `WorkWindowStrip` already renders a labelled band and the same sentence as text (`work-window-strip.tsx:43-69`).
- The crop-load dial is paired with a numeric input and the target in words; the dial is never the only control.
- Chill is a number with a progress bar and one sentence, with `estimate` labelled.
- The age tracker is `Year N of M` plus a timeline whose steps are text, not colour alone.
- NAV and removal value are separate labelled rows with `money()` formatting, never one ambiguous number.
- Every block action has an accessible name with the block id (`Prune block F-3`), and the block-hub buttons are `size="sm"` (`perennial-desk.tsx:569`), i.e. 28 px tall (`button.tsx:21-26`) - below the 44 px touch target this feature asks for.
- Reduced motion stops any leaf animation and values update instantly; the desk currently has no block animation to reduce.

## Player mental model and learnability

- **Prerequisites:** the player owns a field, can read a season as 365 days, and understands an asset can have value before it produces.
- **Likely misconception:** a Harvest button means fruit this year. The card must say `Year 2 of 4 until bearing` beside it and the not-bearing panel must explain NAV is the crop for now.
- **First success:** establish a block, then prune once inside the dormant window and see the chip change with the cost posted.
- **Teaching order:** profile and cost -> establishment and NAV -> the dormant prune window -> thinning to the target -> the age tracker -> the chill meter.
- **Safe practice:** a failed establishment rolls back and posts nothing (`perennial-blocks.ts:397-509` returns the unchanged state on failure), and the block can be inspected any time.

## Usability risks

- **Expecting fruit in the first run** - prevention: the profile and establish preview state the four-year wait from the server's horizon fields; recovery: the not-bearing panel offers the timeline instead of an error.
- **Pruning outside the dormant window** - prevention: the prune action carries the window band and disables outside it; recovery: `Schedule for the window` queues the task.
- **Thinning outside the target band** - prevention: the dial shows 65% target and the 100% cap in words; recovery: the card explains the overload penalty.
- **Mistaking NAV for cash (trust risk)** - prevention: the NAV card separates book value from removal value and explains the difference in a sentence; recovery: the removal receipt posts the actual salvage (`perennial-blocks.ts:1451-1461`).
- **(new) Planting the wrong crop** - prevention: the establish crop select must list apple, grape, peach, cherry and strawberry with their profiles, not annual crops; recovery: the field card keeps the block visible after `UNKNOWN_PRODUCT` (`registry/perennial-blocks.ts:210-219`).
- **(new) Losing owner hours to a refused care action** - prevention: show the hours each action costs and the hours left today before commit; recovery: `end_day` (the engine's `enablingTool`, `registry/perennial-blocks.ts:59`).

## Emotional experience and pacing

- **Before:** curiosity about a long bet and the price of trees.
- **During:** patient stewardship - prune once, thin once, watch chill fill and NAV grow.
- **After:** quiet satisfaction that the asset grew while nothing was harvested.
- **Peak and ending:** the first prune inside the window is the peak; reading the NAV line at season end is the ending. Remove the feeling of a broken crop.

## Juice and feedback moments

- **Establish block** (level 2): the orchard tile appears with its structure and the NAV card posts; reduced motion: instant tile and value; sound: planting thud, opt-in.
- **Prune in window** (level 1): the chip turns done and the cost line shows; reduced motion: static chip; sound: shears, opt-in.
- **Biennial note after a heavy year** (level 1): the card gently says the next crop is lighter because this one was heavy; reduced motion: same; sound: none.
- **Chill meter** (level 1): the bar fills through winter with the hour count in text; reduced motion: static number; sound: none.

## Open questions

- Is a four-year horizon motivating or discouraging for a student who may only play one season?
- Does the training-system trade-off read as a real choice at the establish dialog, or only as a table?
- Should the chill meter explain what chill hours are, or assume a fruit-growing student knows?

## Acceptance criteria

- [ ] A student can establish an apple block without reading JSON or a tool name, with apple selectable in the crop control.
- [ ] Cost, NAV added and years to bearing are shown before establishment, with money formatted.
- [ ] The game states plainly that no apple sale is possible in a single 365-day run, using the server's horizon fields.
- [ ] Prune and thin are only possible inside their windows and once per year, with the window shown as text when closed.
- [ ] Crop load above the target changes the outcome, and the block explains the penalty and the biennial swing.
- [ ] Window-opening and window-closing alerts are actionable.
- [ ] Removal credits salvage once and removes the NAV structure, with both figures shown before confirmation.
- [ ] No raw tool name, block id or field id appears on the card or dialog; entities are labelled pickers.
- [ ] Acres, crop load and training options are bounded, unit-labelled and defaulted; the chill line states hours against requirement.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The card and dialogs work at 360 px with no horizontal overflow and 44 px action targets.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:113-199`, `1465-1515`).
- NAV basis versus removal resale is a scoring detail (`scoring.ts:790-796`); the UI must show the numbers the engine uses.
- Whether a block can bear within a run is set by the bearing-age rule and the one-year horizon (`perennial-blocks.ts:104-110`, `1555-1557`).
- Frost and chilling come from the weather system; the UI only displays the signal (`observe.ts:1232-1244`; `perennial-blocks.ts:690-718`).
