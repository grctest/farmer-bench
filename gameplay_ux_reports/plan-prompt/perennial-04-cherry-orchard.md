# Cherry orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-04-cherry-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Perennial desk can show a cherry block's age, acres, crop load against the 68% target, bearing state, care buttons and any NAV field a record carries, but the five-year wait is a hardcoded year-4 tooltip, the 1,000-hour chill requirement is not published, NAV and resale are a single ambiguous line at best, and the five-year timeline and anniversary notes exist only as prose in the prompt.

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
| Cherry profile in the Shop | no | no | n/a | Shop tabs exclude perennials (`shop-dialog.tsx:9-22`); Perennials is an Office tab (`office-dialog.tsx:103-106`, `261`) |
| Block card with age, load, chips | partial | yes | no | Hub cards (`perennial-desk.tsx:532-646`); plan lines (`perennial-plan.ts:182-398`) |
| Five-year timeline with current year lit | partial | partial | no | The vintage table lists the last five records (`perennial-desk.tsx:400-448`); age is `Age: 1 yr` (`perennial-plan.ts:205-213`), no `Year 2 of 5` |
| Chill meter (1,000 h, the highest) | partial | partial | no | Only if a record carries chill fields (`perennial-plan.ts:215-256`); 1,000 h exists (`perennial-blocks.ts:165`) but is not projected (`observe.ts:1202-1218`; `registry/perennial-blocks.ts:566-604`) |
| Honest horizon this run | partial | partial | partial | Hardcoded `first fruit in year 4 or later` (`perennial-desk.tsx:633-639`) though cherries bear in year 5 (`perennial-blocks.ts:170`); `bearsWithinHorizon` unread (`observe-alerts.ts:3912-3938`) |
| Prune 355-65, once | partial | partial | partial | Engine gate (`perennial-blocks.ts:525-536`); availability-only button (`perennial-desk.tsx:555-560`, `631`); generic rejection (`language.ts:41-42`) |
| Thin 105-165, once | partial | partial | partial | Window days 105-165 (`perennial-blocks.ts:168-169`), target 68 (`172`), cap 100 (`580`) |
| NAV and resale side by side | no | partial | no | One `NAV / resale` line from whichever record field matches (`perennial-plan.ts:297-304`); the structure resale appears separately in generic slices (`observe-views.ts:1864-1874`) |
| Salvage clarity before removal | no | partial | no | Remove is a quick action (`perennial-desk.tsx:673-693`); salvage only in the status tool (`registry/perennial-blocks.ts:637-689`) and removal receipt data (`perennial-blocks.ts:1457-1465`) |
| Anniversary inbox note | no | no | no | No perennial anniversary notice in the engine alert set (`perennial-blocks.ts:1652-1789`) |
| Biennial explanation (0.10) | no | no | no | Applied in the factor (`perennial-blocks.ts:1504-1509`); never explained |
| Training system trade-off | partial | partial | no | Factors exist (`perennial-blocks.ts:242-253`), published only by the profiles tool (`registry/perennial-blocks.ts:595-601`) |
| Not-bearing panel | no | no | no | Only a disabled harvest tooltip (`perennial-desk.tsx:633-639`) |
| AI trace of the five-year gate | no | no | partial | Perennial tools fall to `other` except harvest/sale (`decision-trace.ts:20-90`); no horizon reasoning shown (`decision-trace-panel.tsx:163-238`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The five-year wait is described with a four-year sentence.** `perennial-desk.tsx:633-639` hardcodes year 4 for every block, while the one-year run horizon (`perennial-blocks.ts:111`) makes `bearsWithinHorizon` false for a first-year cherry block; it is published at `observe-alerts.ts:3912-3938` and never read.
- **The year tracker cannot advance visibly.** Age is a single line (`perennial-plan.ts:205-213`), so there is no column to light and no caption explaining the season boundary at which it moves.
- **The chill meter cannot exist.** 1,000 h (`perennial-blocks.ts:165`) is the highest requirement in the game and is not projected or accumulated.
- **NAV and resale are conflated.** `NAV / resale` picks the first matching field (`perennial-plan.ts:297-304`), so book value and exit value can never be compared side by side, and the removal difference is never explained.
- **Salvage is before the player only after the fact.** The remove action has no preview rows and the salvage number lives in the status tool (`registry/perennial-blocks.ts:637-689`).
- **The biennial swing is silent.** 0.10 (`perennial-blocks.ts:171`) shrinks the year after a heavy one (`1504-1509`) with no explanation.
- **Prune/thin are not window-aware.** The tool returns `expectedWindow` and `nextOpenDay` (`registry/perennial-blocks.ts:110-134`) but the dialog collapses to `A precondition blocked this action` (`language.ts:41-42`).
- **No anniversary note.** The prompt's inbox note at each orchard anniversary has no engine or UI counterpart.
- **Training is a raw field.** `trainingSystem` is free text and `cropId` options come from annual crops (`entity-options.ts:190`).
- **No not-bearing panel or glossary.** The explanation is a disabled button; the glossary has no cherry, chill or biennial entry for blocks (`glossary.ts` crops section).
- **The AI trace cannot show horizon reasoning.** It counts calls and errors per domain (`decision-trace.ts:20-90`; `decision-trace-panel.tsx:163-238`), so a wasted harvest call is only an error code.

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

- Publish `chillHoursRequired`, accumulated chill and fraction on the block projection (`observe.ts:1202-1218`) and in the profiles tool (`registry/perennial-blocks.ts:566-604`).
- Publish the prune/thin/harvest windows and `windowOpen`/`nextOpenDay` (`registry/perennial-blocks.ts:110-134`).
- Publish `navBasisCents`, structure `resaleValueCents` and their difference on the block projection (`perennial-blocks.ts:280-293`).
- Publish `establishedYearIndex`, `bearingAgeYears` and `nextHarvestYearIndex` so the timeline can render `Year N of 5` from the engine's own fields (`observe-alerts.ts:3917-3922`).
- Publish a biennial note or last-yield-versus-mean (`perennial-blocks.ts:1501-1509`).
- Add an anniversary notice to the alert stream, or derive it in the UI from `establishedYearIndex` and the clock.
- Publish training-system factors as establish metadata (`perennial-blocks.ts:242-253`).
- Add a perennial domain to the trace grouping (`decision-trace.ts:20-90`).

## Accessibility

- The five-year timeline is text-first (`Year 2 of 5: not bearing`) and its accessible name matches the visible sentence.
- The window is a calendar band with text dates.
- The crop-load dial has a numeric field alongside it.
- NAV and resale are a labelled two-column table with `money()` values and no abbreviations without a title.
- Reduced motion stops the blossom animation.
- At 360 px the timeline and the NAV/resale table stack in one column without horizontal overflow, and action targets stay at least 44 px.

## Player mental model and learnability

- **Prerequisites:** the player understands a perennial can be an asset before it bears and has seen chill hours on another block.
- **Likely misconception:** five years is unreachable, so the block is pointless. The timeline with the current year lit must show this run is one step, and NAV plus resale must show what was built.
- **First success:** establish a cherry block, then prune once inside the 355-65 window and see the year tracker advance.
- **Teaching order:** profile -> establishment and the NAV-versus-resale pair -> the prune window -> the thin window 105-165 -> the chill meter -> the five-year tracker.
- **Safe practice:** failed actions keep the form (`perennial-blocks.ts:399-510`), and the block is inspectable without spending.

## Usability risks

- **Trying to harvest before year five** - prevention: the harvest action explains `Not bearing yet` with the year count; recovery: the not-bearing panel links to the timeline.
- **Confusing NAV with what removal pays (trust risk)** - prevention: the block card shows them side by side and the removal dialog repeats both; recovery: the removal receipt posts the actual salvage.
- **Missing the winter window** - prevention: alerts name the window and days remaining; recovery: `Schedule` queues the prune.
- **Reading 1,000 chill hours as certain** - prevention: the meter is weather-filled with a number and a sentence; recovery: a behind year is explained on the card.
- **A five-year tracker read as broken when it does not advance** - prevention: it states the season boundary at which it advances; recovery: the caption says this run is one step.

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
- Should the 1,000-hour chill requirement have its own primer as the game's highest?

## Acceptance criteria

- [ ] A student can establish and manage a cherry block without reading JSON or a tool name.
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

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:114-200`, `1470-1518`).
- NAV basis versus removal resale is a scoring mismatch the UI must present honestly, not paper over.
- The five-year bearing gate and one-year horizon are engine rules (`perennial-blocks.ts:111`).
- Weather-driven chilling and frost come from the simulation (`agronomy.ts:1378`).
