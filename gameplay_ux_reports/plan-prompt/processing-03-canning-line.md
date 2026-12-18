# Canning line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-03-canning-line.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Canning is a real profile in the shared value-added chain: the Shop Processing tab shows the modest capital, 240 kg/day capacity, ~90% yield, 365-day shelf and read-only price (`src/_astro/src/components/game/shop-dialog.tsx:598-654`), and the desk's aging ladder has a dedicated long-shelf sentence — "`N days left - a year is still a clock`" — plus gentle 45/10 thresholds (`src/_astro/src/game/processing-plan.ts:226-238`, `:282-288`). The batch wizard previews in→out, shelf and estimated gross and compares the same lot across compatible lines (`src/_astro/src/components/game/processing-batch-wizard.tsx:240-285`). What is missing is canning-specific guidance: no surplus/low-grade-first lot sorting, no "value forgone for a premium lot" line, no Hold control, no multi-batch queue, no published before/after grade, and the typed kg is not sent to the engine (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`). The earlier report's `observe-alerts.ts` citation is stale — that file is absent from the current server tree.

## What the prompt asks for

- Make canning the approachable first line: modest capital, high yield, long shelf.
- Show 90% yield and 365-day shelf as the reasons to choose it.
- Keep $12/kg honest and market-set.
- Let the player batch real raw lots and inspect outputs.
- Make raw-quality carry-through visible despite the lower price.
- Warn that even 365 days is a clock, not forever.
- Keep failures specific and recoverable.
- Loop: build → pick a surplus/low-grade lot → preview 90% out → run → store → sell → reconcile.
- Raw-lot picker that makes a surplus lot recognisable; outlets as a labelled list; no lot id typed.
- Shop card with "steady, low-waste line" framing and a build confirm.
- Line card with capacity, batches, days to expiry and next action.
- Batch dialog with capped kg and live in→out/shelf/value preview.
- Lot inspector and sale panel with read-only price.
- Empty state, NAV counted once, in-dialog receipt with "Jar another"/"Done".
- Accessibility: keyboard path, text+bar clock, units, numeric field plus slider, 360 px stacking, 44 px steps, axe-clean.
- AI cockpit view of capacity, queue, clock, spoilage, sale gate and NAV.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but a named piece is missing/generic; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build line with modest capital, high yield, long shelf | yes | yes | partial | Shop tab renders each profile's capital, capacity, yield, shelf and price (`src/_astro/src/components/game/shop-dialog.tsx:598-654`) |
| 90% yield and 365-day shelf shown before commitment | yes | yes | no | Profile line "`{capacity} kg/day · {yield}% yield · {shelf}-day shelf · sells near ${price}/kg`" (`:620-625`); `ProcessingLineProfileView` at `src/_elysia/app/src/protocol.ts:3058-3070` |
| Read-only $12/kg enforced | yes | yes | partial | "Sale (read-only)" and register quote (`src/_astro/src/components/game/processing-desk.tsx:237-246`, `:287-292`); caller price ignored by engine (`src/farmbench/tools/registry/value-added-processing.ts:159-164`) |
| Raw-lot picker recognises surplus/low-grade | partial | partial | no | Wizard rows show product, grade, quantity and value (`src/_astro/src/components/game/processing-batch-wizard.tsx:191-238`) but do not sort surplus first or show value forgone |
| 90% input→output preview | yes | yes | no | `batchPreview` output = `floor(plannedKg × yieldRatio)`, shown as `Batch` line (`src/_astro/src/game/processing-plan.ts:581-603`) |
| Quality carry-through visible | no | no | no | Only `outputGrade` is published; `gradeLadder` explicitly refuses a was/now pair (`src/_astro/src/game/processing-plan.ts:325-354`; `src/_elysia/app/src/protocol.ts:3039`) |
| Quantity bounded, defaulted, actually consumed | partial | partial | no | Wizard caps at `min(lot kg, remainingKg)`, defaults max (`:41-46`, `:75-88`), but confirm omits quantity for `process_value_added_batch` (`:148-153`) |
| Run batch and inspect canned lot | partial | partial | partial | Lot inspector for oldest batch: source, made-on day/year, age, shelf, kg, grade, booked value (`src/_astro/src/components/game/processing-desk.tsx:372-386`) |
| 365-day clock with gentle 45/10 thresholds | yes | partial | partial | `PROCESSING_AGING_THRESHOLDS.canning = {amber:45, red:10}` and the "a year is still a clock" sentence (`src/_astro/src/game/processing-plan.ts:226-238`, `:282-288`); `AgingClock` (`:159-196`) |
| Hold a lot | no | no | no | No Hold verb; held state is only an engine flag (`src/_astro/src/components/game/processing-desk.tsx:62-65`) |
| Spoilage warned and reported | partial | partial | partial | Salvage sentence (`:247-251`); spoiled count badge (`:359-365`) |
| Receipt with settled batch/sale lines | partial | partial | no | Generic `ToolReceipt`/`ReceiptStage` (`:492-506`, `:984-1012`); no "Jar another" stage |
| NAV counted once | partial | partial | no | Lines and finished goods are NAV-bearing (`src/_elysia/app/src/protocol.ts:3006-3020`, `:3043-3055`); no per-line NAV card |
| Compare canning with freezing | yes | n/a | no | `compareStrip` prices the same lot across compatible lines and is rendered in the desk (`src/_astro/src/game/processing-plan.ts:377-400`; `src/_astro/src/components/game/processing-desk.tsx:786-806`) |
| Empty state for no raw lots | yes | yes | no | Wizard says "No raw lots available - harvest or buy first" (`src/_astro/src/components/game/processing-batch-wizard.tsx:198-203`); desk says "No processing lines built" (`:767-772`) |

