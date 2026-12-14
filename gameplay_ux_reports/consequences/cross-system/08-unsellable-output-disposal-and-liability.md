# Unsellable output disposal and liability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/08-unsellable-output-disposal-and-liability.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine tracks waste duties, dead stock, donation gates and insurance, and the UI has a generic Disposal slice and a usable claim wizard, but there is no Disposal desk, no liability ledger, no spill or notice card and no donation counter.

## What the prompt asks for

- Unsound is unsound: a condemned, held or unsafe lot is blocked at cash sale, donation, neighbour sale, feed and processing alike.
- Disposal is a real choice: render, compost, bury and removal each show cost, time and effect on predation or disease.
- Liability is visible as it accrues: waste duty, notice fines, spill penalties, pollution riders and uncovered obligations, under their caps.
- Insurance is bounded: notice window, coinsurance and deductible shown before a claim is assumed; payout capped and once-only.
- Standing is affected by an inspection or spill, and the card says so.
- No cash mint: disposal never creates NAV credit or a sale value.
- Year memory: unsound grades, holds, claim keys and liabilities survive the boundary.
- Surfaces: Disposal desk, food-safety card, waste and dead-stock card, donation counter, insurance card, Settlement desk.
- Feedback: pre-commit fee/time/standing/remaining liability; post-commit receipt; never hide a refusal, accrued fine, rider, voided claim or unpaid obligation; no celebration; duplicate and unavailable-number honesty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Disposal desk with methods and costs | no | partial | no | `collect_waste` with a `method` input is a generic action (`action-catalog.ts:574`); no desk and no method comparison |
| Unsound lot card with refusing outlets | no | no | no | No surface shows a shared unsound gate; `FoodObservation.disposal` (`observe.ts:1927`) is not projected |
| Dead-stock deadline and duty | partial | no | no | The `Disposal` slice collapses to a key/value list (`market-depth.tsx:726`, `sliceFacts` at `market-depth.tsx:594`); no per-carcass deadline |
| Waste duty ledger with caps | no | no | no | 11 duty kinds and a night cap exist in the engine (`waste-system.ts:91`, `waste-system.ts:243`); the UI shows none |
| Spill card with reportable state and rider | no | no | no | Spill data is emitted by the operations tool but has no card |
| Notice-to-comply card | partial | no | no | Notices reach the player only as generic alert text in the Journal (`journal-panel.tsx:346`) |
| Donation counter with daily cap | no | no | no | The Neighbours desk prints "Food bank: accepts donations" (`neighbours-desk.tsx:40`); no lot, cap or transfer id |
| Insurance coverage, window, deductible | partial | partial | no | `insurancePlan` shows coverage, deductible, premium, deadline warnings (`insurance-plan.ts:158`) in the claim wizard (`insurance-claim-wizard.tsx:54`) |
| Liability card with source and settle action | partial | no | no | Settlement desk has a priority stack and recovery rows (`settlement-desk.tsx:600`, `settlement-desk.tsx:627`); no waste duty or obligation rows with source ids |
| Standing effect stated | no | no | no | Neighbours desk shows a band only (`neighbours-desk.tsx` `STANDING`); no inspection or spill event |
| No sale value for unsound output | partial | no | no | No lot-level disposal receipt; the generic slice cannot prove it |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- There is no Disposal desk. The Office tab list (`office-dialog.tsx:53`) has no disposal, waste or insurance entry; the only disposal surfaces are a quick action and one generic slice.
- `src/_astro/src/components/game/market-depth.tsx:726` renders `sales.disposal` through `EngineSlice`, and `sliceFacts` (`market-depth.tsx:594`) truncates at 12 facts and collapses arrays to "N rows" - so a list of carcasses with deadlines becomes a single unhelpful row.
- `sales.disposal` carries `herdId`, `deathDay`, `deadlineHours`, `daysSinceDeath`, `disposed` and `enablingTool` in the engine (`observe.ts:2004`), but `SalesDeskView.disposal` is typed `unknown` (`protocol.ts:810`), so none of that is legible.
- The waste system's 11 duty kinds, per-kind costs and the night liability cap (`waste-system.ts:77`, `waste-system.ts:243`) have no UI; the player cannot see what accrued or why.
- `collect_waste` (`action-catalog.ts:574`) takes only a `method` string in a generic form; there is no comparison of render, compost, bury or removal, no duration, no predation or disease effect and no remaining liability.
- Donation is a one-line hint. The engine has a shared outlet gate, donation records and standing points (`community.ts:282`, `community.ts:493`), but the UI shows no cap, no transfer id and no "sound lots only" rule.
- The insurance wizard previews policy lines but there is no insurance card showing the notice window, coinsurance cap and claim state before a loss occurs; nothing marks a voided claim.
- No liability card links an obligation to the event that created it. Settlement desk rows come from record field regexes (`settlement-plan.ts:268`), not from a posted liability with a source id.
- Standing is unaffected in the UI by a spill or inspection; no card states the change.

