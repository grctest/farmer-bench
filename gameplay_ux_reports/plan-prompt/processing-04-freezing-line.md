# Freezing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-04-freezing-line.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Freezing is projected as a full value-added profile — $56,000 capital, 300 kg/day, ~97% yield, 180-day shelf, read-only $15/kg (`src/_astro/src/components/game/shop-dialog.tsx:598-654`) — and the Processing desk gives every line a **utilization** treatment: a `MetricGauge` of `usedTodayKg / capacityKgPerDay` plus the sentence "Line used N% today — idle capacity costs you" (`src/_astro/src/components/game/processing-desk.tsx:318-351`). The `CapacityPlanner` divides published remaining kg across compatible lots oldest-first, explicitly labelled "a plan, not a booking" (`:399-468`; `src/_astro/src/game/processing-plan.ts:432-522`). The batch wizard bounds and defaults kg and previews 97% out, shelf and estimated gross (`src/_astro/src/components/game/processing-plan.ts:524-617`). Still missing: the typed kg is not transmitted to the engine (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`), no Hold control, no batch queue, no before/after grade, and no disabled-lot picker reason. The earlier `observe-alerts.ts` citation is stale — that file is not in the current server tree.

## What the prompt asks for

- Make freezing the throughput champion: 300 kg/day and 97% yield.
- Show $56,000 capital and 180-day shelf as the trade-off for that speed.
- Keep $15/kg market-set and consistent.
- Encourage volume planning — an idle freezer is wasted capital.
- Make raw quality carry through and spoilage visible.
- Keep every failure specific and recoverable.
- Loop: build → line up lots → preview big batch → run → monitor utilization → sell → refill.
- Raw-lot picker with crop, kg and grade — never a lot id; whole-kg field with slider and unit chip.
- Shop card with "the volume line" framing; build confirm with capital/assets/placement.
- Line card with a throughput gauge, batches, age, days to expiry and "line is idle — feed it".
- Batch dialog with big slider and preview: kg in → 97% out, shelf, value, cash effect.
- Lot inspector and sale panel with read-only price.
- Empty state, NAV counted once, in-dialog receipt with "Start another"/"Done".
- Accessibility: keyboard path, text+bar gauges, units, slider + number group at 44 px, 360 px stacking, axe-clean.
- AI cockpit view of utilization, queue, clock, spoilage, sale gate and NAV.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but a named piece is missing/generic; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build line with capital, throughput, yield | yes | yes | partial | Shop Processing tab renders capital, capacity, yield, shelf and price (`src/_astro/src/components/game/shop-dialog.tsx:598-654`) |
| 97% yield and 300 kg/day shown before commitment | yes | yes | no | Profile line "`{capacity} kg/day · {yield}% yield · {shelf}-day shelf · sells near ${price}/kg`" (`:620-625`) |
| Utilization gauge / idle nudge | yes | partial | partial | `MetricGauge` + "Line used N% today — idle capacity costs you" (`src/_astro/src/components/game/processing-desk.tsx:318-351`) |
| Capacity planner across lines | yes | yes | no | `CapacityPlanner` renders `capacityPlan` assignments and leftovers, labelled "a plan, not a booking" (`:399-468`; `src/_astro/src/game/processing-plan.ts:432-522`) |
| Raw-lot picker with crop / kg / grade | yes | partial | no | Wizard lot rows show product, grade, quantity, held days, value (`src/_astro/src/components/game/processing-batch-wizard.tsx:191-238`) |
| Disabled lot rows state a reason | no | no | no | Wizard filters by `lineAccepts` only and drops non-matching lots silently (`:57-61`); capacity leftovers carry reasons but are a separate card (`src/_astro/src/game/processing-plan.ts:418-430`, `:492-498`) |
| Big-batch preview (kg in → 97% out, shelf, value) | yes | yes | no | `batchPreview` lines and `cappedByCapacity` warning (`src/_astro/src/game/processing-plan.ts:571-603`) |
| Quality carry-through | no | no | no | Before-grade explicitly not published (`src/_astro/src/game/processing-plan.ts:325-354`) |
| Quantity bounded by lot and today's 300 kg/day, defaulted | partial | partial | no | Wizard cap `min(lot kg, remainingKg)` and max default (`:41-46`, `:75-88`), but confirm omits quantity for `process_value_added_batch` (`:148-153`) |
| 180-day clock with amber 30 / red 7 | yes | partial | partial | `PROCESSING_AGING_THRESHOLDS.freezing = {amber:30, red:7}` (`src/_astro/src/game/processing-plan.ts:226-238`); `AgingClock` (`src/_astro/src/components/game/processing-desk.tsx:159-196`) |
| Hold / auto-feed with minimum-stock guard | no | no | no | No Hold verb; no duty card in the desk (`src/_astro/src/components/game/processing-desk.tsx:62-65`, `:694-943`) |
| Spoilage warned and reported | partial | partial | partial | Salvage sentence and spoiled count (`:247-251`, `:359-365`) |
| Read-only $15/kg enforced | yes | yes | partial | "Sale (read-only)" register quote (`:237-246`, `:287-292`); caller price ignored by engine (`src/farmbench/tools/registry/value-added-processing.ts:159-164`) |
| Receipt with settled big-batch lines | partial | partial | no | Generic `ToolReceipt`/`ReceiptStage` (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:984-1012`); no "Start another" stage |
| NAV counted once | partial | partial | no | Lines/finished goods are NAV-bearing (`src/_elysia/app/src/protocol.ts:3006-3020`, `:3043-3055`); no per-line NAV card |

## Gaps

- The quantity the player types is deliberately not prefilled into `process_value_added_batch` (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`; engine `src/farmbench/tools/registry/value-added-processing.ts:111-138`), so a "2,000 kg" preview can settle differently. This is the biggest trust gap for a volume line.
- Non-matching lots are dropped from the picker without a visible reason (`src/_astro/src/components/game/processing-batch-wizard.tsx:57-61`, `:198-236`); only the separate capacity planner's `leftovers` carry reasons (`src/_astro/src/game/processing-plan.ts:418-430`, `:492-498`).
- Only the oldest non-spoiled batch is inspected; `batchesInFlight` and `spoiledBatches` are projected but not shown as a queue (`src/_astro/src/components/game/processing-desk.tsx:310-317`; `src/_elysia/app/src/protocol.ts:3077-3079`).
- No quality carry-through — before-grade not published (`src/_astro/src/game/processing-plan.ts:325-354`).
- No Hold control and no auto-feed duty card with a minimum-stock guard; the only guided entry is a generic "Guided batch" button (`src/_astro/src/components/game/processing-desk.tsx:752-756`).
- A missing grade or shelf date is rendered as `n/a`/`shelf not published` in the lot inspector rather than an explicit "not graded" / "shelf date unknown" with a next step (`src/_astro/src/components/game/processing-desk.tsx:376-384`, `:355-357`).
- The inbox aging alert cannot be verified: `observe-alerts.ts` is absent from the current server tree.

