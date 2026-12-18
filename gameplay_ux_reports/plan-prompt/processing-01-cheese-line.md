# Cheese processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-01-cheese-line.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The value-added chain is real and unusually well projected: the Shop's Processing tab shows capital, capacity, yield, shelf life, read-only price and a labelled payback estimate (`src/_astro/src/components/game/shop-dialog.tsx:598-654`), and the Processing desk now carries a line card, capacity planner, aging clock, lot inspector, read-only sale panel and a same-lot "which earns more" compare strip (`src/_astro/src/components/game/processing-desk.tsx:297-468`, `:786-806`). The batch wizard is a proper four-step guided flow with a bounded, defaulted quantity and live preview (`src/_astro/src/components/game/processing-batch-wizard.tsx:21-371`). The decisive gap is still honest but unresolved: `process_value_added_batch` takes no quantity argument, so the kg the player types is not the kg the engine consumes (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`; engine `src/farmbench/tools/registry/value-added-processing.ts:111-138`). There is also no Hold control, no per-batch queue (only the oldest non-spoiled batch is inspected), no raw-grade-to-finished-grade carry-through, and no cheese-specific settled receipt. Age-threshold constants live in the client (`src/_astro/src/game/processing-plan.ts:226-238`) while inbox alerts are a separate server concern — a stale-reference finding from the earlier report: `observe-alerts.ts` no longer exists in `src/_elysia/app/src`, and deadline observation now lives in `src/_astro/src/game/deadline-pin.ts:68-88` and `src/_elysia/app/src/sessions/observation.ts`.

## What the prompt asks for

- Make the $90,000 build a clear capital decision with an honest, labelled payback picture.
- A real batch: a raw milk lot goes in, a finished cheese lot comes out, and both are inspectable.
- The 60-day shelf life as a visible clock with amber/red gating, not a surprise.
- A read-only, market-set $85/kg price; the player never types a price.
- Raw milk quality visibly carried into the finished lot.
- Spoilage, a stale lot, a duplicate batch and a lien-blocked sale all visible and recoverable.
- Loop: decide → build → pick lot → preview → run → watch clock → sell → reconcile.
- Raw-lot picker listing kg, grade and age (id never typed); buyers/outlets from a labelled list.
- Shop card with caveat, build confirmation with "cannot be undone quickly" note.
- Line card with capacity gauge, batches, oldest age, days to spoilage and a "next best action" line.
- Batch dialog with a quantity capped by capacity and a live in→out/shelf/value preview.
- Lot inspector and sale panel with read-only price, net proceeds and gate status.
- Empty state, NAV counted once, and an in-dialog receipt with a "Run another batch" next step.
- Accessibility: keyboard path, text+bar clock, units, 360 px stacking, 44 px steps, axe-clean, names matching visible text.
- AI cockpit view of capacity, queue, shelf countdown, spoilage risk, sale gate and NAV contribution.

## Current UX support

