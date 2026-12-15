# Canning line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-03-canning-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the canning line is the cheapest and highest-yield line in the engine and the desk already shows capacity, an aging clock and a read-only price, but the raw-lot picker does not sort surplus or low-grade lots first, the 365-day lesson is not actually triggered by the ladder, and there is no premium-lot forgiveness preview, batch queue or settled jar receipt.

## What the prompt asks for

- Canning as the approachable first processing line: modest capital, high yield, long shelf life.
- 90% yield and 365-day shelf life shown as the reasons to choose it.
- A $12/kg price kept honest and market-set.
- Real raw lots batched and outputs inspected.
- Raw-quality carry-through visible even at the lower price.
- A warning that 365 days is still a clock, not forever.
- Failures specific and recoverable.
- The loop: build -> pick a surplus lot -> preview 90% -> run -> store -> sell or hold -> reconcile.
- Shop card "$32,000. 240 kg/day. Keeps about 90% of the input. Jars last a year. Sells near $12/kg - a steady, low-waste line."
- Build confirm, line card, batch dialog with a kg slider, lot inspector, read-only sale panel, empty state.
- Aging amber at 45 days / red at 10; spoilage rare but reported; NAV once.
- Receipts: `1,000 kg -> 900 kg canned, shelf 365 days` then `$12/kg x 900 kg = $10,800, no gate`, with "Jar another" and "Done".
- A Review deal line repeating yield and shelf beside the price.
- Accessibility: keyboard path, text + bar, units, numeric field plus slider, reduced motion, 360 px, 44 px steps, axe-clean, expiry text announced.
- An AI cockpit with capacity, batch queue, countdown, spoilage risk, sale gate and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build at $32,000 with yield and shelf | yes | yes | partial | Shop processing tab shows $32,000, 240 kg/day, 90% yield, 365-day shelf, $12/kg and payback (`src/_astro/src/components/game/shop-dialog.tsx:451-510`); profile `canning` (`src/farmbench/engine/value-added-processing.ts:83-105`) |
| 90% yield / 365-day shelf as the reason | partial | partial | no | Numbers appear in the Shop card and preview (`src/_astro/src/game/processing-plan.ts:586-600`); no "steady, low-waste" positioning copy |
| $12/kg read-only everywhere | yes | yes | partial | Sale panel reads register or line price (`processing-desk.tsx:236-245`); caller price ignored (`value-added-processing.ts:159-164`) |
| Surplus / low-grade lot recognizable | partial | partial | no | Lot picker shows product, grade, quantity, days held and value (`processing-batch-wizard.tsx:206-236`); `processingInputs` keeps record order and does not sort surplus first (`processing-plan.ts:77-110`) |
| 365 days still a clock | partial | partial | partial | Canning amber 45 / red 10 (`processing-plan.ts:230`); the "a year is still a clock" sentence only fires above 365 days left (`:281-287`), so at exactly 365 it never shows |
| Batch / inspect / sell | partial | partial | partial | Process tool and sell_direct redirect (`value-added-processing.ts:108-176`); only the oldest batch is inspected (`processing-desk.tsx:310-317`) |
| Quality carries through | no | no | no | Preview uses line profile only (`processing-plan.ts:586-593`); input grade is not compared with output grade |
| Spoilage warned and reported | partial | partial | partial | Aging sentence and salvage (`processing-desk.tsx:246-251`, `:628-637`); inbox alert at 7 days (`src/farmbench/engine/observe-alerts.ts:2195-2260`) |
| Receipt with settled jar and sale lines | partial | partial | partial | Generic action receipt (`action-dialog.tsx:428-445`); the process tool publishes a sell redirect (`value-added-processing.ts:155-158`) but the desk does not show it as a next step |
| Specific failures | partial | partial | partial | Tool refusal codes (`value-added-processing.ts:139-150`); gate reasons (`processing-desk.tsx:252-285`) |
| Crew / automation without auto-sell | partial | partial | no | Lifecycle chain (`src/farmbench/engine/lifecycle-chains.ts:369-405`); no "keep one batch running" duty card |

Legend: yes = the current surface carries the full requirement; partial = a related surface exists but a named piece is missing; no = nothing in the current dashboard carries it.

## Gaps

- The canning line accepts eight produce aliases plus `produce` (`value-added-processing.ts:92-103`), yet the picker is an unsorted list; a premium tomato lot can sit above a glut lot with no "surplus" or "low grade" marking (`processing-batch-wizard.tsx:206-236`).
- No premium-lot forgiveness preview: `batchPreview` estimates gross but does not show the value forgone by canning a premium lot versus selling it fresh (`processing-plan.ts:586-608`).
- The "a year is still a clock" branch is unreachable for a 365-day shelf at any non-negative age (`processing-plan.ts:281-287`), so the prompt's central lesson has no UI trigger.
- The batch queue is collapsed to the oldest batch (`processing-desk.tsx:309-317`); a jar lot in progress is invisible.
- No Hold control and no "winter sale from stock" framing; the sale panel is a single read-only line (`processing-desk.tsx:236-294`).
- The process tool returns `redirect: ['sell_direct']` (`value-added-processing.ts:155-158`) and the desk ignores it, so the player is not handed from batch to sale.
- The compare strip (`processing-desk.tsx:783-803`) can compare canning with freezing for the same produce lot but is not surfaced at the batch decision.
- No canning-specific suggestion ("Turn this harvest glut into canned goods") or empty state beyond "No raw lots".

