# Butter processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-02-butter-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the butter line is fully modeled at $45,000, 180 kg/day, 4.5% yield, 45-day shelf and $95/kg, and the batch wizard already shows the dramatic input-to-output ratio, but the desk hides most batches, does not discount a near-stale lot's shown value, and offers no hold or settled churn receipt.

## What the prompt asks for

- The low yield understandable up front: lots of raw input, little output, high per-kg value.
- The $45,000 build and the 45-day shelf life as honest parts of the decision.
- Real batches the player can run, inspect and sell.
- Raw quality carried into the finished butter.
- The market price enforced at every outlet; no player-typed price.
- Spoilage and sale blocks visible and recoverable.
- The loop: build -> choose raw lot -> preview the ratio -> run -> inspect -> watch 45 days -> sell -> reconcile margin.
- Shop card with capital, throughput, yield, shelf, price and positioning; build confirm with included assets and a big-commitment warning.
- Line card with capacity, batches, stock age, days to spoilage and "next best action".
- Batch dialog with valid-lot picker, capped kg slider, and a preview such as "1,000 kg milk -> 45 kg butter, shelf 45 days, est. gross $4,275".
- Lot inspector and sale panel ($95/kg read-only, buyers, net proceeds, gate status).
- Empty state, amber at 10 days / red at 3 with kg at risk, spoilage copy, lien explanation, NAV once.
- Receipt with settled lines and a margin-vs-milk line; a spoiled lot's receipt names kg lost and salvage paid.
- Accessibility: keyboard path, text + bar, units, numeric kg field plus slider, reduced motion, 360 px, 44 px steps, axe-clean, aging bar name "10 days left".
- An AI cockpit with batch trace, input/output kg, aging, spoilage risk, sale gate and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build with $45,000 and honest economics | yes | yes | partial | Shop processing tab shows capital, 180 kg/day, 4.5% yield, 45-day shelf, $95/kg and payback with a caveat (`src/_astro/src/components/game/shop-dialog.tsx:451-510`); profile `butter` (`src/farmbench/engine/value-added-processing.ts:70-82`) |
| Low yield understandable up front | yes | partial | no | Shop card prints `Math.round(yieldRatio*100)%` and the batch preview prints `planned kg -> output kg` (`src/_astro/src/game/processing-plan.ts:586-600`); no "kg milk per kg butter" sentence |
| 45-day shelf as a clock | yes | partial | partial | Butter aging thresholds amber 10 / red 3 (`processing-plan.ts:229`), clock in the line card (`processing-desk.tsx:158-195`); inbox alert only at 7 days (`src/farmbench/engine/observe-alerts.ts:2195-2260`) |
| Run, inspect, sell real batches | partial | partial | partial | Process and sell tools exist (`src/farmbench/tools/registry/value-added-processing.ts:108-176`; `src/farmbench/tools/registry/market-channels.ts:465-470`); the desk inspects only the oldest batch (`processing-desk.tsx:310-317`) |
| Raw quality carried | no | no | no | Preview uses line profile only (`processing-plan.ts:586-593`); output grade is shown but input grade is not compared |
| Read-only price at every outlet | yes | yes | partial | Sale panel reads the register or line price (`processing-desk.tsx:236-245`); engine ignores caller price (`value-added-processing.ts:159-164`) |
| Spoilage and sale blocks recoverable | partial | partial | partial | Salvage line and lien/hold gate (`processing-desk.tsx:246-285`); no near-stale value discount |
| Receipt with margin vs milk | partial | partial | partial | Generic action receipt (`action-dialog.tsx:428-445`); no butter-specific settled lines |
| Specific failures | partial | partial | partial | Tool refusal codes (`value-added-processing.ts:139-150`); generic error banner |
| Crew / automation without auto-sell | partial | partial | no | Lifecycle chain (`src/farmbench/engine/lifecycle-chains.ts:369-405`); no duty card in the desk |

Legend: yes = the current surface carries the full requirement; partial = a related surface exists but a named piece is missing; no = nothing in the current dashboard carries it.

## Gaps

- No explicit "this is a small output" teaching sentence at the Shop card beyond `4% yield`; the prompt's "about 4.5 kg butter per 100 kg milk" never appears (`shop-dialog.tsx:474-479`).
- The batch queue is invisible: `view.batches.filter(lineId)` is reduced to the oldest non-spoiled batch (`processing-desk.tsx:309-317`), so a second churn in progress cannot be inspected or sold.
- Near-stale lots show full estimated revenue in the Sale panel (`processing-desk.tsx:236-245`) while a separate aging sentence warns; there is no value-at-risk figure until the lot is already spoiled.
- No Hold control; holding is only "not selling".
- No receipt that settles `$95/kg x kg`, lien status and margin versus the milk that went in.
- The compare strip exists (`processing-desk.tsx:783-803`) and can rank cheese vs butter for the same milk, but it is buried below the lines and not part of the build decision.
- The build confirm in the action dialog is generic; the "included assets, placement and this is a big commitment" copy lives only in the Shop card (`shop-dialog.tsx:490-494`).
- No butter-specific suggestion ("Cream is ready to churn") or empty state beyond the generic line text (`processing-desk.tsx:764-768`).

## Proposed UX