Legend: **yes** = the requirement is carried end to end by a current surface; **partial** = a related surface exists but a named piece is missing or generic; **no** = nothing in the current dashboard carries it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build line with cost, economics, payback estimate | yes | yes | partial | Shop tab shows capital, capacity, yield, shelf, price and `Payback at full capacity: ~N days (estimate, before labour, energy and grade)` (`src/_astro/src/components/game/shop-dialog.tsx:598-654`); `ProcessingLineProfileView` projected at `src/_elysia/app/src/protocol.ts:3058-3070` |
| Build confirm with "cannot be undone quickly" | yes | yes | no | Cash-after line and cannot-undo note on the Shop card (`src/_astro/src/components/game/shop-dialog.tsx:637-640`); generic action dialog receipt (`src/_astro/src/components/game/action-dialog.tsx:115-166`) |
| Inspect line (capacity, yield, shelf, price) | partial | partial | no | LineCard shows capacity used/remaining and next action (`src/_astro/src/components/game/processing-desk.tsx:297-397`); yield/price are on the Shop card, not the line card |
| Raw-lot picker with kg / grade / age | yes | partial | no | Wizard lot rows show product, grade, quantity, days held and value (`src/_astro/src/components/game/processing-batch-wizard.tsx:191-238`); generic schema forms in Manual |
| Batch preview (in→out, shelf, est. gross) | yes | yes | no | `batchPreview` emits `Batch`, `Shelf life`, `Est. gross (estimate)`, `Cost` lines (`src/_astro/src/game/processing-plan.ts:524-617`); rendered in the wizard `PreviewPanel` (`src/_astro/src/components/game/processing-batch-wizard.tsx:240-285`) |
| Quality carry-through preview | no | no | no | `gradeLadder` explicitly says "the grade before processing is not published, so no was/now pair" (`src/_astro/src/game/processing-plan.ts:325-354`) |
| Quantity bounded, defaulted, actually consumed | partial | partial | no | Wizard caps at `min(lot kg, remainingKg)` and defaults max (`src/_astro/src/components/game/processing-batch-wizard.tsx:41-46`, `:75-88`) but the confirm deliberately omits quantity for `process_value_added_batch` (`:148-153`) |
| Run batch and inspect output lot | partial | partial | partial | Lot inspector shows source, made-on day/year, age, shelf, kg, grade, booked value for the oldest batch (`src/_astro/src/components/game/processing-desk.tsx:372-386`); batch fields projected at `src/_elysia/app/src/protocol.ts:3022-3040` |
| 60-day clock with thresholds | yes | partial | partial | `PROCESSING_AGING_THRESHOLDS.cheese = {amber:15, red:5}` (`src/_astro/src/game/processing-plan.ts:226-238`); `AgingClock` gauge + sentence (`src/_astro/src/components/game/processing-desk.tsx:159-196`) |
| Hold a lot | no | no | no | No Hold verb in the desk or wizard; `isHeld` only reads an engine flag (`src/_astro/src/components/game/processing-desk.tsx:62-65`, `:829-832`) |
| Spoilage warned and reported with kg | partial | partial | partial | Salvage line in SalePanel (`:247-251`); spoiled count badge (`:359-365`); aging sentence carries `kgAtRisk` (`src/_astro/src/game/processing-plan.ts:266-280`) |
| Read-only $85/kg price enforced | yes | yes | partial | Sale panel header "Sale (read-only)" and register quote (`:237-246`, `:287-292`); engine ignores caller grade/price keys (`src/farmbench/tools/registry/value-added-processing.ts:159-164`) |
| Lien-blocked sale with release path | yes | yes | no | Gate finder + "Release the lien" button with disabled reason (`src/_astro/src/components/game/processing-desk.tsx:218-285`) |
| Receipt with settled batch lines | partial | partial | no | Generic `ReceiptStage`/`ToolReceipt` with settled details (`src/_astro/src/components/game/action-dialog.tsx:492-506`, `:984-1012`); no cheese-specific "Run another batch" stage |
| NAV counted once | partial | partial | no | Lines and stock are NAV-bearing projections (`src/_elysia/app/src/protocol.ts:3006-3020`, `:3043-3055`); no dedicated cheese NAV line in the desk or cockpit |
| Compare cheese vs raw milk | partial | n/a | no | `compareStrip` prices the same lot across compatible lines (`src/_astro/src/game/processing-plan.ts:377-400`), rendered at `src/_astro/src/components/game/processing-desk.tsx:786-806`; it does not compare selling milk raw |

## Gaps

