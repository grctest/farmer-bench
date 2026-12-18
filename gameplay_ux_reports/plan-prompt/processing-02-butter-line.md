# Butter processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-02-butter-line.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Butter is a first-class profile in the shared value-added system: the Shop Processing tab renders its capital, 180 kg/day capacity, ~4.5% yield, 45-day shelf and read-only price with a labelled payback (`src/_astro/src/components/game/shop-dialog.tsx:598-654`), and the Processing desk renders every built line through one `LineCard` with a capacity gauge, shelf clock, lot inspector and read-only sale panel (`src/_astro/src/components/game/processing-desk.tsx:297-397`). The batch wizard previews the dramatic input→output ratio and a same-lot comparison across lines (`src/_astro/src/components/game/processing-batch-wizard.tsx:240-285`). Missing pieces are the same across the family: the typed kg is not transmitted to `process_value_added_batch` (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`), no Hold control, no multi-batch queue, no published before/after grade (`src/_astro/src/game/processing-plan.ts:325-354`), and no butter-specific settled receipt. A stale-reference note: the earlier report cited `observe-alerts.ts` for the aging inbox alert; that file no longer exists in `src/_elysia/app/src`, so the alert path cannot be verified as present.

## What the prompt asks for

- Make the low yield understandable up front: lots of raw input, little output, high per-kg value.
- Make the $45,000 build and 45-day shelf honest parts of the decision.
- Let the player run, inspect and sell real batches.
- Show raw quality carrying into the finished butter.
- Enforce the market price at every outlet; no player-typed price.
- Make spoilage and sale blocks visible and recoverable.
- Loop: build → choose cream lot → preview ratio → run → inspect → watch clock → sell → reconcile.
- Raw-lot picker with kg, grade and age; id never typed.
- Shop card with a "best for small, high-value batches" note; build confirm with a big-commitment warning.
- Line card with capacity, batches, oldest age and days to spoilage.
- Batch dialog with a capped kg control and live in→out/shelf/value preview.
- Lot inspector and sale panel with read-only price and net proceeds.
- Empty state, NAV counted once, in-dialog receipt with "Churn another"/"Done".
- Accessibility: keyboard path, text+bar clock, units, numeric field plus slider, 360 px stacking, 44 px steps, axe-clean.
- AI cockpit view of batch trace, kg in/out, aging, spoilage risk, sale gate and NAV.

## Current UX support

