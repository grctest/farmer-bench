# Cherry orchard - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/perennial-04-cherry-orchard.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Perennial desk can show a cherry block with crop, acres, age, bearing state from `yearsToBearing`, crop load against the 68% engine target, prune/thin/harvest buttons, a five-row vintage table and any NAV field a record carries, and the inbox carries a per-block payback alert that states the bearing year, the one-year horizon and realizable versus establishment value (`observe-alerts.ts:1112-1143`). No old gap is fully fixed: the alert, which the previous report did not record, states the horizon, but the five-year wait is still a hardcoded year-4 tooltip on a block that bears in year 5, the 1,000-hour chill requirement - the highest in the game - has no meter, NAV and resale are still one ambiguous line at best, the anniversary note and five-year timeline exist only as prose, and the 0.10 biennial swing is unexplained.

## What the prompt asks for

- The cherry block as the ultimate long-horizon asset: $20,000 an acre, 10,000 lb an acre at 90¢, five years to bearing.
- Honesty and kindness about the wait: no cherry sale in a single 365-day run, but a real NAV and a real orchard.
- 1,000 chill hours - the highest requirement of any crop - taught as a meter the weather fills.
- The winter prune window (355-65) and the thin window (105-165).
- The biennial swing explained, including why a heavy cherry year is followed by a lighter one.
- Removal and salvage made transparent, including NAV basis versus resale value.
- Guided Farm: a cherry profile in the Shop, a Cherry block card with a five-year timeline, prune/thin alerts, a Holdings NAV card and an inbox note at each orchard anniversary.
- Manual: More Tools > Perennials (establish, prune, thin, harvest, remove, sell fruit), the block picker, Records > Fields > Orchard.
- AI cockpit: the model's long-horizon reasoning and the NOT_BEARING outcome, with the NAV play spelled out.
- A profile card (1,000 chill, year 5, cost, yield, price, windows), a five-year timeline with the current year lit, a block card with NAV and resale side by side, alert cards and a not-bearing panel.
- Before/after feedback and warnings: window closed, already done, load out of band, chill behind, cash low; salvage clarity `Book value $X; removal pays $Y`.
- In-dialog receipts for establish and remove, and the deal - including the resale estimate - visible before commitment.
- Failure language for a non-empty field, short cash, a closed window, a duplicate thin and a lien-held lot; failed actions change nothing and keep the form.
- Accessibility: the five-year timeline text-first (`Year 2 of 5: not bearing`), the window as a calendar band, the dial with a numeric field, NAV and resale as a labelled two-column table, reduced motion, 360 px stacking, 44 px targets and a timeline name matching its visible sentence.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cherry profile in the Shop | no | no | n/a | Shop tabs exclude perennials (`shop-dialog.tsx:17-32`); Perennials is an Office tab (`office-dialog.tsx:115-118`, `273`) |
| Block card with age, load, chips | partial | yes | no | Block hub cards (`perennial-desk.tsx:530-640`); plan lines (`perennial-plan.ts:184-400`) |
| Five-year timeline with current year lit | partial | partial | no | The vintage table lists the last five records (`perennial-desk.tsx:401-449`); age is `Age: 1 yr` (`perennial-plan.ts:211-215`), no `Year 2 of 5` |
| Chill meter (1,000 h, the highest) | partial | partial | no | Only if a record carries chill fields (`perennial-plan.ts:217-258`); 1,000 h exists (`perennial-blocks.ts:164`) but is not projected (`observe.ts:1185-1201`) or in the profiles tool (`registry/perennial-blocks.ts:562-607`) |
| Honest horizon this run | partial | partial | partial | Hardcoded `first fruit in year 4 or later` (`perennial-desk.tsx:627-633`) though cherries bear in year 5 (`perennial-blocks.ts:169`); `bearsWithinHorizon` projected (`observe-alerts.ts:3911-3914`) and unread; the inbox payback alert states it (`observe-alerts.ts:1112-1143`) |
| Prune 355-65, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:524-535`); availability-only button (`perennial-desk.tsx:554-559`, `624-626`); generic rejection (`language.ts:46-47`) |
| Thin 105-165, once | partial | partial | partial | Window days 105-165 (`perennial-blocks.ts:167-168`), target 68 (`171`), cap 100 (`579`); shared Thin button (`perennial-desk.tsx:557-559`) |
| NAV and resale side by side | no | partial | no | One `NAV / resale` line from whichever record field matches first (`perennial-plan.ts:299-306`); structure resale appears separately in Market > Asset sales (`observe-views.ts:1880-1900`) |
| Salvage clarity before removal | no | partial | no | Remove is a quick action (`perennial-desk.tsx:667-687`); salvage only in the removal result (`perennial-blocks.ts:1451-1461`) and the status tool (`registry/perennial-blocks.ts:638-690`) |
| Anniversary inbox note | no | no | no | The alert set has prune, thin, winter injury, disease, unharvested-year and payback notices (`perennial-blocks.ts:1678-1782`; `observe-alerts.ts:1112-1143`) but no anniversary notice |
| Biennial explanation (0.10) | no | no | no | Applied in the factor (`perennial-blocks.ts:1500-1505`); never explained |
| Training system trade-off | partial | partial | no | Factors exist (`perennial-blocks.ts:242-252`), published only by the profiles tool (`registry/perennial-blocks.ts:596-602`); crop select is annual crops (`entity-options.ts:190-192`) and training is free text |
| Not-bearing panel | no | no | no | Only a disabled harvest tooltip (`perennial-desk.tsx:627-633`) |
| AI trace of the five-year gate | no | no | partial | Perennial tools fall to `other` except harvest/sale (`decision-trace.ts:5-103`); no horizon reasoning shown (`decision-trace-panel.tsx:150-249`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The five-year wait is described with a four-year sentence.** `perennial-desk.tsx:627-633` hardcodes year 4 for every block, while the one-year run horizon (`perennial-blocks.ts:104-110`) makes `bearsWithinHorizon` false for a first-year cherry block; it is projected at `observe-alerts.ts:3911-3914` and never read by the card. The inbox payback alert does state the horizon (`observe-alerts.ts:1112-1143`), and the dedicated `perennialPayback` slice (`observe.ts:2835`, `4483`) is unread by the frontend.
- **The year tracker cannot advance visibly.** Age is a single line (`perennial-plan.ts:211-215`), so there is no column to light and no caption explaining the season boundary at which it moves; `nextHarvestYearIndex` is projected (`observe-alerts.ts:3912`) and unread.
- **The chill meter cannot exist.** 1,000 h (`perennial-blocks.ts:164`) is the highest requirement in the game and is not projected or accumulated.
- **NAV and resale are conflated.** `NAV / resale` picks the first matching field (`perennial-plan.ts:299-306`), so book value and exit value can never be compared side by side, and the removal difference is never explained.
- **Salvage is before the player only after the fact.** The remove action has no preview rows and the salvage number lives in the removal result (`perennial-blocks.ts:1451-1461`) and the status tool (`registry/perennial-blocks.ts:638-690`).
- **The biennial swing is silent.** 0.10 (`perennial-blocks.ts:170`) shrinks the year after a heavy one (`1500-1505`) with no explanation.
- **Prune/thin are not window-aware.** The tool returns `expectedWindow` and `nextOpenDay` (`registry/perennial-blocks.ts:109-134`) but the preview shows `Expected window [object Object]` (`outcome-banner.tsx:596-609`) and the receipt drops it (`settlement-preview.ts:63-64`).
- **No anniversary note.** The prompt's inbox note at each orchard anniversary has no engine or UI counterpart.
- **Training is a raw field.** `trainingSystem` is free text and `cropId` options come from annual crops (`entity-options.ts:190-192`; `action-catalog.ts:2118-2185`).
- **No not-bearing panel or glossary.** The explanation is a disabled button; the glossary has no cherry, chill or biennial entry for blocks (`glossary.ts:51-56`).
- **The AI trace cannot show horizon reasoning.** It counts calls and errors per domain (`decision-trace.ts:5-103`; `decision-trace-panel.tsx:150-249`), so a wasted harvest call is only an error code.
- **(new) The cherry field draws as fallow on the farm map.** Field cards read top-level crop keys (`farm-board.tsx:130-196`; `view-model.ts:171-176`) and a pure block publishes only a nested `perennialBlock` (`observe-views.ts:3345-3352`; `observe-alerts.ts:3903-3930`), so the tile says "fallow" (`farm-board.tsx:183`).
- **(new) The block projection is richer than the card.** `perennialBlockView` computes the horizon, next harvest year and next tool (`perennial-blocks.ts:1555-1600`); the projection publishes `horizonYears`, `bearsWithinHorizon`, `nextHarvestYearIndex`, `targetCropLoadPct`, `lastPruneYearIndex`, `lastThinYearIndex` and `enablingTool` (`observe-alerts.ts:3908-3927`) and the card shows only crop load, target and bearing.
- **(new) Extra care alerts have no block line.** The alert set also carries winter injury, stand disease and an unharvested bearing year (`perennial-blocks.ts:1718-1782`), visible only in the inbox.
- **(new) Owner hours are charged invisibly.** Establish/prune/thin/harvest/remove cost 4/2/2/3/2 owner hours (`registry/perennial-blocks.ts:30-33`) against a 12-hour day (`labor.ts:522-525`; `labour.json:25`), with `OWNER_HOURS_EXCEEDED` (`language.ts:841`) and no hour cost in the forms.

## Proposed UX

- **Cherry block card:** `Cherry orchard · F-7 · 4 ac`, `Year 2 of 5: not bearing`, `Chill 380 / 1,000 h (estimate)`, `Crop load 68% - target 68%`, and a two-row money block `Book value (NAV) $80,000` / `Removal would pay $16,000 - salvage is the worn structure, not the tree's earning value`.
- **Five-year timeline:** five columns `1 planted · 2 juvenile · 3 juvenile · 4 juvenile · 5 first fruit`, the current one lit, caption `This run is one step on a longer road`.
- **Not-bearing panel:** `Cherries first bear in year 5 - the longest wait in the game. This block is year 2. It is building value.` with `See the timeline` and `Review removal value`.
- **Chill meter:** `Chill 380 / 1,000 h` with `The highest chill requirement of any crop; cold hours accumulate through winter (estimate)`; `Chill tracking not yet published` if the engine has no accumulation.
- **Remove preview:** `Book value $80,000 · removal pays $16,000 · the $64,000 difference is accumulated wear, and the removal receipt posts only the salvage` with a confirm step.
- **Establish dialog:** cherry profile line `1,000 chill h · bears year 5 · $20,000/ac · 10,000 lb/ac at 90¢`, training options with cost and yield, field picker, preview `Cost $80,000 · NAV added $80,000 · resale estimate $16,000 · first fruit year 6 · no cherry sale this run`.
- **Prune/thin actions:** disabled with `Opens day 355 (Dec 21) · closes day 65 (Mar 6)` and `Schedule`; inside, `Prune due - 24 days left`.
- **Anniversary note:** an inbox card each crop year `Year 3 of 5 - the block is still juvenile; NAV $80,000, removal $16,000`.
- **Biennial note:** `A heavy cherry year is followed by a lighter one - about a 10% swing - because the tree alternates its crop.`
- **Primary flow:** profile -> establish with NAV and resale -> prune -> thin -> watch the year column and chill -> review NAV versus removal at season end.

