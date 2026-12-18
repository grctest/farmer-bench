# Postharvest lines - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/processing-06-postharvest-lines.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the postharvest lines exist with an 8-line cap (`postharvest.ts:46-102`, `177`), the Processing desk shows a Packhouse card with per-line capacity, a text pipeline, a bottleneck warning, a current-grade ladder and an expired-lot salvage path (`processing-desk.tsx:470-692`), and the card is now explicit that the 7-day figure is graded shelf life, not a processing window (`processing-desk.tsx:585-587`). Since the previous report the player copy for the refusals landed (`ALREADY_GRADED`, `NON_ORNAMENTAL_LOT`, `INVALID_UNIT`, `EXPIRED_PRODUCT`: `language.ts:402`, `761-762`, `694`, `580-581`) and the engine now raises capacity and shelf-life alerts (`observe-alerts.ts:2458-2503`). Still missing: a true processing window, a per-lot pipeline beyond graded lots (`observe-views.ts:5869-5897`), a grade-in/out preview, a grouped line picker, a Shop build surface (`shop-dialog.tsx:579-661`), a grade-dependent price board, Guided hooks, an auto-route and an AI trace.

## What the prompt asks for

- Make wash/pack, hydro-cooler, forced-air cooler and grader/sizer distinct and understandable; up to 8 lines separate from the 6 processing lines.
- Make the 7-day processing window the central urgency, with a per-lot countdown clearly labelled "processing window, not shelf life".
- Show grade improvement: what goes in versus what comes out and what it sells for.
- Explain that cooling preserves quality instead of degrading it for free.
- Pipeline view Harvest -> Wash/Pack -> Cool -> Grade -> Sell with lot chips and days left.
- Process dialog: lot picker (crop, grade, kg, days left - never a lot id) and line picker grouped Available/Busy/Not built with reasons; next valid step defaulted; units on every number.
- Preview grade in -> out, capacity used, days consumed, cost and the estimated sale-price delta, labelled "estimate".
- In-dialog receipt with the new grade, days left, cost and the lot's new position, "Next step" and "Done".
- Grade ladder from cull to premium with the lot's position; window warning amber at 3 days, red at 1; expired window explained with a salvage sale.
- Guided hooks: "Send to packhouse" after harvest, Inbox "Fresh lot - 7-day window", plan-queue chores, suggestion "A graded lot sells for more".
- Packhouse crew duties and an optional auto-route with a preview of each step and a stop before sale.
- Specific recoverable failures: wrong lot, expired window, capacity full, line cap, no cash, duplicate step, no price field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four distinct lines (plus florist bench) | yes | yes | no | `postharvest.ts:46-102` |
| 8-line cap, separate from 6 processing lines | yes | yes | no | `processing-desk.tsx:500-510`; `postharvest.ts:177`; `value-added-processing.ts:288` |
| Packhouse card with per-line capacity/status | partial | partial | no | `processing-desk.tsx:520-536`; raw line id `523`, `x / y kg today` `526-528`, `full today` `529-533`; no build/retire verb on the card |
| Pipeline view with lot chips and days left | partial | partial | no | text sentence `processing-desk.tsx:512-515`; only graded lots projected `516-519`; `observe-views.ts:5869-5897` |
| 7-day window labelled "processing window, not shelf life" | no | no | no | the 7 days is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` `postharvest.ts:199`; the card says it is not a processing window `processing-desk.tsx:585-587` |
| Window timer per lot, amber 3 / red 1, announced | partial | partial | no | days-left text `processing-desk.tsx:574-577`; band `processing-plan.ts:237`; sentence `processing-desk.tsx:629-640` |
| Process dialog: lot picker + line picker grouped with reasons | partial | partial | no | generic quick-action form `processing-desk.tsx:918-940`; tool inputs only `crop-animal-expansion.ts:103-132`; no grouping or defaulting |
| Preview grade in -> out, capacity, days, cost, sale delta | no | no | no | no grade delta anywhere; the tool returns figures only after the run `crop-animal-expansion.ts:124-129` |
| In-dialog receipt with new grade/position | partial | partial | no | action-dialog receipt `action-dialog.tsx:1043-1132`; result carries `costCents`, `premiumCents`, `lotId` `crop-animal-expansion.ts:124-129`, no grade/days/position |
| Grade ladder | yes | yes | no | `processing-desk.tsx:588-620`; current grade only `processing-plan.ts:331-354` |
| Cooling preserves grade explained | yes | yes | no | `processing-desk.tsx:543-546` |
| Empty states name next step | yes | yes | n/a | `processing-desk.tsx:486-491`, `547-551` |
| Expired window reported, salvage offered | yes | yes | no | `processing-desk.tsx:641-678`; enabling tool from `observe-views.ts:5892-5895` |
| Capacity-full failure explained | partial | partial | no | bottleneck text `processing-desk.tsx:537-542`; engine alert `observe-alerts.ts:2463-2474`; `CAPACITY_EXCEEDED` still owner-hours `language.ts:167-168` |
| Sale price by grade, read-only at every outlet | no | no | no | booked value shown `processing-desk.tsx:574-581`, no $/kg board; engine register `value-added-processing.ts:462-468`; no graded price in `market-desk.tsx` |
| NAV counts postharvest line once | partial | partial | partial | generic NAV buckets `finance-plan.ts:399-431`; no postharvest row in any desk |
| Guided hooks: send to packhouse, Inbox, chores, suggestion | no | n/a | n/a | `suggestions.ts:103-461` and `tutorial.ts:104-174` have no postharvest branch |
| Auto-route duty with stop before sale | no | no | no | `automation-plan.ts` (733 lines) has no postharvest duty |
| AI cockpit traces a lot's steps and premium | no | no | no | `decision-trace.ts:94-101`, `175-246` groups by domain only |

Legend: **yes** = the surface exposes the requirement with real state end to end; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The central urgency is mislabelled rather than mistimed: the 7-day figure is the graded lot's shelf life (`postharvest.ts:199`) and the card is honest that it is not a processing window (`processing-desk.tsx:585-587`), so the prompt's "7-day processing window" cannot be shown truthfully until the window is a separate engine concept. (new detail) The expired copy then says "The 7-day postharvest window closed" (`644`), reintroducing the window word the card just disclaimed.
- Only the graded stage is projected per lot; harvest, cooling and sale lots are absent from this slice (`observe-views.ts:5869-5897`; `protocol.ts:3095-3105`), so the pipeline is a sentence, not a traceable chain.
- Grade improvement has no numbers: the ladder deliberately refuses a was/now pair (`processing-plan.ts:331-354`) and no surface shows the premium the line earned, although the tool returns `premiumCents` (`crop-animal-expansion.ts:124-129`).
- There is no build or retire surface for postharvest lines in the Shop: `build_postharvest_line` exists as a tool (`crop-animal-expansion.ts:73-101`) but only reaches the Processing quick-action slice (`processing-desk.tsx:918-940`), while the Shop processing tab lists value-added profiles only (`shop-dialog.tsx:579-661`).
- The batch wizard's line step enumerates `valueAdded.lines` only (`processing-batch-wizard.tsx:32-33`, `158-189`), so a postharvest line is never a first-class choice there.
- The process dialog shows no grade in/out, capacity used, days consumed, cost or sale delta; the player commits and reads the receipt.
- There is no grade-dependent sale price board. Graded lots show a booked total value (`processing-desk.tsx:574-581`), the engine register price exists but is unconsumed by the desk (`value-added-processing.ts:462-468`), and the market desk has no graded row.
- Guided Farm never mentions the packhouse: no harvest follow-up, no Inbox "Fresh lot" card, no plan-queue chore, no suggestion, no tutorial objective (`suggestions.ts:103-461`; `tutorial.ts:104-174`).
- (fixed) `ALREADY_GRADED`, `NON_ORNAMENTAL_LOT` and `INVALID_UNIT` now have player text (`language.ts:402`, `761-762`, `694`), and `EXPIRED_PRODUCT` too (`580-581`).
- `CAPACITY_EXCEEDED` is still the shared owner-hours sentence (`language.ts:167-168`), so a full postharvest line reads as a labour-hour problem.
- The AI cockpit cannot trace a lot through the chain or attribute the premium earned (`decision-trace.ts:94-101`, `175-246`).
- (new) A "window unknown" state does not exist: graded lots without a dated stamp are filtered out of the projection entirely (`observe-views.ts:5869-5871`) and age/shelf default to numbers when stamps are partial (`5885-5887`), so a missing date can never read as "unknown".
- (new) Raw ids are on the player surface: the packhouse line row prints `line.id` in mono (`processing-desk.tsx:523`) and each graded lot prints `lot.lotId` (`573`), against the prompt's no-id rule.
- (new) `process_harvest_lot` has no quantity control; the engine consumes `min(lot, remaining capacity)` (`postharvest.ts:570-593`; `crop-animal-expansion.ts:112-119`), so the player cannot choose a partial pass.
- (new) The Packhouse card can only list installed lines; the four line profiles with capital, capacity and stamped grade are not in the desk view (`protocol.ts:3086-3114`) even though the status tool publishes them (`crop-animal-expansion.ts:150-156`).

## Proposed UX

- **Packhouse card as a pipeline board**: a top line `3 of 8 packhouse lines built · 1,200 kg processed today`, then four line chips (wash/pack, hydro-cooler, forced-air cooler, grader/sizer) each with a used/total bar and a status word (`Free`, `Busy until 400 kg`, `Not built`), and a `Build a line` verb that opens the profile sheet with capital, kg/day and what it grades.
- **Lot chips along the pipeline**: group lots by stage with a chip per lot showing human label, grade letter, kg and `2 of 7 days left`. Chips are the keyboard path in pipeline order.
- **Honest window chip**: until a true processing window exists, label it `Graded shelf life - 7 days from grading`, amber at 3 and red at 1, and never borrow the word "processing window". When the engine adds one, the chip switches to `Processing window (not shelf life)`.
- **Process dialog**: step 1 lot picker filtered to fresh lots (`potatoes · B · 2,400 kg · graded 2 days ago`), step 2 line picker grouped Available/Busy/Not built with the reason on each disabled row (`Hydro-cooler busy until day 41`), step 3 review `Grade B -> expected A`, `2,400 kg uses 2,400 of 6,000 kg today`, `Cost est. $X`, `Expected sale delta +$Y (estimate)`, then confirm.
- **Receipt**: `Graded lot <label> · grade A · 2,400 kg · cost $X · premium $Y`, shelf date, `Next step: cool it` and `Done`; the journal keeps the same line.
- **Grade ladder with a context note**: keep the current marker, add the lot's stamped inputs (`bruise 4%, holding loss 1%`) so the position has a reason.
- **Guided hooks**: a `Send to packhouse` button on a harvest result, an Inbox card `Fresh lot - grade it within 7 days`, a suggestion `A graded lot sells for more - wash and grade the potato lot`, and a tutorial beat wash -> cool -> grade -> sell.
- **Empty state**: `No fresh lots - harvest something first.` plus the line chips so the next step is visible.
- **AI cockpit** gets a packhouse trace per lot: stage, line, grade before/after (or `not published`), cost and premium.

## Data and server needs

- A real processing-window field (harvest day plus window length) or an explicit rename everywhere to graded shelf life; `GradedLotView` has no harvest day (`protocol.ts:3095-3105`) and the projection drops undated lots (`observe-views.ts:5869-5897`).
- Project each lot's pipeline stage, not only graded lots (`observe-views.ts:5869-5897`).
- Publish the grade before processing, or state "not published" as a first-class value (`processing-plan.ts:331-354`).
- Add `costCents` and `premiumCents` to the action preview response, not only the result (`crop-animal-expansion.ts:124-129`).
- Project `POSTHARVEST_LINES` profiles (capital, capacity, grade) into the desk view so the Shop and build sheet can show them; today only installed lines are projected (`protocol.ts:3086-3114`).
- Add a postharvest NAV contribution and a grade-dependent sale price to the graded sale gate (`value-added-processing.ts:462-512`).
- Give `process_harvest_lot` an optional quantity if a partial pass is wanted (`crop-animal-expansion.ts:103-132`).
- Keep the new language entries and add a postharvest-specific `CAPACITY_EXCEEDED` sentence (`language.ts:167-168`).

## Accessibility

- At 360 px the pipeline is a text sentence, not a list of chips; no layout test exists, so no horizontal-overflow claim can be verified.
- Lot chips are not controls: each graded lot is a plain list item (`processing-desk.tsx:566-680`) with only the salvage button (`664-675`) and the desk quick actions focusable, so the prompt's "lot chips keyboard-reachable in pipeline order" is unmet.
- The process dialog is the shared action dialog: it has a focus trap (`action-dialog.tsx:166`) and Escape opens a discard prompt when dirty (`262-271`); the receipt stage is `1043-1132`.
- The grade ladder uses letters plus a bracket marker, never colour alone (`processing-desk.tsx:596-618`); units are written on every number (kg, days, $).
- 44 px targets are not met: buttons are `size="sm"` (h-7 = 28 px; `button.tsx:25`) and lot rows are not targets at all.
- No test names the "processing window, not shelf life" label; `processing-plan.test.ts:163-173` covers only the postharvest aging bands.

## Player mental model and learnability

- **Prerequisites:** the student can read a harvested lot's grade and value and knows a grade letter can go up.
- **Likely misconception:** the 7-day timer is shelf life - or that it is a deadline for doing anything at all. Every timer is labelled with what it actually counts, and the pipeline says which step is next.
- **First success:** wash and pack one fresh lot, watch its grade improve, and sell it for more than the unprocessed price.
- **Teaching order:** wash/pack, cool, grade, then routing a lot through the chain; one line does one step.
- **Safe practice:** the first harvest lot is small, a review should preview grade change and cost before commit (not built yet - see Gaps), and a second pass on the same lot is already refused without a double premium (`postharvest.ts:519-535`).

## Usability risks

- **Letting a lot sit past its window** - prevention: a window chip on every lot with the label spelling out what it counts; recovery: a salvage sale and a journal line explaining the expired window.
- **Doing the steps out of order** - prevention: the pipeline shows the valid next step for each lot; recovery: the dialog names the step to do first and keeps the lot in place.
- **Building another cooling line when the grader is the bottleneck** - prevention: line rows show utilization and flag the busiest line; recovery: retire or repurpose a line.
- **Trusting the estimated sale price as the real one** - prevention: "estimate" on the preview; recovery: the final ticket and the journal pair estimate with actual.
- **A busy line looking broken** - prevention: a disabled row says why ("all hydro-cooler lines busy until day 41") next to a queue option; recovery: queue, build another line, or wait with the day shown.
- **Days left read as shelf life, or as zero when missing** - prevention: the chip is labelled and a lot with no recorded date shows "window unknown" rather than 0 days; recovery: the inspector explains what is missing.

## Emotional experience and pacing

- **Before:** urgency - harvest just dumped a mountain of produce in the yard.
- **During:** fast, tactile sorting; each line is a small satisfying decision.
- **After:** relief when a lot clears the whole chain inside the window; honest loss when it expires.
- **Peak and ending:** the graded lot hitting a premium buyer is the peak; the window closing on the last lot is the ending. Remove panic by keeping the remaining days visible.

## Juice and feedback moments

- **Lot enters the chain** (level 2): the lot chip moves to the next stage and the timer starts; reduced motion: the chip jumps with a text update; sound: conveyor clunk, opt-in.
- **Grade stamp** (level 2): the ladder marks the new letter with the premium chip; reduced motion: instant letter change; sound: stamp thud, opt-in.
- **Window warning** (level 1): the timer shifts amber then red with a plain sentence; reduced motion: static colour plus text; sound: none.
- **Premium sale** (level 3): the ticket shows the grade premium against the base price; reduced motion: final numbers; sound: cash, opt-in.

## Open questions

- How many chain steps can a student hold in mind before the pipeline needs a numbered guide?
- Does cooling before grading actually pay under the current grade rules, or does it only slow decay?
- What is the right default route for a first harvest - fully manual, or auto-routed with a stop before sale?
- Is the 7-day graded shelf life meant to become the prompt's processing window, or are they two deadlines?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take a fresh lot through the whole chain and sell it without JSON.
- [ ] The four lines are distinct and capped at 8 total, with the cap visible.
- [ ] The 7-day timer is visible at every step and is not confused with shelf life.
- [ ] The preview shows grade change, cost and sale-price delta, with the delta labelled estimate.
- [ ] Cooling preserves grade rather than silently degrading it.
- [ ] An expired window is reported and recoverable.
- [ ] The sale price is grade-dependent and read-only.
- [ ] The AI cockpit can trace each lot's steps and the premium earned.
- [ ] Lot and line pickers replace free-text ids; a busy or unbuilt line states its reason instead of disappearing.
- [ ] Every step ends in an in-dialog receipt with the lot's new position and a next step, in the same shell as the packhouse card.
- [ ] At 360 px the pipeline has no horizontal overflow, targets are 44 px, axe is clean, and a test names the window label.
- [ ] A lot missing its harvest day shows "window unknown", never 0 days left.

## Core dependencies (out of scope)

- Per-line capital and throughput values for the four postharvest lines (`postharvest.ts:46-102`).
- Grade derivation from lot/crop state and the processing-window mechanics (`postharvest.ts:107-126`, `199`).
- The shared graded sale gate across spot, elevator, logistics and Night outlets; NAV (`value-added-processing.ts:462-512`).
