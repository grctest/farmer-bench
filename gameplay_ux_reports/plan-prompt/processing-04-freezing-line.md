# Freezing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-04-freezing-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the blast freezer is a real engine line ($56,000, 300 kg/day, 97% yield, 180-day shelf, $15/kg) and the shared Processing desk can build it and run a batch, but no surface states those numbers before commitment, shows utilization, ages stock at 30/7 days, or previews `2,000 kg -> 1,940 kg`, so the "industrial competence" fantasy is only half told.

## What the prompt asks for

- Make freezing the throughput champion: 300 kg/day at 97% yield, with the $56,000 capital and 180-day shelf shown as the trade-off for that speed.
- Keep $15/kg market-set and read-only, and explain the sale gate instead of offering a price field.
- Encourage planning volume rather than one-off batches: an idle freezer is wasted capital.
- Make raw quality carry into the frozen lot and make spoilage visible with kg and value lost.
- Keep every failure specific and recoverable.
- Provide the surfaces: Shop -> Processing card, a build chore, a Holdings line card with a throughput gauge, idle/aging Inbox notes, a "400 kg ready - freeze it" suggestion, a sale card; Manual More Tools -> Value-added processing; and an AI-cockpit readout of utilization, batch queue, shelf countdown, spoilage risk, sale gate and NAV.
- Reconcile after each sale and refill the line.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build the line with capital, throughput, yield, shelf and price stated | partial | partial | no | `build_processing_line` is a Processing-desk quick action (`processing-desk.tsx:158-167`) opened in the generic schema form (`action-dialog.tsx:133-211`); the constants live only in `value-added-processing.ts:106-128`; the Shop has no processing or structures tab (`shop-dialog.tsx:8-16`) |
| Throughput gauge (used/total today) on a line card | no | no | partial | `get_value_added_status` returns `usedTodayKg` and `capacityKgPerDay` per line (`registry/value-added-processing.ts:170-240`) but nothing renders it; the desk slice is counts only (`observe.ts:2841-2848`; `protocol.ts:949`) |
| Idle-capacity nudge ("line is idle - feed it") | no | no | no | No utilization concept in the frontend; `suggestions.ts:97` has no processing branch |
| Batch dialog: lot picker, kg control, `2,000 -> 1,940`, shelf, est. gross | partial | partial | no | The wizard takes the first regex-matching action, which can be the build tool (`processing-batch-wizard.tsx:11,33-35`); quantity is capped by the lot, not by line capacity (`41-47`); output is shown only if the raw lot reports it (`processing-plan.ts:115,142-147`); no gross estimate |
| Line-specific capacity cap (300 kg/day) | no | no | no | Capacity is enforced only in the engine on commit (`value-added-processing.ts:786-800`); the wizard never reads it |
| Lot inspector: kg, grade, age, shelf left, value | partial | partial | no | Generic `ProcessingHints` rows (`processing-desk.tsx:95-132`); no age, shelf remaining, source lot or expected revenue |
| Aging clock amber at 30, red at 7 | no | no | no | Only the shared 7-day expiry alert (`observe-alerts.ts:2110-2190`; `value-added-processing.ts:300,1045`) |
| Spoilage warned and reported with kg and value | partial | partial | no | 60% value loss is posted (`value-added-processing.ts:295,1063,1094`) and an Inbox alert exists (`observe-alerts.ts:2136-2155`); the UI shows prose only |
| Sale at read-only $15/kg with the gate explained | partial | partial | no | Finished-good register (`registry/markets.ts:171,915`); the market quote and estimate exist (`sale-estimate.ts:8-44`) but the lot card explains no gate |
| NAV counts line and stock once | partial | partial | partial | NAV is finance-desk only (`finance-desk.tsx:225-290`); no link from a frozen lot or line to the breakdown |
| Specific, recoverable failures | partial | partial | partial | `outcome-banner.tsx` classifies held/failed results, but `language.ts:3-38` has no processing codes, so `CAPACITY_EXCEEDED` or `UNKNOWN_PRODUCT` fall back to a spaced-out code sentence |
| Optional duty "keep the freezer fed" with preview and guard | no | no | no | No processing duty exists in the automation catalogue (`automation-plan.ts`); no preview of a duty |
| Compare freezing with canning | no | no | no | Both profiles exist (`value-added-processing.ts:83-128`) but nothing puts 97%/180d/$15 beside 90%/365d/$12 |
| Tutorial: build -> keep busy three days -> sell | no | no | no | Objectives are plant, tend, harvest, sell and day 7 (`tutorial.ts:70-107`) |
| Suggestion "You have 400 kg ready - freeze it" | no | no | no | `buildSuggestions` covers harvest, plant, storage, weather and market only (`suggestions.ts:97-230`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- There is no freezing identity anywhere: the line is one more record in the generic Processing desk, whose record filter is a regex over kinds (`processing-desk.tsx:13-17`), so a frozen lot, a cheese vat and a canning batch look the same.
- The four numbers that sell the line - $56,000, 300 kg/day, 97%, 180 days, $15/kg - are never in one place before the build confirm (`value-added-processing.ts:106-128`).
- Utilization is the prompt's central lesson and it has no visual form. The engine already computes per-line used/remaining kg for the status tool (`registry/value-added-processing.ts:186-225`), but the guided surface only shows counts (`observe.ts:2841-2848`).
- The "Guided batch" wizard can select `build_processing_line` because its filter is `/process|batch|packag|.../` over the tool name (`processing-batch-wizard.tsx:11,33-35`); a player who asked to run a batch can be dropped into a build form.
- The preview cannot do the one calculation the prompt prints. It reads `expected` and `shelf` from the raw lot's fields (`processing-plan.ts:115-119,142-147`), so a lot with no such fields says "unknown until processed", and a lot with an `ageDays` field can have its age mislabelled as shelf life via the `DAYS` fallback (`116-119`).
- Quantity is bounded by the source lot, not by `capacityKgPerDay - processedTodayKg` (`processing-batch-wizard.tsx:41-47`), so an over-capacity batch is only refused after commit (`value-added-processing.ts:786-800`).
- The 180-day shelf is treated exactly like a 7-day one: a single Inbox alert inside the last seven days (`observe-alerts.ts:2110-2190`) and no amber-30/red-7 ladder, no kg at risk, no "a long shelf is still a clock" framing.
- Spoilage is a silent 60% haircut in the ledger unless the player reads the Inbox prose (`value-added-processing.ts:1063-1094`).
- The line card has no next action and the empty state is "No processing records match" (`processing-desk.tsx:207-210`), not "Harvest or buy a raw lot to feed the freezer".
- The payback and the idle-capacity cost are invisible; the Finance desk can show debt/NAV gauges (`finance-desk.tsx:225-240`) but nothing connects a $56,000 line to its utilization.

## Proposed UX

- **Shop -> Processing card** (new section beside the product tabs): `Blast freezer - $56,000. 300 kg/day. Keeps about 97%. 180-day shelf. Sells near $15/kg - the volume line.` with a throughput glyph and `6 lines max` note.
- **Build confirm**: capital, included structure, placement, cash before -> after, `2 of 6 processing lines`, a one-line payback caution from 300 kg/day at $15/kg, and the NAV line `adds $56,000 to farm assets (once)`.
- **Holdings -> Freezing line card**: `Blast freezer · 135 / 300 kg today · 2 batches · oldest 42 d · 138 d to expiry`, a segmented capacity bar, `Line used 45% today - idle capacity costs you`, and `Next best action: freeze the 400 kg potato lot`.
- **Batch dialog**: a line selector defaulting to `Blast freezer · 300 kg/day · 97% kept`; a raw-lot picker sorted by kg at risk with product, grade, age and compatible/incompatible states plus a reason; a kg number field and slider capped at `min(lot kg, 300 - used today)`; preview `2,000 kg potato -> 1,940 kg frozen · shelf 180 d · est. gross $29,100 · cost $Y` with an `estimate` tag on gross and the exact cost settled; confirm opens the processing form prefilled with `line_id`, `lot_id` and `quantity`.
- **Frozen-lot inspector**: source lot, made-on day, age, `180 d shelf - 138 left`, kg, grade, `$15/kg` register value and expected revenue, with a hold-or-sell line.
- **Aging strip**: text plus bar, amber at 30 days and red at 7, with `kg at risk` and value at risk; the thresholds change wording, not just colour.
- **Sale panel**: read-only `$15.00/kg`, net of any haircut, gate status (`lien`, withdrawal, phase) and the settlement ticket.
- **Compare strip** on the line card: `Freezing 97% · $15/kg · 180 d` against `Canning 90% · $12/kg · 365 d` for the same lot.
- **Primary flow:** build from the card -> feed it a harvested lot -> preview 1,940 kg -> run -> inspect -> keep it fed for three days -> sell -> reconcile the ticket against the estimate.
- **Empty state:** `Freezer empty - harvest or buy a raw lot, then start a batch.`

## Data and server needs

- `DeskViews.valueAdded` is typed `unknown` (`protocol.ts:949`) and filled with only counts (`observe.ts:2841-2848`); project lines (kind, capacity, used today, resale) and batches (source lot, output lot, produced day, shelf life, spoilage) - the status tool already assembles this (`registry/value-added-processing.ts:170-240`).
- Publish the line profiles to the client for the Shop card and preview, or include them in tool metadata (`value-added-processing.ts:80-206`).
- Require or prefill `line_id` and filter the lot picker by `rawInputProductId` compatibility (`value-added-processing.ts:220-260`); expose remaining daily capacity per line.
- Return the finished-good register price in the saleable-lot quote (`registry/markets.ts:171,915`).
- Publish expiry as structured lot facts (deadline day and year) rather than an Inbox sentence (`observe-alerts.ts:2160-2175`).
- Add processing tools to `decision-trace.ts:20-94`; today `process_value_added_batch` falls through to `other`.
- Surface idle and aging events in the Inbox feed (`observe-views.ts:4423-4424` already collects value-added alerts).

## Accessibility

- Keyboard path: Shop/Processing card -> build confirm -> batch wizard -> sale, with Escape returning at every step (`action-dialog.tsx` dialog already traps focus).
- The throughput gauge is text first (`135 of 300 kg today, 45%`) with the bar as a second channel; the aging strip states days and kg in words at each colour change.
- Units everywhere: `kg`, `kg/day`, `$/kg`, `$`, days; the yield is readable as "one thousand nine hundred forty kilograms from two thousand".
- The kg slider always has the numeric field as its twin (`processing-batch-wizard.tsx:162-182` already pairs an input with the lot maximum).
- Reduced motion removes the gauge fill and the count-up; the sale count-up ends exactly on the settled value and can be skipped (`juice.ts:7-23`; `global.css:216-219`).
- The lot picker and line card are lists, not colour-coded tiles, so a screen reader reads product, grade, kg and compatibility per row.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a raw lot, understands a lot as stock, and has read a capacity number somewhere (storage or equipment).
- **Likely misconception:** build it and profit follows. The line card must show utilization and say that idle capacity costs money; feeding the freezer is the job.
- **First success:** run one large batch, see `2,000 -> 1,940`, sell the frozen lot at $15/kg, and keep the line busy for three days.
- **Teaching order:** capital and throughput -> yield -> batching -> utilization -> the 180-day shelf -> comparing with canning.
- **Safe practice:** no auto-sell exists, the batch previews before commit, and the source lot is consumed once (`value-added-processing.ts:737-757`), so a duplicate batch cannot double-mint and experimenting costs at most a partial batch.

## Usability risks

- **Building the line with nothing to feed it** - prevention: the build confirm shows the volume needed at 300 kg/day and the card shows an idle prompt; recovery: the empty state points to harvest or buying a raw lot.
- **Ignoring the 180-day shelf** - prevention: amber at 30 and red at 7 with kg and value at risk; recovery: a salvage sale reports the kg and value lost, never a silent disappearance.
- **Trusting the estimated gross as final** - prevention: `estimate` on the preview and the exact cost beside it; recovery: the sale ticket reconciles estimate with actual line by line.
- **Over-capacity batches** - prevention: the slider caps at remaining daily capacity; recovery: `300 kg today, the rest tomorrow` keeps the lot intact.

## Emotional experience and pacing

- **Before:** industrial ambition - a big freezer and steady income.
- **During:** logistics focus - line up lots, watch the gauge rise, keep it fed.
- **After:** satisfaction at volume moved without waste, and a clean ticket.
- **Peak and ending:** a fully utilized day is the peak; the price-dip hold decision - sell now at $15 or hold frozen stock - is the ending. Remove the feeling that the line is a mystery box that turns lots into "something".

## Juice and feedback moments

- **Build line** (level 2): the line card stamps in and capital posts once; reduced motion: instant card and ledger line; sound: construction thud, opt-in.
- **Big batch complete** (level 2): the 97% output mints with its lot id and the kg counts up to the exact value; reduced motion: static figures with a highlight; sound: none.
- **Utilization gauge** (level 1): the gauge fills through the day with a text percentage; reduced motion: static number; sound: none.
- **Sale** (level 3): proceeds count to the exact value and settle; reduced motion: final figures with a highlight; sound: register, opt-in; a loss gets a quieter treatment.

## Open questions

- Is 300 kg/day too much capacity for the early game, making the line idle by default?
- Does the utilization nudge feel helpful or nagging once it repeats every day?
- Should freezing or canning be the recommended first line for a steady-income strategy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell frozen goods without JSON.
- [ ] 97% yield and 300 kg/day are visible before commitment.
- [ ] Idle capacity is surfaced as an economic nudge.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behaviour, lot minting and lot ids.
- Sale gates, lien checks and NAV.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - line cards + aging ladder
  - batch wizard
- **Still open** (this report's own Gaps):
  - There is no freezing identity anywhere: the line is one more record in the generic Processing desk, whose record filter is a regex over kinds (`processing-desk.tsx:13-17`), so a frozen lot, a cheese vat and a canning batch look the same. - still open
  - The four numbers that sell the line - $56,000, 300 kg/day, 97%, 180 days, $15/kg - are never in one place before the build confirm (`value-added-processing.ts:106-128`). - still open
  - Utilization is the prompt's central lesson and it has no visual form. The engine already computes per-line used/remaining kg for the status tool (`registry/value-added-processing.ts:186-225`), but the guided surface only shows counts (`observe.ts:2841-2848`). - still open
  - The "Guided batch" wizard can select `build_processing_line` because its filter is `/process|batch|packag|.../` over the tool name (`processing-batch-wizard.tsx:11,33-35`); a player who asked to run a batch can be dropped into a build form. - still open
  - The preview cannot do the one calculation the prompt prints. It reads `expected` and `shelf` from the raw lot's fields (`processing-plan.ts:115-119,142-147`), so a lot with no such fields says "unknown until processed", and a lot with an `ageDays` field can have its age mislabelled as shelf life via the `DAYS` fallback (`116-119`). - still open
  - Quantity is bounded by the source lot, not by `capacityKgPerDay - processedTodayKg` (`processing-batch-wizard.tsx:41-47`), so an over-capacity batch is only refused after commit (`value-added-processing.ts:786-800`). - still open
  - The 180-day shelf is treated exactly like a 7-day one: a single Inbox alert inside the last seven days (`observe-alerts.ts:2110-2190`) and no amber-30/red-7 ladder, no kg at risk, no "a long shelf is still a clock" framing. - still open
  - Spoilage is a silent 60% haircut in the ledger unless the player reads the Inbox prose (`value-added-processing.ts:1063-1094`). - still open
  - The line card has no next action and the empty state is "No processing records match" (`processing-desk.tsx:207-210`), not "Harvest or buy a raw lot to feed the freezer". - _likely addressed - verify_ (wave: "line cards + aging ladder")
  - The payback and the idle-capacity cost are invisible; the Finance desk can show debt/NAV gauges (`finance-desk.tsx:225-240`) but nothing connects a $56,000 line to its utilization. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