## Gaps

- The "steady, low-waste line" / surpluses framing is absent: the Shop card renders only the generic profile sentence "Turns {input} into {kind}" (`src/_astro/src/components/game/shop-dialog.tsx:626-629`).
- No surplus-first sorting and no "value forgone" line for feeding a premium lot: wizard lots are ordered by discovery, not grade or value (`src/_astro/src/components/game/processing-batch-wizard.tsx:57-61`, `:206-232`).
- The typed kg is not the consumed kg (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`; engine `src/farmbench/tools/registry/value-added-processing.ts:111-138`).
- Only the oldest non-spoiled batch is inspected (`src/_astro/src/components/game/processing-desk.tsx:310-317`); `batchesInFlight` is projected but not rendered as a queue (`src/_elysia/app/src/protocol.ts:3077-3079`).
- No quality carry-through — the before-grade is explicitly not published (`src/_astro/src/game/processing-plan.ts:325-354`).
- No Hold control and no explicit "long hold is a visible choice" statement in the sale panel.
- The aging inbox letter cannot be verified: `observe-alerts.ts` is gone from the server tree, so the desk cannot truthfully say a letter was sent.
- No canning objective or tutorial step; the only guided entry is a generic "Guided batch" button (`src/_astro/src/components/game/processing-desk.tsx:752-756`).

## Proposed UX

Reuse **Shop → Processing**, the **Processing desk**, the **batch wizard**, the shared **action dialog**, the **plan queue** for an "keep one batch running" duty and the **AI cockpit** timeline. No new desk.

- **Shop card:** add "Canning keeps about 90% of the input and jars last a year — a steady, low-waste line that turns a glut into stock." Keep capital, capacity, shelf, price, cash-after and cannot-undo note (`src/_astro/src/components/game/shop-dialog.tsx:620-640`).
- **Build confirmation:** preview `$32,000 · 240 kg/day · ~90% yield · 365-day shelf · ~$12/kg (estimate)`, then a settled "Canning line built" receipt.
- **Lot step:** sort lots so surplus/low-grade lots appear first, and show a "value forgone" chip when a high-grade lot is chosen, computed from the published lot value and the line's register — never invent a price (`src/_astro/src/components/game/processing-batch-wizard.tsx:206-232`).
- **Batch dialog:** replace the editable kg with a read-only "processes the lot up to today's remaining capacity (240 kg)" line; keep `Batch`, `Shelf life`, `Est. gross (estimate)` preview lines (`src/_astro/src/game/processing-plan.ts:589-603`) and add "Grade in → grade out" as `NotPublished` (`src/_astro/src/components/common/game-ui.tsx:213`).
- **Line card:** add a three-row batch queue with kg/age/days-left; keep the "a year is still a clock" sentence for the oldest lot (`src/_astro/src/game/processing-plan.ts:282-288`).
- **Lot inspector:** add "Sell now / Hold"; Hold pins the lot with "held — still aging" and no value change. State the long hold as a choice, not a default.
- **Receipt:** settle in-dialog with "1,000 kg → 900 kg canned, shelf 365 days" then "$12/kg × 900 kg = $10,800" with "Jar another" / "Done" (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **AI cockpit:** add a processing card with capacity, queue, expiry countdown, spoilage risk, sale gate and NAV contribution (`src/_astro/src/islands/AIScreen.tsx:87`; `src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- `ValueAddedDeskView` already publishes lines, batches, finished lots and the catalog (`src/_elysia/app/src/protocol.ts:3073-3084`; normalized at `src/_elysia/app/src/sessions/observation.ts:1396-1432`). Rendering all batches needs no new field.
- A "value forgone" chip needs the raw lot's `valueCents`/grade and the line's `salePriceCentsPerKg`; both are already projected (`src/_astro/src/game/processing-plan.ts:79-112`; `src/_elysia/app/src/protocol.ts:3058-3070`).
- Quality carry-through needs the input grade on the batch beside `outputGrade` (`src/_elysia/app/src/protocol.ts:3022-3040`).
- The batch receipt needs settled kg/outcome lines from the engine; `ToolReceipt` renders whatever `details` are published (`src/_astro/src/components/common/game-ui.tsx:364-489`).
- A "letter sent at N days" note needs the server to publish the alert; do not infer it client-side.
- Redaction/privacy: human lot labels in visible text, ids in a Details disclosure; no operator fields in the cockpit trace.

## Accessibility

- Keyboard path: Shop → Build → Review → Receipt → desk → "Guided batch" → Line → Input → Quantity → Review → Sale; Escape closes with a discard guard and focus return (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- Shelf clock is text plus `MetricGauge`; "N days left" is the accessible name and the 45/10 bands are worded (`src/_astro/src/components/game/processing-desk.tsx:178-195`).
- Units: kg, kg/day, $/kg, $, days with tabular figures (`:339-341`).
- Numeric field plus slider where a real control exists; if replaced by a read-only capacity line, keep the text (`src/_astro/src/components/game/processing-batch-wizard.tsx:324-344`).
- 360 px: line grid collapses to one column (`:773`), queue/receipt wrap, step buttons 44 px, axe-clean with the dialog open.
- Names match visible content: "Start batch", "Sell", "Release the lien"; lot id in a disclosure, not the card's accessible name.
- Reduced motion honoured globally (`src/_astro/src/styles/global.css:216`); the expiry text is announced, not only drawn.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested raw lot and can read a capacity number.
- **Likely misconception:** a long shelf life means no clock. The line card keeps the countdown visible with the "a year is still a clock" sentence (`src/_astro/src/game/processing-plan.ts:282-288`).
- **First success:** build the $32,000 line, run one batch of a surplus lot and sell the canned goods.
- **Teaching order:** modest capital and high yield → batching → long shelf → selling → smoothing seasonal cash with `compareStrip` (`src/_astro/src/game/processing-plan.ts:377-400`).
- **Safe practice:** duplicate batch refused without double mint; a refused sale keeps the lot (`src/farmbench/tools/registry/value-added-processing.ts:139-150`).

## Usability risks

- **Feeding the line a premium lot** — prevention: surplus-first sort and a value-forgone chip; recovery: preview shows estimated gross before running (`src/_astro/src/game/processing-plan.ts:585-603`).
- **Ignoring expiry because it is far away** — prevention: amber 45 / red 10 with "a year is still a clock" (`:282-288`); recovery: spoilage reported with kg and salvage value (`src/_astro/src/components/game/processing-desk.tsx:247-251`).
- **Over-capacity batches** — prevention: 240 kg/day cap with `cappedByCapacity` warning (`:566-580`); recovery: reduce or split.
- **Expecting a better price than $12/kg** — prevention: read-only price on Shop and sale panel; recovery: hold-versus-sell is shown as a choice.
- **Trust risk — a far-off expiry read as "no clock".** Prevention: keep "days to expiry" visible with the amber band; recovery: a stale lot offers salvage, not zero.
- **Disabled option with invisible reason.** Prevention: "Not enough cash" and lien `title={reason}` (`src/_astro/src/components/game/shop-dialog.tsx:636-653`; `src/_astro/src/components/game/processing-desk.tsx:262-266`); recovery: enabling action one click away.

## Emotional experience and pacing

- **Before:** pragmatism — a glut to turn into something storable.
- **During:** easy rhythm — batch, store, no panic.
- **After:** satisfaction at almost no waste and stock that waits for demand.
- **Peak and ending:** the first sealed-jar lot is the peak; a winter sale from stock is the ending.
- **Feeling to remove:** panic about the 365-day clock, and complacency that it is not a clock at all.

## Juice and feedback moments

- **Build line** (level 2): line card appears, capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): canned lot mints at 90% output; reduced motion: static; sound: none.
- **Sale** (level 2): proceeds post once and the ledger settles; reduced motion: final figures; sound: register, opt-in.

## Open questions

- Does a 365-day shelf teach anything if the run is 365 days?
- Is $12/kg low enough that students prefer freezing, and is that the intended lesson?
- Should canning be the default first processing line in the tutorial?

## Acceptance criteria

- [ ] A student can build, batch and sell canned goods without JSON or a tool name.
- [ ] 90% yield and 365-day shelf are visible before commitment.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported even on the long clock.
- [ ] Quality carries into the finished lot, or the UI says it is not published.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] No lot id, tool name or JSON appears on the Shop card, batch dialog or receipt.
- [ ] Batch kg is bounded and defaulted, and the UI never accepts a kg the engine ignores.
- [ ] Review shows 90% output, shelf life and estimated gross before running; the receipt settles the sale with "Jar another".
- [ ] A premium lot shows its forgone value before batching; a 365-day lot still shows days to expiry.
- [ ] At 360 px there is no overflow, axe is clean with the dialog open, and a test names the 90% yield and the amber 45 / red 10 expiry warning.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables (`src/farmbench/engine/value-added-processing.ts:57-106`).
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
- Accepting a batch quantity as a tool argument, or publishing why it cannot be accepted (`src/farmbench/tools/registry/value-added-processing.ts:111-174`).
