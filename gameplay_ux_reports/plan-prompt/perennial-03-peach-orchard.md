# Peach orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-03-peach-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Perennial desk can show a peach block's age, acres, crop load against the 60% target, bearing state, prune/thin/harvest buttons and window strips, and it does raise a Frost watch badge when a record carries frost fields; but there is no spring frost strip or forecast in the weather rail, the persisted winter-injury stamp that drags yield is only a generic alert, the chill requirement is not published, and the three-year wait is a hardcoded tooltip.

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
| Peach profile in the Shop | no | no | n/a | Shop has no perennial tab (`shop-dialog.tsx:9-22`); Perennials is an Office tab (`office-dialog.tsx:103-106`, `261`) |
| Block card with age, load, chips, NAV | partial | yes | no | Hub card lines from records (`perennial-desk.tsx:532-646`; `perennial-plan.ts:182-398`); NAV only if a record carries a nav field (`297-304`) |
| Chill meter (800 h) | partial | partial | no | Only if a record carries chill fields (`perennial-plan.ts:215-256`); 800 h exists (`perennial-blocks.ts:149`) but is not projected (`observe.ts:1202-1218`; `registry/perennial-blocks.ts:566-604`) |
| Frost-watch chip and strip | partial | no | no | A header badge `Frost watch` when a record field matches `frost|freeze` (`perennial-desk.tsx:233-235`, `262`; `perennial-plan.ts:63`, `347-375`); the weather strip has no frost chip (`weather-strip.tsx:66-130`) |
| Winter-injury visible and recoverable | partial | partial | no | Injury persists and drags the factor (`perennial-blocks.ts:694-720`, `1492-1497`); the alert `perennial:frost` names prune or remove (`1732-1745`); it appears only as a generic alert |
| Honest horizon this run | partial | partial | partial | Hardcoded `first fruit in year 4 or later` (`perennial-desk.tsx:633-639`) though peaches bear in year 3 (`perennial-blocks.ts:154`); `bearsWithinHorizon` is published and unread (`observe-alerts.ts:3912-3938`) |
| Prune 350-60, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:525-536`); availability-only button (`perennial-desk.tsx:555-560`, `631`); generic rejection (`language.ts:41-42`) |
| Thin 90-150, once | partial | partial | partial | Window days 90-150 (`perennial-blocks.ts:151-152`), target 60 (`156`), cap 100 (`580`); no dial or band words |
| Biennial off-year note (0.12) | no | no | no | Applied in the factor (`perennial-blocks.ts:1504-1509`); never explained |
| NAV card in Holdings | no | partial | no | Holdings has no structure section (`holdings-card.tsx:266-340`); structure resale only in generic slices (`observe-views.ts:1864-1874`) |
| Training system trade-off | partial | partial | no | Factors exist (`perennial-blocks.ts:242-253`); only in the profiles tool (`registry/perennial-blocks.ts:595-601`) |
| Not-bearing panel | no | no | no | Only a disabled harvest tooltip (`perennial-desk.tsx:633-639`) |
| Window alerts with actions | partial | partial | no | Record-derived with `WorkWindowStrip` (`perennial-desk.tsx:450-494`); engine alerts generic (`perennial-blocks.ts:1695-1720`) |
| AI trace with frost note | no | no | partial | Perennial tools fall to `other` except harvest/sale (`decision-trace.ts:20-90`); counts and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **Frost is a record-field guess, not a forecast.** The chip only appears when a block record happens to carry a frost key (`perennial-plan.ts:63`, `347-375`); no weather projection feeds it, and the weather strip has no frost chip (`weather-strip.tsx:66-130`), so the peach's defining risk is usually invisible.
- **The frost story stops at a badge.** No risk band, no plain note, no harvest outlook, no explanation that an early bloom is the exposure.
- **Winter injury is hidden in the alert stream.** The persisted `frostInjuryPct` cuts the yield factor by up to half (`perennial-blocks.ts:1492-1497`) and the only sentence is a generic alert (`1732-1745`).
- **The horizon is hardcoded and wrong for peaches.** Year 3 is stated as year 4 in the tooltip (`perennial-desk.tsx:633-639`).
- **The chill meter cannot exist.** 800 h (`perennial-blocks.ts:149`) is not projected, and no weather accumulation is wired.
- **The thin band is a day window, not a percentage.** 90-150 is `thinStartDay`/`thinEndDay` (`perennial-blocks.ts:151-152`); the target is 60 (`156`) and the input cap is 100 (`580`). The card must not promise a 90-150% load.
- **Prune/thin are not window-aware.** The tool returns `expectedWindow` and `nextOpenDay` (`registry/perennial-blocks.ts:110-134`) but the dialog shows a generic precondition message (`language.ts:41-42`).
- **No "schedule" recovery.** The prompt's `Schedule` action has no counterpart.
- **Training is a raw field.** `trainingSystem` is free text and `cropId` options come from annual crops (`entity-options.ts:190`).
- **NAV and salvage are elsewhere.** No NAV line on the card unless a record carries one; salvage lives in the structure list (`observe-views.ts:1864-1874`).
- **No not-bearing panel or glossary.** The explanation is a disabled button; the glossary has no peach, crop-load or frost entry for blocks (`glossary.ts` crops section).
- **The AI trace cannot show whether windows were respected.** It groups calls by domain and shows only rejection counts (`decision-trace.ts:20-90`; `decision-trace-panel.tsx:163-238`).

## Proposed UX

- **Peach block card:** `Peach orchard · F-5 · 3 ac`, `Year 1 of 3`, `Chill 220 / 800 h (estimate)`, `Crop load 60% - target 60%`, `Frost watch: moderate` as a chip whose accessible name is `Frost risk moderate: peaches bloom early`, `NAV $45,000 · removal $9,000`.
- **Frost-watch strip (weather rail, spring only):** a seven-day row `Low -1°C tonight · 3 frost nights this week` with risk bands `none / light / hard`, each a word plus icon, and the note `Peaches bloom early; a hard frost can cost the year's fruit`. Source and time are always printed (`weather-strip.tsx` gets the same data).
- **Winter-injury line on the block:** `Winter injury 25% - yield down 25% until a dormant prune clears it` with `Prune to recover` and `Remove the block`.
- **Not-bearing panel:** `Peaches first bear in year 3. This block is year 1 - the asset is the crop.` with the timeline link; the harvest button reads `Bearing in year 3 - this run ends first`.
- **Crop-load dial:** numeric field plus `Engine target 60%; the thin window is days 90-150; input caps at 100%`.
- **Off-year note:** `Last year's crop was heavy, so this year's is lighter by about 12% - that is biennial bearing, not a bug.`
- **Establish dialog:** peach profile line `800 chill h · bears year 3 · $15,000/ac · 15,000 lb/ac at 50¢`, training options with cost and yield, field picker with a frost-pocket caveat, preview `Cost $45,000 · NAV added $45,000 · first fruit year 4 · cannot pay back this run`.
- **Prune/thin actions:** disabled with `Opens day 350 (Dec 16) · closes day 60 (Mar 1)` and a `Schedule` secondary.
- **Primary flow:** profile -> establish with frost caveat -> prune in winter -> thin in the 90-150 day window -> watch the frost strip in spring -> inspect NAV.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and fraction on the block projection (`observe.ts:1202-1218`); add the requirement to `get_perennial_profiles` (`registry/perennial-blocks.ts:566-604`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:110-134`).
- Publish `frostInjuryPct` and `lastFrostInjuryYearIndex` on the block projection, with the yield impact the engine applies (`perennial-blocks.ts:1492-1497`).
- Publish a spring frost-risk signal per field (from the weather system) with its source and timestamp, so the chip is a forecast rather than a record guess.
- Publish NAV basis, structure resale and the difference (`perennial-blocks.ts:280-293`).
- Publish training-system factors as establish metadata (`perennial-blocks.ts:242-253`).
- Publish `bearsWithinHorizon`/`horizonYears` to the block plan (`perennial-blocks.ts:111`).
- Add a perennial domain to the trace grouping (`decision-trace.ts:20-90`).

## Accessibility

- Frost risk is words plus icon, never colour alone, and the chip's name is the risk word plus the note.
- The crop-load dial has a numeric field and the target/window in words.
- The dormant window is a calendar band with text dates.
- Chill shows a value and a progress bar with an `estimate` label.
- Reduced motion stops the blossom animation.
- The frost strip and block card stack in one column at 360 px with no horizontal overflow, 44 px targets, and the strip is announced once politely, not every tick.

## Player mental model and learnability

- **Prerequisites:** the player has read a perennial profile and understands chill hours fill through winter.
- **Likely misconception:** a blossoming tree is a safe one. The frost chip and strip must explain that peaches bloom early and one cold night can cost the year.
- **First success:** establish a block and prune it once inside the 350-60 window while the frost strip is visible.
- **Teaching order:** profile and cost -> establishment -> the prune window -> the thin window 90-150 -> the chill meter -> frost exposure.
- **Safe practice:** a failed establishment posts nothing (`perennial-blocks.ts:399-510`), and the frost strip can be read every day without cost.

## Usability risks

- **Reading a blossom as a sure crop** - prevention: the strip pairs risk bands with the plain frost note; recovery: the harvest outlook shows the exposure.
- **Missing the shorter thin window** - prevention: alerts arrive when it opens and when it nears closing; recovery: the card shows what remains.
- **Pruning outside the window** - prevention: the action is disabled with the dates; recovery: `Schedule` queues it.
- **Treating the off-year as a bug** - prevention: the biennial note explains the lighter year after a heavy one; recovery: planning is framed around it.
- **Frost risk read as zero on a clear night (trust risk)** - prevention: the strip says `no frost expected` with the forecast source and time, never a blank; recovery: the harvest outlook shows the exposure if a cold night arrives.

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

- [ ] A student can establish and manage a peach block without reading JSON or a tool name.
- [ ] Cost, NAV and years to bearing appear before commitment.
- [ ] No peach sale is implied inside a single 365-day run.
- [ ] Frost exposure is visible from a forecast source, explained, and pairs words with icons.
- [ ] Prune and thin obey the window and once-per-year rules, with the window shown when closed.
- [ ] Alerts are actionable and history persists.
- [ ] Removal is a single posting and clears NAV.
- [ ] No raw tool name, block id or field id appears on the card or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted.
- [ ] The establish dialog shows cost, cash after, NAV and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The frost strip and card fit 360 px without horizontal overflow, with 44 px targets and an axe-clean frost chip.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:114-200`, `1470-1518`).
- Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal (`agronomy.ts:1378`).
- NAV basis versus resale is a scoring detail.
- The bearing-age gate and one-year horizon are engine rules (`perennial-blocks.ts:111`).
