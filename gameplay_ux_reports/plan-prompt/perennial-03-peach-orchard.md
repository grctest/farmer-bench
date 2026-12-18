# Peach orchard - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/perennial-03-peach-orchard.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Perennial desk can show a peach block's crop, acres, age, bearing state from `yearsToBearing`, crop load against the 60% engine target, prune/thin/harvest buttons and record-derived window strips, it raises a binary `Frost watch` badge when a block record carries a frost field or a sub-zero low, and the Field desk renders the field microclimate (frost-pocket offset) the weather projection publishes. No old gap is fully fixed: the microclimate board and the frost-injury alert, which the previous report did not record, exist, but the peach card has no frost band, source or note; the persisted winter-injury stamp is a raw record fact plus a generic alert; the thin band is an engine day window (90-150) while the card speaks only of a 60% target; the 800-hour chill requirement is unpublished; and the three-year wait is a hardcoded year-4 tooltip.

## What the prompt asks for

- The peach block as a mid-priced, mid-horizon asset: $15,000 an acre, three years to bearing, 15,000 lb an acre at 50¢.
- 800 chill hours taught, and the early wake-up that makes peaches frost-tender.
- The prune window (350-60) and thin band (90-150) shown as seasonal appointments.
- Frost exposure visible on the block and in the harvest outlook.
- The moderate biennial swing shown so the player plans for an off year.
- NAV and block history kept honest across a 365-day run that cannot sell peaches.
- Guided Farm: a peach profile in the Shop, a Peach block card with a blossom map icon, a frost-watch chip in the weather rail, prune/thin alerts and a NAV card.
- Manual: More Tools > Perennials, the block picker, Records > Fields > Orchard.
- AI cockpit: the model's establish/prune/thin choices and the frost note.
- A profile card (800 chill, year 3, cost, yield, price, windows), a block card (age, chill meter, frost-watch chip, crop-load dial, chips, NAV, next action), a frost-watch strip with risk bands and a plain note, alert cards and a not-bearing panel.
- Before/after feedback and warnings: window missed, already done, load outside the band, chill behind, frost risk tonight; an off-year note after a heavy harvest.
- In-dialog receipts for establish, prune and thin, and the deal visible before commitment - including the frost caveat for the chosen site.
- Failure language for a non-empty field, short cash, a closed window, a duplicate thin and a lien-held lot; a failed establishment posts nothing.
- Accessibility: frost risk by words and icons, not colour; the crop-load dial with a numeric field; the window as a calendar band with text; chill as a value plus bar; reduced motion stopping the blossom animation; 360 px one column, 44 px targets and an axe-clean frost chip whose name is the risk word plus the note.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peach profile in the Shop | no | no | n/a | Shop has no perennial tab (`shop-dialog.tsx:17-32`); Perennials is an Office tab (`office-dialog.tsx:115-118`, `273`) |
| Block card with age, load, chips, NAV | partial | yes | no | Block hub cards (`perennial-desk.tsx:530-640`) and plan lines (`perennial-plan.ts:184-400`); NAV only if a record carries a nav field (`299-306`) |
| Chill meter (800 h) | partial | partial | no | Only if a record carries chill fields (`perennial-plan.ts:217-258`); 800 h exists (`perennial-blocks.ts:148`) but is not projected (`observe.ts:1185-1201`) or in the profiles tool (`registry/perennial-blocks.ts:562-607`) |
| Frost-watch chip and strip | partial | no | no | A header badge `Frost watch` when a block plan warns of frost or a cold forecast (`perennial-desk.tsx:234-236`, `263`; `perennial-plan.ts:65`, `349-377`); the Field desk shows the microclimate frost-pocket offset (`field-desk.tsx:1285-1294`) but the weather strip has no frost chip (`weather-strip.tsx:77-192`) |
| Winter injury visible and recoverable | partial | partial | no | Injury persists and drags the factor by up to half (`perennial-blocks.ts:1488-1493`); prune clears it (`543-560`); the alert names prune or remove (`1718-1741`), and the raw `frostInjuryPct` fact appears if the block record is selected - never a yield-impact sentence or a recovery action on the block |
| Honest horizon this run | partial | partial | partial | Hardcoded `first fruit in year 4 or later` (`perennial-desk.tsx:627-633`) though peaches bear in year 3 (`perennial-blocks.ts:153`); `bearsWithinHorizon` is projected (`observe-alerts.ts:3911-3914`) and unread; the inbox payback alert states it (`observe-alerts.ts:1112-1143`) |
| Prune 350-60, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:524-535`); availability-only button (`perennial-desk.tsx:554-559`, `624-626`); generic rejection (`language.ts:46-47`) |
| Thin 90-150, once | partial | partial | partial | Window days 90-150 (`perennial-blocks.ts:151-152`), target 60 (`155`), cap 100 (`579`); the card shows `engine target 60%` (`perennial-plan.ts:269-297`) but no day band and no dial |
| Biennial off-year note (0.12) | no | no | no | Applied in the factor (`perennial-blocks.ts:1500-1505`); never explained |
| NAV card in Holdings | no | partial | no | Holdings has no structure section (`holdings-card.tsx:257-350`); structure resale only in Market > Asset sales (`observe-views.ts:1880-1900`; `market-desk.tsx:1349-1353`) |
| Training system trade-off | partial | partial | no | Factors exist (`perennial-blocks.ts:242-252`); only in the profiles tool (`registry/perennial-blocks.ts:596-602`); crop select is annual crops (`entity-options.ts:190-192`) and training is free text |
| Not-bearing panel | no | no | no | Only a disabled harvest tooltip (`perennial-desk.tsx:627-633`) |
| Window alerts with actions | partial | partial | no | Record-derived with `WorkWindowStrip` (`perennial-desk.tsx:451-492`; `perennial-plan.ts:459-514`); inbox alerts have a tool link (`game-ui.tsx:99-115`) but no schedule |
| AI trace with frost note | no | no | partial | Perennial tools fall to `other` except harvest/sale (`decision-trace.ts:5-103`); counts and error codes only (`decision-trace-panel.tsx:150-249`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **Frost is a record-field guess on the card, not a forecast.** The badge appears only when a block record carries a frost key or a cold low (`perennial-plan.ts:65`, `349-377`; `perennial-desk.tsx:234-236`), while the field projection's `microclimate.frostPocketOffsetC` and `frostDamagePct` (`observe.ts:1232-1236`, `1244`) reach the Field desk's environment board (`field-desk.tsx:1285-1294`) and a frost-injury alert with `get_field_microclimate` (`observe-alerts.ts:1337-1343`) - never the peach card, and the weather strip has no frost band (`weather-strip.tsx:77-192`).
- **The frost story stops at a badge.** No risk band, no plain note, no harvest outlook, no explanation that an early bloom is the exposure.
- **Winter injury is a raw fact in the alert stream.** The persisted `frostInjuryPct` cuts the yield factor by up to half (`perennial-blocks.ts:1488-1493`), the only sentences are a generic alert (`1718-1741`) and a raw `Frost injury pct` field on the selected block record; there is no yield-impact line and no `Prune to recover` action on the block.
- **The horizon is hardcoded and wrong for peaches.** Year 3 is stated as year 4 in the tooltip (`perennial-desk.tsx:627-633`).
- **The chill meter cannot exist.** 800 h (`perennial-blocks.ts:148`) is not projected, and no block accumulation is wired.
- **The thin band is a day window, not a percentage.** 90-150 is `thinStartDay`/`thinEndDay` (`perennial-blocks.ts:151-152`); the target is 60 (`155`) and the input cap is 100 (`579`). The card must not promise a 90-150% load.
- **Prune/thin are not window-aware.** The tool returns `expectedWindow` and `nextOpenDay` (`registry/perennial-blocks.ts:109-134`) but the preview prints `Expected window [object Object]` (`outcome-banner.tsx:596-609`) and the receipt filters it out (`settlement-preview.ts:63-64`), leaving only the generic precondition sentence (`language.ts:46-47`).
- **No "schedule" recovery.** The prompt's `Schedule` action has no counterpart.
- **Training is a raw field.** `trainingSystem` is free text and `cropId` options come from annual crops (`entity-options.ts:190-192`; `action-catalog.ts:2118-2185`).
- **NAV and salvage are elsewhere.** No NAV line on the card unless a record carries one; salvage lives in the Market asset-sales slice (`observe-views.ts:1880-1900`) and the removal result (`perennial-blocks.ts:1451-1461`).
- **No not-bearing panel or glossary.** The explanation is a disabled button; the glossary has no peach, crop-load or frost entry for blocks (`glossary.ts:51-56`).
- **The AI trace cannot show whether windows were respected.** It groups calls by domain and shows only rejection counts (`decision-trace.ts:5-103`; `decision-trace-panel.tsx:150-249`).
- **(new) The peach field draws as fallow on the farm map.** Field cards read top-level crop keys (`farm-board.tsx:130-196`; `view-model.ts:171-176`) and a pure block publishes only a nested `perennialBlock` (`observe-views.ts:3345-3352`; `observe-alerts.ts:3903-3930`), so the tile says "fallow" (`farm-board.tsx:183`).
- **(new) The block projection is richer than the card.** `perennialBlockView` already knows the next care tool, horizon and harvest year (`perennial-blocks.ts:1555-1600`); the projection publishes them plus the prune/thin stamps (`observe-alerts.ts:3908-3927`) and the card reads only crop load, target and bearing.
- **(new) Owner hours are charged invisibly.** Establish/prune/thin/harvest/remove cost 4/2/2/3/2 owner hours (`registry/perennial-blocks.ts:30-33`) against a 12-hour day (`labor.ts:522-525`; `labour.json:25`), with `OWNER_HOURS_EXCEEDED` (`language.ts:841`) and no hour cost in the forms.

## Proposed UX

- **Peach block card:** `Peach orchard · F-5 · 3 ac`, `Year 1 of 3`, `Chill 220 / 800 h (estimate)`, `Crop load 60% - target 60%`, `Frost watch: moderate` as a chip whose accessible name is `Frost risk moderate: peaches bloom early`, `NAV $45,000 · removal $9,000`.
- **Frost-watch strip (weather rail, spring only):** a seven-day row `Low -1°C tonight · 3 frost nights this week` with risk bands `none / light / hard`, each a word plus icon, and the note `Peaches bloom early; a hard frost can cost the year's fruit`. Source and time are always printed.
- **Winter-injury line on the block:** `Winter injury 25% - yield down 25% until a dormant prune clears it` with `Prune to recover` and `Remove the block`.
- **Not-bearing panel:** `Peaches first bear in year 3. This block is year 1 - the asset is the crop.` with the timeline link; the harvest button reads `Bearing in year 3 - this run ends first`.
- **Crop-load control:** numeric field plus `Engine target 60%; the thin window is days 90-150; input caps at 100%`.
- **Off-year note:** `Last year's crop was heavy, so this year's is lighter by about 12% - that is biennial bearing, not a bug.`
- **Establish dialog:** peach profile line `800 chill h · bears year 3 · $15,000/ac · 15,000 lb/ac at 50¢`, training options with cost and yield, field picker with a frost-pocket caveat read from the published microclimate, preview `Cost $45,000 · NAV added $45,000 · first fruit year 4 · cannot pay back this run`.
- **Prune/thin actions:** disabled with `Opens day 350 (Dec 16) · closes day 60 (Mar 1)` and a `Schedule` secondary.
- **Primary flow:** profile -> establish with frost caveat -> prune in winter -> thin in the 90-150 day window -> watch the frost strip in spring -> inspect NAV.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and fraction on the block projection (`observe.ts:1185-1201`); add the requirement to `get_perennial_profiles` (`registry/perennial-blocks.ts:562-607`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:109-134`).
- Publish `frostInjuryPct` and `lastFrostInjuryYearIndex` on the block projection, with the yield impact the engine applies (`perennial-blocks.ts:1488-1493`).
- Publish a spring frost-risk signal per field with its source and timestamp; `microclimate.frostPocketOffsetC` and `frostDamagePct` already exist in the field projection (`observe.ts:1232-1244`).
- Publish NAV basis, structure resale and the difference (`perennial-blocks.ts:278-292`).
- Publish training-system factors as establish metadata (`perennial-blocks.ts:242-252`) and offer the perennial crop ids in the crop control.
- Feed `bearsWithinHorizon`/`horizonYears` into the block plan (`observe-alerts.ts:3911-3914`) and read the existing `perennialPayback` slice (`observe.ts:4483`).
- Add a perennial domain to the trace grouping (`decision-trace.ts:5-103`).

## Accessibility

- Frost risk is words plus icon, never colour alone, and the chip's name is the risk word plus the note.
- The crop-load control has a numeric field and the target/window in words.
- The dormant window is a calendar band with text dates; `WorkWindowStrip` already pairs the band with a sentence (`work-window-strip.tsx:43-69`).
- Chill shows a value and a progress bar with an `estimate` label.
- Reduced motion stops the blossom animation; no blossom animation exists yet.
- The frost strip and block card stack in one column at 360 px with no horizontal overflow, 44 px targets, and the strip is announced once politely, not every tick. The block-hub buttons are `size="sm"`, 28 px tall (`perennial-desk.tsx:569`; `button.tsx:21-26`).

## Player mental model and learnability

- **Prerequisites:** the player has read a perennial profile and understands chill hours fill through winter.
- **Likely misconception:** a blossoming tree is a safe one. The frost chip and strip must explain that peaches bloom early and one cold night can cost the year.
- **First success:** establish a block and prune it once inside the 350-60 window while the frost strip is visible.
- **Teaching order:** profile and cost -> establishment -> the prune window -> the thin window 90-150 -> the chill meter -> frost exposure.
- **Safe practice:** a failed establishment posts nothing (`perennial-blocks.ts:397-509`), and the frost strip can be read every day without cost.

## Usability risks

- **Reading a blossom as a sure crop** - prevention: the strip pairs risk bands with the plain frost note; recovery: the harvest outlook shows the exposure.
- **Missing the shorter thin window** - prevention: alerts arrive when it opens and when it nears closing; recovery: the card shows what remains.
- **Pruning outside the window** - prevention: the action is disabled with the dates; recovery: `Schedule` queues it.
- **Treating the off-year as a bug** - prevention: the biennial note explains the lighter year after a heavy one; recovery: planning is framed around it.
- **Frost risk read as zero on a clear night (trust risk)** - prevention: the strip says `no frost expected` with the forecast source and time, never a blank; recovery: the harvest outlook shows the exposure if a cold night arrives.
- **(new) Winter injury read as an unexplained penalty** - prevention: the block states the injury percent and the yield impact; recovery: `Prune to recover` in the dormant window.
- **(new) Losing owner hours to a refused care action** - prevention: show hours per action and hours left today; recovery: `end_day` (`registry/perennial-blocks.ts:59`).

## Emotional experience and pacing

- **Before:** tenderness - soft fruit, thin margins, a fragile tree.
- **During:** vigilance - prune, thin, watch the frost strip in spring.
- **After:** relief if frost passes; disappointment handled as a lesson if it does not.
- **Peak and ending:** a frost night survived is the peak; the NAV and history review is the ending.

## Juice and feedback moments

- **Establish block** (level 2): the peach tile appears and NAV posts; reduced motion: instant; sound: planting thud, opt-in.
- **Frost-watch chip** (level 1): the chip changes word and icon with the band, not colour alone; reduced motion: same; sound: none.
- **Prune in window** (level 1): the chip turns done; reduced motion: static; sound: shears, opt-in.

## Open questions

- Does frost exposure feel like weather the player can respond to, or like bad luck?
- Is the 90-150 day thin window distinct enough from apple and cherry without a comparison?
- Should frost protection appear in the tutorial or only after the first frost loss?

## Acceptance criteria

- [ ] A student can establish and manage a peach block without reading JSON or a tool name, with peach selectable in the crop control.
- [ ] Cost, NAV and years to bearing appear before commitment.
- [ ] No peach sale is implied inside a single 365-day run.
- [ ] Frost exposure is visible from a forecast source, explained, and pairs words with icons.
- [ ] Prune and thin obey the window and once-per-year rules, with the window shown when closed.
- [ ] Alerts are actionable and history persists.
- [ ] Removal is a single posting and clears NAV, with both figures previewed.
- [ ] No raw tool name, block id or field id appears on the card or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The frost strip and card fit 360 px without horizontal overflow, with 44 px targets and an axe-clean frost chip.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:113-199`, `1465-1515`).
- Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal (`observe.ts:1232-1244`; `perennial-blocks.ts:690-718`).
- NAV basis versus resale is a scoring detail (`scoring.ts:790-796`).
- The bearing-age gate and one-year horizon are engine rules (`perennial-blocks.ts:104-110`, `1555-1557`).