- The typed kg is discarded: the wizard's own note says the form opens with the line and lot, and the confirm block comments that `process_value_added_batch` "has no quantity argument: it consumes the lot up to remaining capacity" (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`). A player who types 500 kg may see the whole lot processed. This is an engine-contract issue listed under Core dependencies.
- Only the oldest non-spoiled batch is inspected (`src/_astro/src/components/game/processing-desk.tsx:310-317`); there is no per-batch queue of id, kg, age and days left. `batchesInFlight` and `spoiledBatches` are projected but never rendered as a queue (`src/_elysia/app/src/protocol.ts:3077-3079`).
- No quality carry-through: `gradeLadder` intentionally publishes only the current grade and says the before-grade is not published (`src/_astro/src/game/processing-plan.ts:325-354`); the lot inspector shows only `outputGrade` (`src/_astro/src/components/game/processing-desk.tsx:382-384`).
- No Hold control. A lot ages simply by not being sold; the "held" badge only reflects an engine flag (`src/_astro/src/components/game/processing-desk.tsx:62-65`).
- The aging thresholds are client presentation constants (`src/_astro/src/game/processing-plan.ts:226-238`), and the inbox warning is a separate server path that no longer exists as `observe-alerts.ts`; there is no visible link between the line card clock and any letter.
- The Shop payback is gross-per-day only and says "before labour, energy and grade" (`src/_astro/src/components/game/shop-dialog.tsx:630-634`); the build confirmation does not repeat it.
- The compare strip ranks compatible lines by gross but does not show the raw-milk alternative, so the "compare cheese with selling milk raw" goal is unmet (`src/_astro/src/game/processing-plan.ts:377-400`).
- Guided hooks are generic: the desk has a "Guided batch" button (`src/_astro/src/components/game/processing-desk.tsx:752-756`) but no cheese objective, suggestion branch or Inbox-letter vocabulary.

## Proposed UX

Reuse the **Shop** Processing tab for build, the **plan queue** for the "Build cheese line"/"Run batch" chores, the **Processing desk** for state, the **action dialog** for commit/receipt, and the **AI cockpit** log stream for observability. No new desk.