## Proposed UX

Reuse **Shop → Processing**, the **Processing desk** (line card + `CapacityPlanner`), the **batch wizard**, the shared **action dialog**, the **plan queue** for an auto-feed duty and the **AI cockpit** timeline. No new desk.

- **Shop card:** add "The volume line — keep it fed: 300 kg/day, keeps about 97%, jars/frozen stock last 180 days"; keep cash-after and cannot-undo note (`src/_astro/src/components/game/shop-dialog.tsx:620-640`).
- **Build confirmation:** preview `$56,000 · 300 kg/day · ~97% yield · 180-day shelf · ~$15/kg (estimate)`, then a "Freezing line built" receipt.
- **Line card:** keep the utilization gauge and "Line used N% today — idle capacity costs you"; add a compact batch queue (kg, age, days left) and a "line is idle — feed it" prompt driven by `nextAction` (`src/_astro/src/components/game/processing-desk.tsx:328-370`).
- **Picker:** render ineligible lots as disabled rows with the reason already used by `CapacityLeftover.reason` — "already frozen", "past shelf life", "reserved", "no line accepts this product" — and link each to Inspect or salvage (`src/_astro/src/game/processing-plan.ts:418-430`, `:452-499`).
- **Batch dialog:** keep the bounded, defaulted whole-kg field but, because the tool ignores it, show a read-only "up to today's remaining 300 kg/day; surplus stays in the lot" line; add "Grade in → grade out" as `NotPublished` (`src/_astro/src/components/common/game-ui.tsx:213`).
- **Lot inspector:** render missing grade/shelf as "not graded" / "shelf date unknown" with a next step, never a blank or zero (`:376-384`). Add "Sell now / Hold" with Hold pinning "held — still aging".
- **Receipt:** settle in-dialog with "2,000 kg → 1,940 kg frozen, shelf date", `$15/kg × kg` and net cash, with "Start another" / "Done" (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **AI cockpit:** add a processing card with utilization %, queue, expiry countdown, spoilage risk, sale gate and NAV contribution (`src/_astro/src/islands/AIScreen.tsx:87`).

## Data and server needs

- `ValueAddedDeskView` publishes lines, batches, finished lots and the catalog (`src/_elysia/app/src/protocol.ts:3073-3084`; normalized at `src/_elysia/app/src/sessions/observation.ts:1396-1432`). `usedTodayKg` and `remainingKg` already support the utilization gauge (`:3010-3012`).
- Disabled-lot reasons can reuse `CapacityLeftover.reason` from `capacityPlan` — no new engine field needed (`src/_astro/src/game/processing-plan.ts:418-430`).
- Quality carry-through needs the input grade on the batch beside `outputGrade` (`src/_elysia/app/src/protocol.ts:3022-3040`).
- The receipt needs settled kg/outcome lines published by the engine; `ToolReceipt` renders whatever `details` exist (`src/_astro/src/components/common/game-ui.tsx:364-489`).
- Redaction/privacy: human lot labels in visible text, ids in a Details disclosure; no operator fields in the cockpit trace.

## Accessibility

- Keyboard path: Shop → Build → Review → Receipt → desk → "Guided batch" → Line → Input → Quantity → Review → Sale; Escape closes with a discard guard and focus return (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- The quantity group is a labelled control ("Batch size, kg") with numeric field and step buttons; `aria-label="Batch quantity"` exists today (`src/_astro/src/components/game/processing-batch-wizard.tsx:324-344`). Keep arrow-key stepping and 44 px targets.
- Utilization and shelf life pair `MetricGauge` with text "used 45% today" / "N days left" (`src/_astro/src/components/game/processing-desk.tsx:318-351`, `:178-195`).
- Units: kg, kg/day, $/kg, $, days with tabular figures (`:339-341`).
- 360 px: the batch dialog stacks picker → slider → preview → footer; step buttons 44 px; axe-clean with the dialog open.
- Names match visible content: "Start batch", "Sell", "Release the lien"; lot id in a disclosure.
- Reduced motion honoured globally (`src/_astro/src/styles/global.css:216`); gauges carry meaning as text.

## Player mental model and learnability

- **Prerequisites:** the student has reliable harvest volume, knows a lot is stock and has read a capacity gauge.
- **Likely misconception:** build it and profit follows. The line card's "idle capacity costs you" sentence makes keeping the freezer fed the job (`src/_astro/src/components/game/processing-desk.tsx:348-351`).
- **First success:** run a large batch, sell it and keep the line busy for three days.
- **Teaching order:** capital/throughput/yield → batching → utilization → 180-day shelf → compare with canning (`src/_astro/src/game/processing-plan.ts:377-400`).
- **Safe practice:** no auto-sell; duplicate batch refused without double mint (`src/farmbench/tools/registry/value-added-processing.ts:139-150`).

## Usability risks

- **Building with nothing to feed it** — prevention: unlock requires volume and the card shows the idle prompt; recovery: wizard empty state points to harvest/buy (`:198-203`).
- **Ignoring the 180-day shelf** — prevention: amber 30 / red 7 with kg at risk (`src/_astro/src/game/processing-plan.ts:266-280`); recovery: spoilage reported with kg and salvage (`src/_astro/src/components/game/processing-desk.tsx:247-251`).
- **Treating throughput as automatic** — prevention: "used 45% today" gauge; recovery: an auto-feed duty with a minimum-stock guard in the plan queue.
- **Trust risk — a previewed 1,940 kg that the tool may not honour.** Prevention: state the "up to remaining capacity" rule on the quantity line; recovery: the receipt names the settled kg.
- **Disabled option with invisible reason.** Prevention: disabled picker rows carry `CapacityLeftover.reason`; recovery: row links to Inspect/salvage.
- **Missing grade or shelf date read as fine** — prevention: "not graded" / "shelf date unknown"; recovery: inspector offers grading or salvage.

## Emotional experience and pacing

- **Before:** industrial ambition — a big freezer and steady income.
- **During:** logistics focus — line up lots, keep utilization high.
- **After:** satisfaction at volume moved without waste.
- **Peak and ending:** a fully utilized day is the peak; the price-dip hold decision is the ending.
- **Feeling to remove:** anxiety that a big number in the preview is a promise the engine will not keep.

## Juice and feedback moments

- **Build line** (level 2): card appears, capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Big batch complete** (level 2): 97% output mints with its lot reference; reduced motion: static; sound: none.
- **Utilization gauge** (level 1): gauge fills with a text percentage; reduced motion: static number; sound: none.
- **Sale** (level 3): proceeds count to the exact settled value; reduced motion: final figures with highlight; sound: register, opt-in.

## Open questions

- Is 300 kg/day too much capacity for the early game, making the line idle by default?
- Does the utilization nudge feel helpful or nagging?
- Should freezing or canning be the recommended first line for a steady-income strategy?

## Acceptance criteria

- [ ] A student can build, batch and sell frozen goods without JSON or a tool name.
- [ ] 97% yield and 300 kg/day are visible before commitment.
- [ ] Idle capacity is surfaced as an economic nudge.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported; quality carries through or is marked unpublished.
- [ ] NAV counts line and stock once; failures are specific and recoverable.
- [ ] The batch dialog shows lot, kg in, kg out, shelf date, estimated gross and cash effect with gross labelled "estimate".
- [ ] Batch kg is whole, bounded, unit-labelled and defaulted; the UI never accepts a kg the tool ignores.
- [ ] Line card, batch dialog and sale receipt share one shell and end in an in-dialog receipt with a next step.
- [ ] At 360 px the dialog has no overflow, targets are 44 px, axe is clean, and a test names the 97% in/out preview.
- [ ] A disabled lot shows its reason and a missing grade/shelf date reads "not graded"/"unknown", never zero.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables (`src/farmbench/engine/value-added-processing.ts:57-106`).
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
- Accepting a batch quantity as a tool argument, or publishing why it cannot be accepted (`src/farmbench/tools/registry/value-added-processing.ts:111-174`).