Legend: **yes** = carried end to end; **partial** = related surface exists but a named piece is missing/generic; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build line with cost, throughput, yield, shelf, price | yes | yes | partial | Shop Processing tab renders each `lineCatalog` profile with capital, capacity, yield, shelf and price (`src/_astro/src/components/game/shop-dialog.tsx:598-654`); profile fields at `src/_elysia/app/src/protocol.ts:3058-3070` |
| Payback shown as a labelled estimate | yes | yes | no | `Payback at full capacity: ~N days (estimate, before labour, energy and grade)` (`src/_astro/src/components/game/shop-dialog.tsx:630-634`) |
| Build confirm with big-commitment note | yes | yes | no | Cash-after + "cannot be undone quickly" (`:637-640`); generic receipt stage (`src/_astro/src/components/game/action-dialog.tsx:492-506`) |
| Inspect line (capacity, batches, age, next action) | partial | partial | no | `LineCard` shows used/today, batch count, oldest age, days to expiry and `nextAction` (`src/_astro/src/components/game/processing-desk.tsx:328-370`); yield/price live on the Shop card, not here |
| Raw cream-lot picker with kg / grade / age | yes | partial | no | Wizard lot rows show product, grade, quantity, held days and value (`src/_astro/src/components/game/processing-batch-wizard.tsx:191-238`) |
| Dramatic input→output ratio preview | yes | yes | no | `Batch` line "`{plannedKg} kg {product} -> {outputKg} kg {kind}`" from `batchPreview` (`src/_astro/src/game/processing-plan.ts:589-603`) |
| Quality carry-through preview | no | no | no | `gradeLadder` says the before-grade is not published (`src/_astro/src/game/processing-plan.ts:325-354`) |
| Quantity bounded, defaulted, actually consumed | partial | partial | no | Wizard caps at `min(lot kg, remainingKg)` (`:41-46`, `:75-88`) but confirm omits quantity for `process_value_added_batch` (`:148-153`) |
| Run batch and inspect finished lot | partial | partial | partial | Lot inspector for oldest batch: source day/year, age, shelf, kg, grade, booked value (`src/_astro/src/components/game/processing-desk.tsx:372-386`); `ProcessingBatchView` fields at `src/_elysia/app/src/protocol.ts:3022-3040` |
| 45-day clock with amber 10 / red 3 | yes | partial | partial | `PROCESSING_AGING_THRESHOLDS.butter = {amber:10, red:3}` (`src/_astro/src/game/processing-plan.ts:226-238`); `AgingClock` (`src/_astro/src/components/game/processing-desk.tsx:159-196`) |
| Hold a lot | no | no | no | No Hold verb; `isHeld` only reads an engine flag (`src/_astro/src/components/game/processing-desk.tsx:62-65`) |
| Spoilage warned and reported | partial | partial | partial | Salvage sentence in `SalePanel` (`:247-251`); spoiled batch count (`:359-365`) |
| Read-only $95/kg enforced | yes | yes | partial | "Sale (read-only)" with register quote (`:237-246`, `:287-292`); engine ignores caller price keys (`src/farmbench/tools/registry/value-added-processing.ts:159-164`) |
| Lien-blocked sale with release path | yes | yes | no | Gate detection + "Release the lien" button with reason (`:218-285`) |
| Receipt with settled batch/sale lines | partial | partial | no | Generic `ToolReceipt`/`ReceiptStage` (`:492-506`, `:984-1012`); no "Churn another" stage |
| NAV counted once | partial | partial | no | Lines/finished goods are NAV-bearing projections (`src/_elysia/app/src/protocol.ts:3006-3020`, `:3043-3055`); no per-line NAV card in desk/cockpit |

## Gaps

- The 4.5% ratio is visible in the batch `Batch` line and Shop card, but the **Shop card does not state "best for small, high-value batches"** — it only renders the generic profile sentence "Turns {input} into {kind}" (`src/_astro/src/components/game/shop-dialog.tsx:626-629`).
- The typed kg is not the consumed kg: the confirm block deliberately skips quantity for `process_value_added_batch` (`src/_astro/src/components/game/processing-batch-wizard.tsx:148-153`; engine `src/farmbench/tools/registry/value-added-processing.ts:111-138`).
- No quality carry-through: the output grade is published on the batch (`outputGrade`, `src/_elysia/app/src/protocol.ts:3039`) but the input grade is not, and `gradeLadder` refuses to invent a was/now pair (`src/_astro/src/game/processing-plan.ts:325-354`).
- Only the oldest non-spoiled batch is inspected (`src/_astro/src/components/game/processing-desk.tsx:310-317`); `batchesInFlight` is projected but not shown as a queue (`src/_elysia/app/src/protocol.ts:3077-3079`).
- No Hold control; a near-expiry lot cannot be pinned with "held — still aging".
- The lot inspector shows value (`booked`) but no explicit "value at risk / sell soon" line for a lot inside the 10-day amber band beyond the aging sentence (`src/_astro/src/components/game/processing-desk.tsx:372-386`).
- The inbox aging alert cannot be verified: `observe-alerts.ts` is absent from the current server tree; no desk link states "letter sent at 7 days".
- No butter objective or suggestion; the desk's only guided entry is a generic "Guided batch" button (`src/_astro/src/components/game/processing-desk.tsx:752-756`).

## Proposed UX

Reuse **Shop → Processing**, the **Processing desk**, the **batch wizard** (`ChoreWizard`), the shared **action dialog** for confirm/receipt, the **plan queue** for duties and the **AI cockpit** timeline. No new desk.