## Proposed UX

- **Disposal desk (new Office tab):** three stacked sections. 1) "Needs a decision" - unsound lots and uncollected carcasses, ranked by deadline, each a row with product, quantity, reason, hours left and the outlets that refuse it. 2) "Methods" - a comparison table for the selected item: method, cost, duration, effect (predation, disease, groundwater), liability left after, and a radio to choose. 3) "Liability" - every open obligation with kind, source record, accrued amount, cap and settle action.
- **Unsound lot card:** grade, hold, residue, traceability, source and a refusal list (cash, donation, neighbour sale, feed, processing) with the same reason code on each row.
- **Waste duty ledger:** one line per duty kind with due event, posted cost, nightly accrual and its cap as a labelled meter; the meter max is the engine cap, not a display guess.
- **Spill card:** location, reportable state, penalty, pollution rider, the water or soil ids reached, and the remediation steps as a checklist.
- **Notice-to-comply card:** requirement, deadline, fine if missed and the compliance action; a missed notice shows the fine posted once.
- **Donation counter:** daily intake against the cap, the counterparty, the transfer id and a plain "sound lots only" rule; an unsound lot is refused here with the same code as the cash buyer.
- **Insurance card:** coverage, notice window, coinsurance, deductible and claim state; a claim in progress shows "indemnity capped at $X, deductible $Y" before the player assumes it.
- **Primary flow:** notice an item in "Needs a decision" -> open it -> see refused outlets and remaining liability -> choose a method -> preview cost, time, effect and liability left -> confirm -> receipt -> the liability line updates or closes.
- **Empty state:** "No unsellable output today. Spoiled lots, dead stock and notices appear here with their deadlines."

## Data and server needs

- Type `desks.sales.disposal` (`protocol.ts:810`) with `herdId`, `deathDay`, `deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool` and the applicable waste duty, and project `FoodObservation.disposal` (`observe.ts:1927`).
- Add a `wasteDuty` block: kind, posted cents, accrued cents, cap cents, source id, settle action and the day it next accrues.
- Add a `spills` block: site, volume, reportable, penalty cents, rider cents, affected ids and remediation steps.
- Add a `notices` block with requirement, deadline, fine and compliance tool (shared with the year-boundary needs in report 06).
- Add a typed `insurance` block: policy id, coverage, notice window end, coinsurance, deductible, claim state, cap and void reason.
- Add a donation projection: daily intake, cap, last transfer id, allowed counterparties and the shared outlet decision code.
- Add the disposal receipt fields (item, method, fee, removed quantity, liability before/after) to the turn result so the journal line is inspectable.
- Add a year-boundary note for unsound grades, holds, claim keys and liabilities to the disposal/insurance projections.
- Keep `redactSeeds` (`observation.ts:69`); codes, amounts and deadlines must survive redaction.

## Accessibility

- Keyboard path: Office -> Disposal -> item -> method -> confirm, with focus returning to the item row after the receipt.
- Unsound, held and refused states are icon plus text plus reason, never colour alone.
- Costs are dollars and cents with units (per head, per load, nightly); totals and caps are tabular.
- Reduced motion: the liability line updates as a number with no flashing on a spill; the disposal receipt appears settled.
- Plain words for condemned, render, coinsurance, pollution rider and uncovered obligation with first-use glossary tooltips.

## Player mental model and learnability

- **Prerequisites:** unsafe output cannot be sold as food, disposal costs money, and ignoring a duty makes it larger.
- **Likely misconception:** "Donating it is a free way to get rid of it." The donation counter must use the same soundness gate as the cash buyer and say so.
- **First success:** disposing of one spoiled lot and watching the liability line close cleanly.
- **Teaching order:** lot refusal -> donation refusal -> disposal methods -> dead-stock deadline -> spill and notice -> insurance -> uncovered obligation -> year carryover.
- **Safe practice:** practice mode with a small spoiled lot and a visible liability cap.

## Usability risks