- **Shop card (unchanged shell):** keep capital, capacity, yield, shelf, price and the estimate-tagged payback; add one line "11 kg cheese per 100 kg milk — processing concentrates value, it does not multiply it." Keep the cash-after and cannot-undo sentence at the button.
- **Build confirmation:** restate `$90,000 capital · 120 kg/day · ~11% yield · 60-day shelf · ~$85/kg (estimate)` in the action dialog's preview stage (`common/game-flows.tsx` `PreviewPanel`, `action-dialog.tsx:477-516`), then stamp the receipt with "Cheese line built — capital posted once".
- **Line card:** add a compact queue strip under the capacity gauge — up to three rows "batch · 132 kg · 18 d old · 42 d left" — with a chevron to the full list and the oldest lot kept highlighted. Show `kind`, `usedTodayKg/capacityKgPerDay`, `nextAction` from the existing card (`src/_astro/src/components/game/processing-desk.tsx:328-370`).
- **Batch dialog:** keep the four steps (Line → Input → Quantity → Review). Because the tool ignores quantity, replace the editable kg with a read-only line "This line processes the lot up to today's remaining capacity (120 kg); the surplus stays in the lot for tomorrow" sourced from `batchPreview.cappedByCapacity` (`src/_astro/src/game/processing-plan.ts:575-580`), and move the "Which earns more?" comparison into the Review step.
- **Preview:** add "Grade in → grade out" as `NotPublished` with the sentence from `gradeLadder` until the engine publishes both grades (`src/_astro/src/components/common/game-ui.tsx:213`).
- **Lot inspector:** add a **Sell now / Hold** pair; Hold pins the lot at the top with "held — still aging" and is explicitly a no-op on value.
- **Sale panel:** add a margin line "Cheese $X vs milk sold raw $Y — difference $Z" when both registers are known, otherwise state the raw-milk register is not published. Keep the read-only register and lien-release button.
- **Aging:** keep amber 15 / red 5 sentences with kg at risk; add "an inbox letter is sent at 7 days" only when the server actually publishes that letter, rather than implying it.
- **Receipt:** settle the batch as a `ToolReceipt` with named lines — milk kg in, cheese kg out, shelf date, lot reference as a human label — plus "Run another batch" and "Done" (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **AI cockpit:** append a processing card to the `AIScreen` timeline view showing capacity used, batches in flight, days to expiry, spoiled count, sale gate and NAV contribution (`src/_astro/src/islands/AIScreen.tsx:87`, `src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- `ValueAddedDeskView` already publishes lines, batches, finished lots and `lineCatalog` (`src/_elysia/app/src/protocol.ts:3073-3084`; normalized in `src/_elysia/app/src/sessions/observation.ts:1396-1432`). Rendering all batches needs no new field.
- A grade carry-through line needs the input lot grade alongside `outputGrade` on the same batch record (`src/_elysia/app/src/protocol.ts:3022-3040`); today only the output grade is published.
- A margin-vs-raw line needs the raw-milk register price beside `salePriceCentsPerKg`; the current profile carries only the finished-goods register (`src/_elysia/app/src/protocol.ts:3058-3070`).
- The batch receipt needs the engine's settled data (processed kg, output kg, lot id) rendered as named lines; `ToolReceipt` already renders whatever `details` the call publishes (`src/_astro/src/components/common/game-ui.tsx:364-489`).
- NAV contribution needs a single "value-added" section in the NAV breakdown so the line and its stock are visible once — never two lines for the same asset.
- Redaction/privacy: none of these are personal data; keep lot/batch ids in a Details disclosure rather than the visible card name, and do not expose any operator/account fields in the cockpit trace.

## Accessibility

- Keyboard path: Shop → Build → Review → Receipt → Processing desk → "Guided batch" → Line → Input → Quantity → Review → Sale. The wizard is a `ChoreWizard` with step tabs; Escape closes the action dialog with a discard guard and returns focus (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- The aging clock pairs a `MetricGauge` with a sentence; the accessible name must be "42 days left" and amber/red must be worded, not colour-only (`src/_astro/src/components/game/processing-desk.tsx:178-195`).
- Units are always kg, kg/day, $/kg, $ and days; tabular-nums is used on figures (`src/_astro/src/components/game/processing-desk.tsx:339-341`).
- Quantity uses a numeric `Input` with `min/max` and unit text; if the field is replaced by a read-only capacity line, keep it as text so no control is lost (`src/_astro/src/components/game/processing-batch-wizard.tsx:324-344`).
- 360 px: the line grid is `md:grid-cols-2` and collapses to one column; the receipt and sale panel are single-column. Keep step buttons at 44 px and confirm axe-clean for serious/critical violations with the dialog open.
- Names match visible content: buttons read "Start batch", "Sell", "Release the lien"; the processed lot id sits in a disclosure, not the card's accessible name.
- Reduced motion: `prefers-reduced-motion` is honoured globally (`src/_astro/src/styles/global.css:216`); no aging-bar animation is required for meaning.

## Player mental model and learnability

- **Prerequisites:** the student has milk or can buy it, knows a lot is a unit of stock, and can read a cost line.
- **Likely misconception:** processing multiplies milk into cheese. The Shop card states "11 kg cheese per 100 kg milk" before the $90,000 build (`src/_astro/src/components/game/shop-dialog.tsx:620-629`).
- **First success:** pick a raw milk lot, read the in→out preview, run the batch and see the finished lot with a shelf date.
- **Teaching order:** build cost and labelled payback → batching → yield preview → 60-day clock → read-only sale.
- **Safe practice:** a duplicate batch is refused without a double mint and a lien-blocked sale explains how to release it (`src/farmbench/tools/registry/value-added-processing.ts:139-150`, `src/_astro/src/components/game/processing-desk.tsx:253-285`).

## Usability risks

- **Building without understanding payback** — prevention: Shop payback is labelled "estimate, before labour, energy and grade" (`:630-634`); recovery: build confirmation repeats capital and throughput.
- **Letting cheese pass 60 days** — prevention: amber 15 / red 5 sentence with kg at risk (`:266-280`); recovery: the sale panel always shows salvage value for a spoiled lot (`:247-251`).
- **Typing a kg the tool ignores** — prevention: state the capacity cap on a read-only line instead of accepting a number; recovery: the receipt names the settled kg.
- **Batching more than capacity** — prevention: `cappedByCapacity` warning (`:575-580`); recovery: a second batch tomorrow is offered.
- **Expecting a typed price** — prevention: $85/kg is read-only everywhere (`:237-246`); recovery: the sale panel shows the enforced price and net quote.
- **Trust risk — estimate dressed as settled.** Prevention: gross is tagged `(estimate)` in `batchPreview` (`:597-603`) and payback is tagged on the Shop card; recovery: the receipt shows settled kg and net cash, and the line card shows actual margin after the first sale.
- **Disabled option with invisible reason.** Prevention: the build button reads "Not enough cash" with cash-after (`:636-653`) and the lien release button carries `title={reason}` (`:262-266`); recovery: both reasons link to the enabling action.
- **A batch dialog that traps after a capacity error** — prevention: errors render beside the field and Escape closes with a discard guard (`:264-275`); recovery: the draft survives and focus returns to the line card.

## Emotional experience and pacing

- **Before:** ambition — owning a real value-added business.
- **During:** operational focus — source milk, run a batch, watch the aging clock.
- **After:** pride in a scarce product and a clean margin.
- **Peak and ending:** the first sale at the read-only register is the peak; the hold-or-sell decision at the aging clock is the ending.
- **Feeling to remove:** the suspicion that the typed batch size or typed price changed anything.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant card; sound: construction thud, opt-in.
- **Batch complete** (level 2): the finished lot appears and the raw lot draws down; reduced motion: static lot card; sound: none.
- **Aging warning** (level 1): the clock sentence shifts amber then red with kg at risk; reduced motion: static sentence; sound: none.
- **Sale** (level 3): net proceeds count to the exact settled value and the ledger settles; reduced motion: final figures with a highlight; sound: register, opt-in. Never celebrate routine batching.

## Open questions

- Is $90,000 reachable in a first season, and if not, what should the Shop card say about saving?
- Do students treat the 60-day clock as a decision or as a timer to ignore once the first sale lands?
- Would a side-by-side "cheese vs milk sold raw" lesson change the perceived value of the low yield?

## Acceptance criteria

- [ ] A student can build the line, run a batch and sell cheese without reading JSON or a tool name.
- [ ] The $90,000 cost and ~11% yield are shown before commitment.
- [ ] The batch preview shows input, output, shelf life and estimated gross.
- [ ] The sale price is read-only and enforced at every outlet.
- [ ] Shelf life and spoilage are visible before loss and reported after.
- [ ] Raw-lot quality carries into the finished lot, or the UI explicitly says the before-grade is not published.
- [ ] The line and stock contribute to NAV exactly once.
- [ ] Every failure is specific, non-destructive and recoverable.
- [ ] No tool name, JSON or raw lot id appears on the Shop card, batch dialog or receipt; the id lives in Details.
- [ ] Batch kg is bounded and defaulted, and the UI never accepts a kg the engine ignores.
- [ ] Review shows in → out, shelf life and estimated gross before the batch runs; the receipt settles the actual lot with "Run another batch".
- [ ] The payback figure is labelled an estimate with its assumptions; a stale lot shows salvage value, not zero.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the dialog open; a test names the capacity cap and the receipt stage.

## Core dependencies (out of scope)

- Exact line capital, throughput, yield, shelf-life and price tables (`src/farmbench/engine/value-added-processing.ts:57-106`).
- Spoilage share past shelf life, batch-minting rules and id formats.
- Sale-gate enforcement across outlets, lien checks and NAV computation.
- Accepting a batch quantity as a tool argument, or publishing a reason it cannot be accepted — the engine currently consumes the lot up to remaining daily capacity and ignores caller grade/price keys (`src/farmbench/tools/registry/value-added-processing.ts:111-174`).