- **Shop card:** add the boutique sentence "About 4.5 kg of butter per 100 kg of milk — a small output at a high price; best for small, high-value batches." Keep capital, throughput, shelf, price, cash-after and cannot-undo note (`src/_astro/src/components/game/shop-dialog.tsx:620-640`).
- **Build confirmation:** preview stage repeats `$45,000 · 180 kg/day · ~4.5% yield · 45-day shelf · ~$95/kg (estimate)`, then a receipt "Butter line built — capital posted once".
- **Line card:** keep the capacity gauge and `nextAction`; add a three-row batch queue with kg, age and days-left, and a "value at risk" chip when `agingLadder` returns amber/red.
- **Batch dialog:** because the tool ignores quantity, replace the numeric kg with a read-only "This line processes the lot up to today's remaining capacity (180 kg)" line and keep the `Batch`/`Shelf life`/`Est. gross (estimate)` preview lines. Add "Grade in → grade out" as `NotPublished` with the `gradeLadder` sentence (`src/_astro/src/components/common/game-ui.tsx:213`).
- **Lot inspector:** add "Sell now / Hold"; Hold pins the lot with "held — still aging" and no value change. Add "est. value at risk" beside the estimate for amber/red lots.
- **Sale panel:** keep the read-only register and lien release; add a margin line "Butter $X vs cream/milk raw $Y" when the raw register is published, otherwise `NotPublished`.
- **Receipt:** settle in-dialog with "1,000 kg cream → 45 kg butter", shelf date, `$95/kg × kg`, net proceeds and "Churn another" / "Done" (`src/_astro/src/components/game/action-dialog.tsx:984-1012`).
- **AI cockpit:** add a processing card with kg in/out, aging, spoilage risk, sale gate and NAV contribution to the `AIScreen` timeline (`src/_astro/src/islands/AIScreen.tsx:87`; `src/_astro/src/game/decision-trace.ts:175-248`).

## Data and server needs

- `ValueAddedDeskView` already publishes lines, batches, finished lots and the line catalog (`src/_elysia/app/src/protocol.ts:3073-3084`; normalized at `src/_elysia/app/src/sessions/observation.ts:1396-1432`). No new field is needed to render all batches.
- A quality carry-through line needs the raw lot grade on the batch record beside `outputGrade` (`src/_elysia/app/src/protocol.ts:3022-3040`).
- A "value at risk" chip needs an estimated value on the batch or finished lot; `FinishedGoodView` publishes `estimatedRevenueCents` (`src/_elysia/app/src/protocol.ts:3043-3055`), which the desk can reuse.
- A margin-vs-raw line needs a published raw-milk/cream register price; today the profile publishes only the finished-goods register (`src/_elysia/app/src/protocol.ts:3058-3070`).
- A "letter sent at N days" note needs the server to publish the alert; do not infer it client-side.
- Redaction/privacy: use human lot labels in visible text; keep ids in a Details disclosure. No operator-identifying fields belong in the cockpit trace.

## Accessibility

- Keyboard path: Shop → Build → Review → Receipt → desk → "Guided batch" → Line → Input → Quantity → Review → Sale; Escape closes the action dialog with a discard guard and returns focus (`src/_astro/src/components/game/action-dialog.tsx:264-275`).
- The shelf clock is text plus `MetricGauge`: "3 days left — sell this butter now" must be the bar's accessible name, with colour redundant (`src/_astro/src/components/game/processing-desk.tsx:178-195`).
- Units: kg, kg/day, $/kg, $, days; tabular figures on all numeric cells (`:339-341`).
- Numeric field plus slider where a real control exists; if replaced by a read-only capacity line, keep the value as text so no information is lost (`src/_astro/src/components/game/processing-batch-wizard.tsx:324-344`).
- 360 px: line grid collapses to one column (`md:grid-cols-2` at `:773`), queue rows and receipt wrap; step buttons are 44 px; axe-clean for serious/critical with the dialog open.
- Names match visible content: "Start batch", "Sell", "Release the lien"; lot id in a disclosure, not the card's accessible name.
- Reduced motion honoured globally (`src/_astro/src/styles/global.css:216`); aging sentence carries meaning without motion.

## Player mental model and learnability

