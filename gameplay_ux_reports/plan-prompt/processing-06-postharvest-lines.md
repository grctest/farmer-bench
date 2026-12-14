# Postharvest lines - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-06-postharvest-lines.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the four postharvest lines, the 8-line cap, the 7-day clocks and the grade premium all exist in the engine (`postharvest.ts:45-193,356-745`), but the dashboard shows no packhouse card, no pipeline, no window timer, no grade ladder and no bottleneck view, so the fast, urgent "packhouse manager" loop is invisible.

## What the prompt asks for

- Make the four postharvest lines distinct and understandable: wash/pack, hydro-cooler, forced-air cooler, grader/sizer.
- Make the 7-day processing window the central urgency: a lot must move through the chain, not sit.
- Show up to 8 postharvest lines as a real capacity choice, separate from the six processing lines.
- Make grade improvement visible: what goes in, what comes out, and what it sells for.
- Explain that cooling preserves quality instead of degrading it for free.
- Keep every cost and capacity exact and every failure recoverable.
- Provide the surfaces: Holdings -> Packhouse card, Harvest -> "Send to packhouse", "Fresh lot - 7-day window" Inbox, plan-queue steps, a "A graded lot sells for more" suggestion, a sale card showing the grade premium; Manual More Tools -> Postharvest with a line list and lot picker; and an AI-cockpit readout of lots in the chain, time left, grade in/out, utilization, spoilage risk and price by grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Packhouse card with four line chips and "3 of 8 lines built" | no | no | partial | `get_postharvest_status` reports lines, profiles and today's kg (`crop-animal-expansion.ts:136-180`); the desk slice is `lineCount` + `processedKgToday` only (`observe.ts:2860-2863`; `protocol.ts:950`) and no component renders it |
| Build one of the four lines up to 8 | partial | partial | no | `build_postharvest_line` is a Processing-desk quick action via the `/line|postharvest/` regex (`processing-desk.tsx:15-16,158-167`) in the generic form (`action-dialog.tsx:133-211`); the cap is engine-side (`postharvest.ts:160,367`) |
| Pipeline view Harvest -> Wash -> Cool -> Grade -> Sell with lot chips | no | no | no | No component models the chain; the desk groups records by kind (`processing-desk.tsx:147-152,212-237`) |
| 7-day window timer per lot, labelled "processing window, not shelf life" | no | no | no | Two seven-day clocks exist - a capacity-ledger window (`postharvest.ts:163-180,294-320`) and a graded-lot shelf life (`185`); the UI shows neither label |
| Process dialog with lot picker, line picker and preview | partial | partial | no | The batch wizard picks the first matching action and never selects a line (`processing-batch-wizard.tsx:33-35,61-72`); the preview has no grade in/out, days used or price delta (`processing-plan.ts:112-154`) |
| Grade ladder cull -> premium with the lot's position | no | no | no | Grade appears as a text row (`processing-desk.tsx:97`) and a `sample grade?` badge in storage (`storage-desk.tsx:356`); no ladder |
| Cooling preserves grade | no | no | no | `valuePremiumPct`/`trimLossPct` per line (`postharvest.ts:46-105`); no copy explains preservation |
| Window warning amber at 3, red at 1 | no | no | no | Postharvest alerts fire only at/after the shelf life (`observe-alerts.ts:2226-2260`) |
| Expired window reported with salvage sale | partial | partial | no | `dispose_expired_finished_good` and `postharvestAlerts` exist (`registry/value-added-processing.ts:299`; `observe-alerts.ts:2240-2258`); UI shows Inbox prose only |
| Capacity bottleneck flagged (busiest line) | no | no | partial | Line capacity/remaining is in the status tool and view (`observe-views.ts:5043-5075`); no busiest-line flag in the UI |
| Grade-dependent read-only sale price | partial | partial | no | Sale paths and register prices exist (`registry/markets.ts:171,915`); `sale-estimate.ts:8-44` shows a net quote but no grade premium |
| Exact costs (labour, energy) before commit | no | no | no | Labour/energy are charged on commit (`postharvest.ts:193,433-520`); preview shows no cost |
| Duplicate step refused | partial | partial | no | `ALREADY_GRADED` guard (`postharvest.ts:450-470`, `:483`) surfaces as a raw code because `language.ts:3-38` has no entry |
| Tutorial wash -> cool -> grade -> sell | no | no | no | Objectives stop at plant, tend, harvest, sell, day 7 (`tutorial.ts:70-107`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The postharvest chain has no home: it lives inside the Processing desk's regex filters (`processing-desk.tsx:13-17`) and shares its hints with cheese and canning (`95-132`).
- The prompt's core teaching - the 7-day window is not shelf life - cannot be taught because neither clock is labelled. The engine even carries both seven-day concepts (`postharvest.ts:163-180` versus `185`), and the alert only fires after the shelf life has passed (`observe-alerts.ts:2226-2260`).
- There is no pipeline, so the valid next step for a lot is unknown until a tool refuses with `ALREADY_GRADED` (`postharvest.ts:450-470`) or `NON_ORNAMENTAL_LOT` (`:483`).
- Grade improvement is invisible: the output grade is the line grade capped by storage loss, bruising and chilling (`postharvest.ts:106-130`), but no card shows `Grade B -> Grade A` or the price difference.
- Capacity is only visible to the agent through `get_postharvest_status` (`crop-animal-expansion.ts:136-180`), and the player never sees which line is the bottleneck.
- The 8-line cap and the 6-processing-line cap are never shown together, so the "separate capacity choice" is not legible.
- Cooling's value is not explained; a player cannot tell preservation from a free upgrade.
- Costs (labour at 30 cents per minute plus energy) are hidden until the batch posts (`postharvest.ts:193,433-520`).
- The packhouse is not on the farm map: the board draws fields, herds and buildings only (`farm-board.tsx:119-148,317`).

## Proposed UX

- **Holdings -> Packhouse card**: four line chips (`Wash/pack 0/4,000 kg`, `Hydro-cooler 0/6,000 kg`, `Forced-air 0/5,000 kg`, `Grader/sizer 0/8,000 kg`), a `3 of 8 postharvest lines` header, and `Processing lines are separate - 2 of 6 used`.
- **Pipeline strip**: `Harvest -> Wash/Pack -> Cool -> Grade -> Sell` with lot chips on each stage, each chip carrying `4 of 7 days left` and a grade letter; a selected chip names its valid next step.
- **Window timer**: per lot, a text-first countdown labelled `processing window, not shelf life`, amber at 3 days and red at 1, with the sentence `This lot expires from the fresh chain tomorrow.`
- **Grade ladder**: a vertical `cull - C - B - A - premium` with the lot's current rung marked and `was B -> now A` after processing.
- **Process dialog**: line picker with label, capacity and cost band; lot picker filtered to fresh lots; preview `Grade B -> Grade A · 2 days used · cost $X · est. sale +$Y` with `estimate` on the sale delta.
- **Cooling card**: `Cooling preserved grade - no quality lost this step.` and the decay rate before/after.
- **Expired-window card**: `The 7-day postharvest window closed - the lot can no longer be cooled or graded.` with `Sell for salvage` and the kg/value reported.
- **Bottleneck flag**: the busiest line is marked `Bottleneck today: grader/sizer at 100%`, with `queue, build another, or retire a line` beside it.
- **Primary flow:** harvest -> send to packhouse -> see the window start -> wash/pack -> cool -> grade -> sell at the graded price -> read whether the extra step paid.
- **Empty state:** `No fresh lots - harvest something first.`

## Data and server needs

- `DeskViews.postharvest` is `unknown` (`protocol.ts:950`) and carries only a count (`observe.ts:2860-2863`); project lines with kind, capacity, remaining kg, condition, and graded lots with grade, age, shelf left and source lot - the engine view already builds most of this (`observe-views.ts:5043-5075`).
- Publish the line profiles and per-line premium/trim data to the client (`postharvest.ts:45-105`).
- Expose the two seven-day clocks as distinct structured fields with their own labels (`postharvest.ts:163-180,185`).
- Return `sourceLotId`, `gradedAtDay`, `gradedShelfLifeDays` and grade on every graded lot (`observe-alerts.ts:2226-2260` reads them).
- Include the grade premium and the exact labour/energy cost in the preview response (`postharvest.ts:433-520`).
- Add postharvest tools to `decision-trace.ts:20-94`; `process_harvest_lot` currently resolves to `other`.
- Surface window and capacity alerts in the Inbox feed (`observe-views.ts:4423-4424`).

## Accessibility

- Keyboard path from harvest record to packhouse card to each step; every lot chip is a button with an accessible name (`LOT-x, Grade B, 4 of 7 days left`).
- The grade ladder uses letters plus shapes, never colour alone; the window timer has a text value and is announced at 3, 1 and 0 days.
- Units: days, kg, `$`, grade letters; costs read as `labour $12.30, energy $4.80`.
- Reduced motion on lot chips: the chip jumps with a text update instead of sliding (`juice.ts:7-23`).
- The pipeline has a list alternative for screen readers (stage, lot, grade, days left) rather than relying on horizontal position.

## Player mental model and learnability

- **Prerequisites:** the student can read a harvested lot's grade and value, and knows a grade letter can go up.
- **Likely misconception:** the 7-day timer is shelf life. Every timer must be labelled `processing window, not shelf life`, and the graded lot's own shelf life must be shown as a separate clock.
- **First success:** wash and pack one fresh lot, watch its grade improve, and sell it for more than the unprocessed price.
- **Teaching order:** wash/pack, cool, grade, then routing a lot through the chain - one line does one step.
- **Safe practice:** the first harvest lot is small, each process dialog previews the grade change and cost before commit, and a duplicate step is refused without consuming the lot (`postharvest.ts:450-470`).

## Usability risks

- **Letting a lot sit past day 7** - prevention: a window chip on every lot with amber at 3 and red at 1; recovery: a salvage sale plus a journal line that explains the closed window.
- **Doing the steps out of order** - prevention: the pipeline shows the valid next step per lot; recovery: the dialog names the step to do first and keeps the lot in place.
- **Building another cooling line when the grader is the bottleneck** - prevention: line chips show utilization and flag the busiest line; recovery: retire or repurpose a line.
- **Trusting the estimated sale price as the real one** - prevention: `estimate` on the preview; recovery: the final ticket and the journal pair estimate with actual.

## Emotional experience and pacing

- **Before:** urgency - harvest just dumped a mountain of produce in the yard.
- **During:** fast, tactile sorting; each line is a small satisfying decision.
- **After:** relief when a lot clears the whole chain inside the window; honest loss when it expires.
- **Peak and ending:** a graded lot hitting a premium buyer is the peak; the window closing on the last lot is the ending. Remove panic by making the remaining days always visible.

## Juice and feedback moments

- **Lot enters the chain** (level 2): the lot chip slides along the pipeline and the 7-day timer starts; reduced motion: the chip jumps with a text update; sound: conveyor clunk, opt-in.
- **Grade stamp** (level 2): the grade ladder animates one rung up with the new letter and the reason; reduced motion: instant letter change; sound: stamp thud, opt-in.
- **Window warning** (level 1): the timer shifts amber then red with a plain sentence and the days left; reduced motion: static colour plus text; sound: none.
- **Premium sale** (level 3): the ticket shows the grade premium against the base price; reduced motion: final numbers with a highlight; sound: cash, opt-in.

## Open questions

- How many chain steps can a student hold in mind before the pipeline view needs a numbered guide?
- Does cooling before grading actually pay under the current grade rules, or does it only slow decay?
- What is the right default route for a first harvest - fully manual, or auto-routed with a stop before sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take a fresh lot through the whole chain and sell it without JSON.
- [ ] The four lines are distinct and capped at 8 total.
- [ ] The 7-day window is visible at every step and is not confused with shelf life.
- [ ] The preview shows grade change, cost and sale-price delta.
- [ ] Cooling preserves grade rather than silently degrading it.
- [ ] An expired window is reported and recoverable.
- [ ] The sale price is grade-dependent and read-only.
- [ ] The AI cockpit can trace each lot's steps and the premium earned.

## Core dependencies (out of scope)

- Per-line capital and throughput values for the four postharvest lines.
- Grade derivation from lot/crop state and the processing-window mechanics.
- The shared graded sale gate across spot, elevator, logistics and Night outlets; NAV.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - batch wizard
- **Still open** (this report's own Gaps):
  - The postharvest chain has no home: it lives inside the Processing desk's regex filters (`processing-desk.tsx:13-17`) and shares its hints with cheese and canning (`95-132`). - still open
  - The prompt's core teaching - the 7-day window is not shelf life - cannot be taught because neither clock is labelled. The engine even carries both seven-day concepts (`postharvest.ts:163-180` versus `185`), and the alert only fires after the shelf life has passed (`observe-alerts.ts:2226-2260`). - still open
  - There is no pipeline, so the valid next step for a lot is unknown until a tool refuses with `ALREADY_GRADED` (`postharvest.ts:450-470`) or `NON_ORNAMENTAL_LOT` (`:483`). - still open
  - Grade improvement is invisible: the output grade is the line grade capped by storage loss, bruising and chilling (`postharvest.ts:106-130`), but no card shows `Grade B -> Grade A` or the price difference. - still open
  - Capacity is only visible to the agent through `get_postharvest_status` (`crop-animal-expansion.ts:136-180`), and the player never sees which line is the bottleneck. - still open
  - The 8-line cap and the 6-processing-line cap are never shown together, so the "separate capacity choice" is not legible. - still open
  - Cooling's value is not explained; a player cannot tell preservation from a free upgrade. - still open
  - Costs (labour at 30 cents per minute plus energy) are hidden until the batch posts (`postharvest.ts:193,433-520`). - still open
  - The packhouse is not on the farm map: the board draws fields, herds and buildings only (`farm-board.tsx:119-148,317`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