- Shop card: add the ratio sentence "About 4.5 kg butter per 100 kg milk - the smallest output of any dairy line", and a one-line "best for small, high-value batches" positioning line. Keep the payback estimate with its assumptions.
- Build confirm: repeat capital, throughput, yield, shelf and the six-line cap ("You would run 3 of 6 processing lines"), and keep the irreversible warning.
- Line card: a queue strip with every batch (id, kg, age, days left), the oldest highlighted; a "hold" pin action; a value-at-risk line for lots inside the amber window ("$2,850 at risk if it spoils - salvage $285").
- Batch wizard: keep the ratio in the preview, add "grade in -> grade out" when published, and replace the editable kg with a read-only "processes up to today's remaining capacity" when the tool takes no quantity.
- Sale panel: show "value if sold today" vs "value at risk" vs "salvage if spoiled", with the read-only $95/kg always visible.
- Receipt: "Churned 1,000 kg milk -> 45 kg butter - shelf 45 days - sold 45 kg at $95/kg = $4,275 - lien clear - margin vs milk $X" with "Churn another" and "Done".
- AI trace: a Butter card with batches in flight, kg in/out, days to expiry, spoiled count and sale-gate state.

## Data and server needs

- Every batch is already in `ValueAddedDeskView.batches` (`src/_elysia/app/src/sessions/observation.ts:1217-1226`); the desk just needs to render them all.
- Value-at-risk needs the salvage share exposed per finished lot before spoilage, not only after `spoiled` (`observe-alerts.ts:2355-2385`).
- Margin versus milk needs the raw milk register price next to the $95/kg finished price.
- A hold action needs either a persisted lot flag or an explicit "hold is only a UI pin" label.
- Grade carry-through needs the input lot grade on the batch record.

## Accessibility

- Keyboard path: Shop -> Build butter line -> Review -> Receipt -> Processing desk -> Guided batch -> Sale; Escape returns focus to the line card.
- The aging bar's accessible name is its text, e.g. "10 days left - plan the sale"; amber and red are also words.
- Units are kg, $/kg, total $ and days; the kg field and slider keep 44 px step buttons in one column at 360 px.
- The sale figure is announced as "4,275 dollars, estimate" and the settled receipt as "4,250 dollars, settled".
- Reduced motion: the aging bar and count-ups snap to final values.

## Player mental model and learnability

- **Prerequisites:** the student has milk, can read a cost line, and has seen a processed lot.
- **Likely misconception:** a smaller output means a worse business. The preview puts "1,000 kg milk -> 45 kg butter" beside "$95/kg".
- **First success:** run one butter batch and sell it before day 45.
- **Teaching order:** the build cost and yield, batching, the 45-day clock, selling, then comparing butter with cheese.
- **Safe practice:** a duplicate batch is refused without a double mint, and a lien-blocked sale explains itself.

## Usability risks

- **Underestimating the input needed** - prevention: the ratio is stated before confirm; recovery: the picker shows what each lot can produce.
- **Missing the short 45-day shelf** - prevention: amber 10 / red 3 with kg at risk; recovery: salvage sale.
- **Reading a near-stale lot at full value** - prevention: value at risk beside the estimate; recovery: one-click salvage.
- **Expecting a negotiable price** - prevention: $95/kg is read-only; recovery: net proceeds are shown before sale.
- **A disabled sell with an invisible lien reason** - prevention: "Pledged - release the lien"; recovery: the lien release path is linked from the panel.
- **A churn that processes more than typed** - prevention: no editable kg when the tool takes none; recovery: the receipt states settled kg.

## Emotional experience and pacing

- **Before:** charm - a boutique product from a big input.
- **During:** tight-timing focus - churn, inspect, move it.
- **After:** satisfaction at a small, valuable lot sold in time.
- **Peak and ending:** the first butter sale is the peak; the hold-or-sell decision at the clock is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): the butter lot mints with its id and the raw lot draws down; reduced motion: static; sound: none.
- **Aging warning** (level 1): the clock shifts amber then red with kg at risk; reduced motion: static; sound: none.
- **Sale** (level 3): proceeds count to the exact value and the margin line settles; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is the dramatic yield ratio motivating or discouraging on the Shop card?
- Should butter unlock before or after cheese for a first dairy lesson?
- Does the 45-day clock need a calendar view, or is the line card enough?

## Acceptance criteria

- [ ] A student can build, batch and sell butter without JSON.
- [ ] The 4.5% yield and 45-day shelf are shown before commitment.
- [ ] The preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and consistent at all outlets.
- [ ] Spoilage is warned before and reported after.
- [ ] Quality carries from raw lot to finished lot, or the UI says it is not published.
- [ ] NAV counts the line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] No lot id, tool name or JSON appears on the shop card, batch dialog or sale receipt; the id sits in Details.
- [ ] Batch kg is bounded and defaulted, and the UI never accepts a kg the tool ignores.
- [ ] Review shows the ratio, shelf life and estimated gross before the batch runs; the receipt settles the sale.
- [ ] A near-stale lot shows value at risk, not full value; a lien-blocked sale explains itself in text.
- [ ] At 360 px there is no overflow and axe is clean with the dialog open; a test names the 45-day aging thresholds.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and id format.
- Sale gates, lien checks and NAV.
- A persisted hold flag and a pre-spoilage salvage estimate on finished lots.