- **An unsound lot is gifted or fed** - prevention: the donation and feed rows show the same refusal code as the sale; recovery: the lot stays selected with the lawful disposal methods.
- **Disposal is assumed to clear the liability** - prevention: the method table lists the liability left after each choice; recovery: the liability card links to the source record.
- **Insurance is assumed to cover the loss** - prevention: the notice window, coinsurance, deductible and cap are shown before the claim; recovery: a voided state with the remaining obligation.
- **Trust risk: a liability appears with no source** - prevention: every obligation row links to the event that created it; recovery: the Settlement desk shows the posting id.

## Emotional experience and pacing

- **Before:** a grim kind of responsibility - the item is on the farm and cannot be sold.
- **During:** the sober work of choosing a method, reporting a spill, complying with a notice.
- **After:** relief when the liability closes; resolve when an obligation carries.
- **Peak and ending:** the peak is a clean disposal receipt with nothing hidden; the ending is the liability card at zero or the honest residual. Remove any feeling of reward for the loss.

## Juice and feedback moments

- **Disposal completes** (level 2): the item leaves the card and the receipt settles, subdued rather than cheerful; reduced motion: static receipt; sound: a low, quiet tone, opt-in.
- **Spill reported** (level 2): the spill card settles on the contained area and the rider state; reduced motion: final numbers; sound: one serious note, opt-in.
- **Insurance pays** (level 2): the indemnity line posts with its cap and deductible; reduced motion: final line; sound: a neutral chime, opt-in.
- **Liability clears** (level 2): the obligation row settles to zero; reduced motion: final value; sound: one soft ledger click, opt-in.

## Open questions

- Should the player ever be allowed to choose a cheaper but riskier disposal method, and what preview makes that choice honest?
- How much of the pollution chain should be shown before the player commits - the immediate site or the downstream ids too?
- Is insurance best taught before or after the first uninsured loss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Donation, neighbour sale, feed and processing refuse an unsound lot with the same reason.
- [ ] Disposal is once-only and never creates sale value or NAV credit.
- [ ] Waste duty and fines accrue under their published caps and post once per event.
- [ ] An insurance claim shows its notice window, cap and deductible before it is assumed.
- [ ] Every liability row names its source and its settle action.
- [ ] Unsound grades, holds, claim keys and liabilities survive the year boundary.

## Core dependencies (out of scope)

- Soundness grades, hold rules and food-safety codes are engine truth.
- Disposal methods, waste duty, fine caps and inspection outcomes are engine rules.
- Insurance coverage, notice windows and indemnity caps are engine and catalog truth.
- Settlement, obligations and NAV are engine postings; the UI displays them and never recomputes them.
- Predation and disease effects of each disposal method are engine calibration; the method table shows them as published.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no Disposal desk. The Office tab list (`office-dialog.tsx:53`) has no disposal, waste or insurance entry; the only disposal surfaces are a quick action and one generic slice.
  - `src/_astro/src/components/game/market-depth.tsx:726` renders `sales.disposal` through `EngineSlice`, and `sliceFacts` (`market-depth.tsx:594`) truncates at 12 facts and collapses arrays to "N rows" - so a list of carcasses with deadlines becomes a single unhelpful row.
  - `sales.disposal` carries `herdId`, `deathDay`, `deadlineHours`, `daysSinceDeath`, `disposed` and `enablingTool` in the engine (`observe.ts:2004`), but `SalesDeskView.disposal` is typed `unknown` (`protocol.ts:810`), so none of that is legible.
  - The waste system's 11 duty kinds, per-kind costs and the night liability cap (`waste-system.ts:77`, `waste-system.ts:243`) have no UI; the player cannot see what accrued or why.
  - `collect_waste` (`action-catalog.ts:574`) takes only a `method` string in a generic form; there is no comparison of render, compost, bury or removal, no duration, no predation or disease effect and no remaining liability.
  - Donation is a one-line hint. The engine has a shared outlet gate, donation records and standing points (`community.ts:282`, `community.ts:493`), but the UI shows no cap, no transfer id and no "sound lots only" rule.
  - The insurance wizard previews policy lines but there is no insurance card showing the notice window, coinsurance cap and claim state before a loss occurs; nothing marks a voided claim.
  - No liability card links an obligation to the event that created it. Settlement desk rows come from record field regexes (`settlement-plan.ts:268`), not from a posted liability with a source id.
  - Standing is unaffected in the UI by a spill or inspection; no card states the change.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