## Proposed UX

- Shop card: keep the numbers and add "The steady, low-waste line - keeps 9 of every 10 kg and jars wait a year. Best as your first processing line." with a "Recommended first line" badge.
- Batch wizard: sort the raw-lot picker by surplus and low grade first, label each row "surplus", "low grade" or "premium", and show "value if sold fresh: $X" beside "est. canned: $Y" for premium lots; a premium lot needs one extra confirm.
- Quantity: when `process_value_added_batch` takes no kg, replace the editable field with a read-only "processes up to 240 kg today" and keep the preview.
- Aging: change the fresh sentence for canning to "365 days left - a year is still a clock" at exactly the shelf life, so the lesson fires on day 0.
- Line card: a batch queue, a hold pin, and a "next step: sell the finished jars" button wired to the tool's sell redirect.
- Sale panel: show `$12/kg x 900 kg = $10,800` and the gate as "no gate" in words, plus "hold for winter demand" as an explicit option with the aging trade-off.
- Receipt: "1,000 kg -> 900 kg canned, shelf 365 days" then "$12/kg x 900 kg = $10,800, no gate", with "Jar another" and "Done".
- AI trace: a Canning card with capacity used, batches in flight, days to expiry, spoilage risk and sale-gate state.

## Data and server needs

- All batches are already in `ValueAddedDeskView.batches` (`src/_elysia/app/src/sessions/observation.ts:1217-1226`); the queue is a rendering gap, not a data gap.
- A surplus / premium classification needs a market value per raw lot beside the canned estimate; the lot value is already in `processingInputs` (`processing-plan.ts:92-93`).
- The sell redirect is already in the process result (`value-added-processing.ts:155-158`); the action receipt needs to surface it as a next-step link.
- Grade carry-through needs input and output grades on one batch record.
- A hold action needs a persisted flag or must be labelled a UI-only pin.

## Accessibility

- Keyboard path: Shop -> Build canning line -> Review -> Receipt -> Processing desk -> Guided batch -> Sale; Escape returns focus to the line card.
- The 365-day bar keeps its text at 360 px, and its accessible name is the sentence, e.g. "365 days left - a year is still a clock".
- Units are kg, $/kg, $ and days; the kg control keeps 44 px steps in one column on a narrow screen.
- The expiry text is announced, not only drawn; the premium-lot warning is a sentence with an icon, not a colour.
- Reduced motion: no aging animation, final values only.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested raw lot and can read a capacity number.
- **Likely misconception:** a long shelf life means no clock. The line card keeps days to expiry visible with gentle thresholds even at 365 days.
- **First success:** build the $32,000 line, run one batch of a surplus lot, and sell the jars.
- **Teaching order:** the modest capital and high yield, batching, the long shelf, selling, then using canning to smooth seasonal cash.
- **Safe practice:** a duplicate batch is refused without a double mint, and a refused sale keeps the lot.

## Usability risks

- **Feeding the line a premium lot** - prevention: the picker labels surplus and shows the value forgone; recovery: the batch can be cancelled before running.
- **Ignoring the expiry because it is far away** - prevention: "a year is still a clock" plus amber 45 / red 10; recovery: salvage sale.
- **An over-capacity batch** - prevention: the cap is named on the quantity control; recovery: reduce or split across days.
- **Expecting a better price than $12/kg** - prevention: the read-only price sits on the Shop card and sale panel; recovery: hold-versus-sell shows the trade-off.
- **A missing lot quantity read as zero** - prevention: "no quantity recorded" instead of 0; recovery: the record detail names what to check.
- **A disabled sale with no visible gate** - prevention: the gate is spelled out in words; recovery: the lien release path is linked.

## Emotional experience and pacing

- **Before:** pragmatism - a glut to turn into something storable.
- **During:** an easy rhythm - batch, store, no panic.
- **After:** satisfaction at almost no waste and stock that waits for demand.
- **Peak and ending:** the first sealed jar lot is the peak; a winter sale from stock is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): the canned lot mints with its id and 90% output; reduced motion: static; sound: none.
- **Sale** (level 2): proceeds post once and the ledger settles; reduced motion: final figures; sound: register, opt-in.

## Open questions

- Does a 365-day shelf teach anything if the run is 365 days?
- Is $12/kg low enough that students prefer freezing, and is that the intended lesson?
- Should canning be the default first processing line in the tutorial?

## Acceptance criteria

- [ ] A student can build, batch and sell canned goods without JSON.
- [ ] 90% yield and 365-day shelf are visible before commitment.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported even on the long clock.
- [ ] Quality carries into the finished lot, or the UI says it is not published.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] No lot id, tool name or JSON appears on the shop card, batch dialog or receipt.
- [ ] Batch kg is bounded and defaulted where the tool accepts kg; the UI never accepts a kg the tool ignores.
- [ ] Review shows 90% output, shelf life and estimated gross before running; the receipt settles the sale.
- [ ] A premium lot shows its forgone value before batching; a 365-day lot still shows days to expiry with the "still a clock" sentence.
- [ ] At 360 px there is no overflow and axe is clean with the dialog open; a test names the 90% yield and the expiry warning.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
- A market-value comparison for raw lots and a persisted hold flag.