## Data and server needs

- Publish `chillHoursRequired`, accumulated chill and fraction on the block projection (`observe.ts:1185-1201`) and in the profiles tool (`registry/perennial-blocks.ts:562-607`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:109-134`).
- Publish `navBasisCents`, structure `resaleValueCents` and their difference on the block projection (`perennial-blocks.ts:278-292`, `1451-1461`).
- Publish `establishedYearIndex`, `bearingAgeYears` and `nextHarvestYearIndex` so the timeline can render `Year N of 5` from the engine's own fields (`observe-alerts.ts:3911-3914`; `perennial-blocks.ts:1596-1600`).
- Publish a biennial note or last-yield-versus-mean (`perennial-blocks.ts:1497-1505`).
- Add an anniversary notice to the alert stream, or derive it in the UI from `establishedYearIndex` and the clock.
- Publish training-system factors as establish metadata (`perennial-blocks.ts:242-252`) and offer the perennial crop ids in the crop control.
- Add a perennial domain to the trace grouping (`decision-trace.ts:5-103`).

## Accessibility

- The five-year timeline is text-first (`Year 2 of 5: not bearing`) and its accessible name matches the visible sentence.
- The window is a calendar band with text dates; `WorkWindowStrip` already gives the band a text twin (`work-window-strip.tsx:43-69`).
- The crop-load control has a numeric field alongside it.
- NAV and resale are a labelled two-column table with `money()` values and no abbreviations without a title.
- Reduced motion stops the blossom animation; no blossom animation exists yet.
- At 360 px the timeline and the NAV/resale table stack in one column without horizontal overflow, and action targets stay at least 44 px - the block-hub buttons are `size="sm"`, 28 px tall (`perennial-desk.tsx:569`; `button.tsx:21-26`).

## Player mental model and learnability

- **Prerequisites:** the player understands a perennial can be an asset before it bears and has seen chill hours on another block.
- **Likely misconception:** five years is unreachable, so the block is pointless. The timeline with the current year lit must show this run is one step, and NAV plus resale must show what was built.
- **First success:** establish a cherry block, then prune once inside the 355-65 window and see the year tracker advance.
- **Teaching order:** profile -> establishment and the NAV-versus-resale pair -> the prune window -> the thin window 105-165 -> the chill meter -> the five-year tracker.
- **Safe practice:** failed actions keep the form (`perennial-blocks.ts:397-509`), and the block is inspectable without spending.

## Usability risks

- **Trying to harvest before year five** - prevention: the harvest action explains `Not bearing yet` with the year count; recovery: the not-bearing panel links to the timeline.
- **Confusing NAV with what removal pays (trust risk)** - prevention: the block card shows them side by side and the removal dialog repeats both; recovery: the removal receipt posts the actual salvage (`perennial-blocks.ts:1451-1461`).
- **Missing the winter window** - prevention: alerts name the window and days remaining; recovery: `Schedule` queues the prune.
- **Reading 1,000 chill hours as certain** - prevention: the meter is weather-filled with a number and a sentence; recovery: a behind year is explained on the card.
- **A five-year tracker read as broken when it does not advance** - prevention: it states the season boundary at which it advances; recovery: the caption says this run is one step.
- **(new) A resale estimate read as guaranteed** - prevention: the resale figure is labelled an estimate beside the NAV basis; recovery: the removal receipt posts the actual salvage.
- **(new) Losing owner hours to a refused care action** - prevention: show hours per action and hours left today; recovery: `end_day` (`registry/perennial-blocks.ts:59`).

## Emotional experience and pacing

- **Before:** ambition - the long shot, the highest price, the longest wait.
- **During:** patient care - prune, thin, watch the chill meter and the five-year tracker.
- **After:** pride in a valuable asset and a clean history.
- **Peak and ending:** the first prune in the window is the peak; reviewing NAV and resale at season end is the ending. Remove the sense of a wasted year.

## Juice and feedback moments

- **Establish block** (level 2): the cherry tile appears with the five-year timeline lit at year 1; reduced motion: instant; sound: planting thud, opt-in.
- **Year advance** (level 2): the timeline column advances with the caption; reduced motion: static highlight; sound: none.
- **Prune in window** (level 1): the chip turns done with the cost line; reduced motion: same; sound: shears, opt-in.

## Open questions

- Does a five-year horizon work as motivation when a run is one year?
- Is the NAV-versus-resale mismatch understandable enough to teach trust rather than suspicion?
- Should the thousand-hour chill requirement have its own primer as the game's highest?

## Acceptance criteria

- [ ] A student can establish and manage a cherry block without reading JSON or a tool name, with cherry selectable in the crop control.
- [ ] Cost, NAV and the five-year wait are shown before commitment, with the horizon sentence from the server.
- [ ] The game never implies a cherry sale inside one 365-day run.
- [ ] Prune and thin respect windows and once-per-year limits, with the window visible when closed.
- [ ] The biennial effect is explained when it applies.
- [ ] Removal shows salvage and clears NAV once, with both figures previewed.
- [ ] Alerts and history are actionable and durable.
- [ ] No raw tool name, block id or field id appears on the card or dialogs; entities are labelled pickers.
- [ ] Acres and crop load are bounded, unit-labelled and defaulted, and NAV and resale are separate labelled figures.
- [ ] The establish dialog shows cost, cash after, NAV, resale estimate and years to bearing before commitment, and ends in an in-dialog receipt.
- [ ] The five-year timeline and NAV/resale table stack at 360 px without horizontal overflow, and the timeline's accessible name matches its visible text.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:113-199`, `1465-1515`).
- NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over (`scoring.ts:790-796`).
- The five-year bearing gate and one-year horizon are engine rules (`perennial-blocks.ts:104-110`, `1555-1557`).
- Weather-driven chilling and frost come from the simulation (`observe.ts:1232-1244`; `perennial-blocks.ts:690-718`).