- **Prerequisites:** the student has milk, can read a cost line and has seen a processed lot or two.
- **Likely misconception:** a smaller output means a worse business. The preview puts "1,000 kg milk → 45 kg butter" beside `$95/kg` so ratio and value are read together (`src/_astro/src/game/processing-plan.ts:589-603`).
- **First success:** run one butter batch and sell it before day 45.
- **Teaching order:** build cost and yield → batching → 45-day clock → selling → compare with cheese via `compareStrip` (`src/_astro/src/game/processing-plan.ts:377-400`).
- **Safe practice:** duplicate batch refused without double mint; lien-blocked sale explained with a release path (`src/farmbench/tools/registry/value-added-processing.ts:139-150`, `src/_astro/src/components/game/processing-desk.tsx:253-285`).

## Usability risks

- **Underestimating input for a small output** — prevention: the `Batch` line states the ratio before confirm; recovery: the lot picker shows each lot's product and quantity (`src/_astro/src/components/game/processing-batch-wizard.tsx:206-232`).
- **Missing the short 45-day shelf** — prevention: amber 10 / red 3 sentence with kg at risk (`:266-280`); recovery: salvage value on the spoiled lot (`:247-251`).
- **Over-capacity batches** — prevention: cap at 180 kg/day with a `cappedByCapacity` warning (`src/_astro/src/game/processing-plan.ts:566-580`); recovery: split into days.
- **Expecting a negotiable price** — prevention: `$95/kg` read-only; recovery: net quote shown before sale (`:287-292`).
- **Trust risk — a near-expiry lot shown at full value.** Prevention: show value-at-risk beside the estimate inside the amber band; recovery: the sale panel shows salvage rather than the full register.
- **Disabled option with invisible reason.** Prevention: build button "Not enough cash" with cash-after (`:636-653`) and lien button `title={reason}` (`:262-266`); recovery: enabling action one click away.
- **A dialog that traps after a capacity error** — prevention: inline error and Escape/discard guard (`:264-275`); recovery: draft kept, focus returned.

## Emotional experience and pacing

- **Before:** charm — a boutique product from a big input.
- **During:** tight-timing focus — churn, inspect, move it.
- **After:** satisfaction at a small, valuable lot sold in time.
- **Peak and ending:** the first butter sale is the peak; the hold-or-sell aging decision is the ending.
- **Feeling to remove:** the sense that the low yield is a mistake rather than a deliberate trade-off.

## Juice and feedback moments

- **Build line** (level 2): line card appears, capital posts once; reduced motion: instant card; sound: construction thud, opt-in.
- **Batch complete** (level 2): butter lot mints and raw lot draws down; reduced motion: static; sound: none.
- **Aging warning** (level 1): sentence shifts amber then red with kg at risk; reduced motion: static text; sound: none.
- **Sale** (level 3): proceeds count to the exact settled value and margin line settles; reduced motion: final figures with highlight; sound: register, opt-in.

## Open questions

- Is the dramatic yield ratio motivating or discouraging at the Shop card?
- Should butter unlock before or after cheese for a first dairy lesson?
- Does the 45-day clock need a calendar view, or is the line card's sentence enough?

## Acceptance criteria

- [ ] A student can build, batch and sell butter without JSON or a tool name.
- [ ] The ~4.5% yield and 45-day shelf are shown before commitment.
- [ ] The preview shows input, output, shelf life and estimated gross.
- [ ] The sale price is read-only and consistent at all outlets.
- [ ] Spoilage is warned before and reported after with kg and value.
- [ ] Quality carries from raw lot to finished lot, or the UI says it is not published.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] No lot id, tool name or JSON appears on the Shop card, batch dialog or sale receipt; the id sits in Details.
- [ ] Batch kg is bounded and defaulted, and the UI never accepts a kg the engine ignores.
- [ ] Review shows the input-to-output ratio, shelf life and estimated gross before the batch runs; the receipt settles the sale with "Churn another".
- [ ] A near-stale lot shows value at risk, not full value; a lien-blocked sale explains itself in text.
- [ ] At 360 px there is no overflow and axe is clean with the dialog open; a test names the amber 10 / red 3 thresholds.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables (`src/farmbench/engine/value-added-processing.ts:57-106`).
- Spoilage behavior, lot minting and id format.
- Sale gates, lien checks and NAV.
- Accepting a batch quantity as a tool argument, or publishing why it cannot be accepted — the engine consumes the lot up to remaining capacity and ignores caller grade/price (`src/farmbench/tools/registry/value-added-processing.ts:111-174`).
