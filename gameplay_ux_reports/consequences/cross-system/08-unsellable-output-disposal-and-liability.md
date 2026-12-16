# Unsellable output disposal and liability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/08-unsellable-output-disposal-and-liability.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure hub's waste board already tracks duties, notices, posted fines and the pollution rider, and the Finance desk has a guided insurance-claim wizard; but there is no Disposal desk or disposal decision, no unsound-lot card, no donation counter and no liability card that links an obligation to its source, and the disposal projection is still a generic engine slice.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/08-unsellable-output-disposal-and-liability.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 222 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Donation, neighbour sale, feed and processing refuse an unsound lot with the same reason | gap holds | gap: there is no Disposal desk and no unsound-lot card, so no outlet list shows the same unsound refusal at donation, neighbour sale, feed and processing - gate 8 confirms the engine refuses a condemned animal and a contaminated egg lot at every outlet, and donation disposes a refused lot at cost [assertion: Error: expect(locator).toBeVisible() failed] |
| Disposal is once-only and never creates sale value or NAV credit | gap holds | gap: no disposal action or receipt exists to show a once-only removal with no sale value - the disposal slice is a generic engine card; verification confirms every disposal posting is a losses/fines/expense debit, never income [assertion: Error: expect(locator).toBeVisible() failed] |
| Waste duty and fines accrue under their published caps and post once per event | gap holds | gap: the waste board states "Interval, last done, cost and penalty: not published for this duty", so no accrual against a cap or once-per-event posting is shown - F08-02 also shows spill liability posting once per spill per crop year instead of per tick [assertion: Error: expect(locator).toBeVisible() failed] |
| An insurance claim shows its notice window, cap and deductible before it is assumed | gap holds | gap: the claim wizard shows coverage, deductible and a premium but never the notice window, coinsurance, cap or the claim state after filing [assertion: Error: expect(locator).toBeVisible() failed] |
| Unsound grades, holds, claim keys and liabilities survive the year boundary | gap holds | gap: nothing carries an unsound grade, hold, claim key or liability across the year boundary - desks.carryover is an unknown blob; gate 5 confirms the stamps themselves persist [assertion: Error: expect(locator).toBeVisible() failed] |
| Disposal methods are pickers with fee, duration and remaining liability on each row; no… | gap holds | gap: no disposal method picker shows a fee, duration or remaining liability per row - the method is a plain form input on collect_waste [assertion: Error: expect(locator).toBeVisible() failed] |
| The insurance claim shows notice window, coinsurance, deductible and cap before it is… | gap holds | gap: no insurance claim dialog previews coinsurance or cap, and no receipt repeats the posted payout [assertion: Error: expect(locator).toBeVisible() failed] |
| The payment amount is bounded to the outstanding obligation and defaults to the full… | gap holds | gap: no obligation payment field is bounded to the outstanding balance - obligations are unlinked deadline rows [assertion: Error: expect(locator).toBeVisible() failed] |
| The disposal card and claim dialog fit 360 px without horizontal overflow; axe reports… | verified | passed end to end |
| A refused donation keeps the lot selected with the lawful next step and the same… | gap holds | gap: no donation counter keeps a refused lot selected with the same code as the cash buyer - the food bank is a static neighbour line; the engine already disposes a refused donation at the posted cost instead of gifting it [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Unsound is unsound: a condemned, held or unsafe lot is blocked at cash sale, donation, neighbour sale, feed and processing alike.
- Disposal is a real choice: render, compost, bury and removal each show cost, time and their effect on predation or disease.
- Liability is visible: waste duty, notice fines, spill penalties, pollution riders and uncovered obligations appear as they accrue, under their caps.
- Insurance is bounded: notice window, coinsurance and deductible are shown before a claim is assumed, and a payout is capped and once-only.
- Standing is affected: an inspection or spill can lower standing, and the card says so.
- No cash mint: disposal never creates NAV credit or a sale value for unsound output.
- Year memory: unsound grades, holds, claim keys and liabilities survive the boundary.
- Screens: Disposal desk, food-safety card, waste and dead-stock card, donation counter, insurance card, Settlement desk, teaching empty state.
- Feedback: pre-commit fee, time, standing effect and remaining liability; post-commit receipt and updated liability line; never hide a donation refusal, accrued fine, pollution rider, voided claim or unpaid obligation; no celebration for a loss; duplicate and unavailable-number honesty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Unsound blocked at every outlet | partial | partial | no | one sale gate per family (`sale-gate-banner.tsx:35-99`); donation is only a neighbour note (`neighbours-desk.tsx:45`); `donate` is listed as irreversible (`action-catalog.ts:2489`) with no soundness check shown |
| Disposal is a real choice | partial | partial | no | `collect_waste` with a `method` input (`action-catalog.ts:822-827`) opens a generic form; the disposal slice is an `EngineSlice` (`market-desk.tsx:1049-1053`, `market-depth.tsx:1090-1109`) |
| Liability visible | partial | partial | no | waste board with overdue/due/clear, notices, fines and rider (`manure-desk.tsx:917-1075`); obligations from deadlines (`finance-desk.tsx:715-720`); no source-linked liability card |
| Insurance bounded | partial | partial | no | claim wizard (`finance-desk.tsx:1010-1023`, `insurance-claim-wizard.tsx:74-199`); plan shows coverage, deductible, premium, indemnity estimate (`insurance-plan.ts:154-233`); no notice window, coinsurance or cap |
| Standing affected and shown | partial | no | no | buyer and counterparty cards (`buyer-card.tsx:119-165`); no inspection or spill standing event |
| No cash mint | no | no | no | no value line or statement anywhere on the disposal path |
| Year memory | no | no | no | `desks.carryover` is `unknown` (`protocol.ts:2430`) |
| Waste ledger and spill card | partial | partial | no | waste board (`manure-desk.tsx:859-1075`); sprayer rinsate disposal record (`sprayer-hygiene-card.tsx:321-341`); no spill volume/location card |
| Notice-to-comply card | partial | partial | no | notices with code, message, day/year and a Respond button (`manure-desk.tsx:980-1025`); "Days left and fine per day: not published" (`:1000-1003`) |
| Donation counter | no | no | no | only the line "Food bank: accepts donations." (`neighbours-desk.tsx:45`) |
| Insurance card and claim state | partial | partial | no | policy records in Finance (`finance-desk.tsx:844-880`, `:1952-1955`); no claim state machine with its window date |
| Liability card linked to source | no | no | no | obligations are unlinked deadline rows (`finance-desk.tsx:715-720`) |
| Receipt and once-only | partial | partial | no | generic action receipt (`action-dialog.tsx:443-456`); no disposal-specific reconciliation or duplicate message |
| Teaching empty state | partial | no | no | "No waste deadlines or alerts right now." (`manure-desk.tsx:1017`) is not a disposal empty state |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- There is no Disposal desk. The only route is the generic `collect_waste` form reached from the Market or Manure tool lists; `sales.disposal` is an `unknown` slice rendered as an `EngineSlice` card (`market-desk.tsx:1049-1053`, `market-depth.tsx:1090-1109`).
- The waste board is good at duties but says each duty's "Interval, last done, cost and penalty: not published for this duty" (`manure-desk.tsx:1060-1064`), so the player cannot see what an overdue duty will cost or what paying it would remove.
- No liability card: open obligations are flat rows from `context.deadlines` (`finance-desk.tsx:715-720`) with no source record, no posted day and no settlement action; the Settlement desk's priority, recovery and discharge tabs exist only for insolvency (`settlement-desk.tsx:631-704`).
- No donation counter: intake against a cap, a transfer id and a "sound lots only" rule are absent; the food-bank mention is a static neighbour line (`neighbours-desk.tsx:45`).
- `donate` is flagged irreversible (`action-catalog.ts:2489`) but no surface shows which soundness gate would refuse an unsound lot, so the player learns only after committing.
- No unsound lot card: Storage publishes grade, mycotoxin risk and hold hints (`lot-quality.ts:375-530`) but never says "refused at every outlet"; the sale gate speaks per family.
- Insurance: the wizard lists policy status, coverage, deductible, premium and an "estimate at adjuster review" indemnity (`insurance-plan.ts:154-233`), but never the notice window, coinsurance, cap or the claim state after filing; closing the dialog leaves no trace (`insurance-claim-wizard.tsx:58-72`).
- No disposal method picker rows with fee, duration and liability left; the method is a plain form input and `dispose` requires only `collected` in the field spec (`action-fields.ts:385`).
- No spill card: the pollution rider is a badge and a premium line on the waste board (`manure-desk.tsx:976-1000`), with no location, volume, reportable state, penalty or reached water/soil ids.
- No "no cash mint" line anywhere; a disposal receipt would look like any other receipt with a value.
- No once-only record message; a repeated disposal has no stated effect.
- Unsound grades, holds, claim keys and liabilities have no year-boundary memory (`protocol.ts:2430`).

## Proposed UX

- **Disposal desk** (new tab beside Manure, not a fourth parallel hub): three compact cards on top - Unsound now (count, by kind), Liability open (sum under caps, with the cap), Insurance (policies, window state) - then one list and one drawer.
- **Unsound lot card:** product or head, grade, hold, residue, traceability, source, and the outlets that refuse it, each with the same code in plain words. One primary action: "Lawful disposal".
- **Disposal card:** the item and a table of methods (render, compost, bury, removal), each row with fee, duration, predation or disease effect and the liability left after it. The lawful default is preselected, never a cheaper unlawful one. Confirm shows the chosen row, the total fee and the remaining liability; the receipt stays in the dialog with quantity removed, fee posted, liability before -> after and "Dispose another" / "Done".
- **Waste duty ledger:** one row per duty kind with its due event, posted cost and nightly accrual against its cap; an overdue row is first and shows the cap remaining.
- **Spill card:** site, volume, reportable state, penalty, pollution rider and the water or soil ids reached; remediation steps are actions, not prose.
- **Notice-to-comply card:** requirement, deadline, fine if missed and the compliance action; the posted fine stays after compliance.
- **Donation counter:** daily intake against the cap, the transfer id, and "sound lots only" with the same refusal code as the cash buyer when it refuses.
- **Insurance card:** coverage, notice window with its close date, coinsurance, deductible, cap and claim state (none, filed, adjuster, paid, void); a void claim names the obligation that remains.
- **Liability card:** every open obligation with source record, posted day, cap or consequence and one settlement action; a picker, never a raw posting id.
- **Primary flow:** Disposal desk -> an unsound carcass or lot -> the outlet refusals confirm it cannot be sold or gifted -> choose a method -> read fee, duration and liability left -> confirm -> receipt reduces the liability -> the liability card shows the remainder -> pay it at the Settlement desk or carry it to the year end.
- **Empty state:** "No unsellable output today. Spoiled lots, dead stock and notices appear here."

## Data and server needs

- Type `desks.sales.disposal` (`protocol.ts:1405`) as a disposal view: items, methods with fee, duration, effect and remaining liability, plus the receipt fields.
- Add an obligation projection with `sourceRecordKind`, `sourceRecordId`, `postedDay`, `capCents`, `accruedCents`, `interestCents` and `settlementTool`, replacing the unlinked deadline rows for this desk.
- Project the donation gate: daily cap, intake today, counterparties, transfer id and the refusal code shared with the cash buyer.
- Extend the insurance policy view with notice window, coinsurance, cap, claim state and claim key; keep the existing honest "indemnity estimate" line.
- Project spill details (site, volume, reportable, penalty, rider, reached ids) and the pollution rider's cap and premium as typed fields rather than a badge read from an untyped hub.
- Add disposal, unsound grade, claim key and liability rows to the year-boundary carryover contract.
- Keep `redactSeeds` (`observation.ts`): soundness, holds and liability amounts must survive redaction.

## Accessibility

- Keyboard path: Disposal desk -> item list -> method row -> confirm; the item stays selected through a refusal.
- Unsound, held and refused states are icon plus text plus the reason, never colour alone.
- Costs are dollars and cents with their unit (per head, per load, nightly); totals are tabular.
- Reduced motion: the liability line updates as a number, with no flashing on a spill; the receipt appears at its final values.
- Plain words for condemned, render, coinsurance, pollution rider and uncovered obligation with first-use tooltips (`glossary.ts:595-602` has compost and digestate; the rest need adding).
- At 360 px the methods stack as one card per method with its fee and remaining liability; no horizontal scroll.
- Method options and Pay obligation are at least 44 px, and axe reports no serious or critical violations with the disposal card and the insurance claim open.

## Player mental model and learnability

- **Prerequisites:** unsafe output cannot be sold as food, disposal costs money, and ignoring a duty makes it larger.
- **Likely misconception:** "Donating it is a free way to get rid of it." The correction: the food bank uses the same soundness gate as the cash buyer.
- **First success:** disposing of one spoiled lot and seeing the liability close cleanly.
- **Teaching order:** lot refusal -> donation refusal -> disposal methods -> dead-stock deadline -> spill and notice -> insurance -> uncovered obligation -> year carryover.
- **Safe practice:** practice mode with a small spoiled lot and a visible liability cap.

## Usability risks

- **An unsound lot is gifted or fed** - prevention: the donation and feed cards show the same refusal code as the sale; recovery: the lot stays selected with the lawful disposal.
- **Disposal is assumed to clear the liability** - prevention: the disposal card lists what remains on each method row; recovery: the liability card links to the source.
- **Insurance is assumed to cover the loss** - prevention: notice window, coinsurance, deductible and cap are shown before the claim; recovery: the voided state and the remaining obligation.
- **Trust risk: a liability appears with no source** - prevention: every obligation row links to the event that created it; recovery: the Settlement desk shows the posting.
- **A cheaper method is picked without seeing the liability it leaves** - prevention: each method row shows the remaining liability, not only the fee; recovery: the liability card keeps the residual and links back.
- **A claim is assumed filed because the dialog closed** - prevention: the insurance card shows the claim state with its notice-window date; recovery: a void claim names the obligation that remains.

## Emotional experience and pacing

- **Before:** a grim kind of responsibility.
- **During:** the sober work of choosing a method, reporting a spill, complying with a notice.
- **After:** relief when the liability closes; resolve when an obligation carries.
- **Peak and ending:** the peak is a clean disposal receipt with nothing hidden; the ending is the liability card at zero or the honest residual. Remove any feeling of reward for the loss.

## Juice and feedback moments

- **Disposal completes** (level 2): the item leaves the card and the receipt settles, subdued rather than cheerful; reduced motion: static receipt; sound: a low, quiet tone, opt-in.
- **Spill reported** (level 2): the spill card settles on the contained area and the rider state; reduced motion: final numbers; sound: one serious note, opt-in.
- **Insurance pays** (level 2): the indemnity line posts with its cap and deductible; reduced motion: final line; sound: a neutral chime, opt-in.
- **Liability clears** (level 2): the obligation row settles to zero; reduced motion: final value; sound: one soft ledger click, opt-in.

## Open questions

- Should the player ever be allowed to choose a cheaper but riskier disposal method, and if so what must the row show to make that honest?
- How much of the pollution chain should be shown before the player commits?
- Is insurance best taught before or after the first uninsured loss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Donation, neighbour sale, feed and processing refuse an unsound lot with the same reason.
- [ ] Disposal is once-only and never creates sale value or NAV credit.
- [ ] Waste duty and fines accrue under their published caps and post once per event.
- [ ] An insurance claim shows its notice window, cap and deductible before it is assumed.
- [ ] Unsound grades, holds, claim keys and liabilities survive the year boundary.
- [ ] Disposal methods are pickers with fee, duration and remaining liability on each row; no raw method or posting id appears.
- [ ] The payment amount is bounded to the outstanding obligation and defaults to the full balance.
- [ ] A refused donation keeps the lot selected with the lawful next step and the same refusal code as the cash buyer.
- [ ] The disposal card and claim dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Soundness grades, hold rules and food-safety codes are engine truth.
- Disposal methods, waste duty, fine caps and inspection outcomes are engine rules.
- Insurance coverage, notice windows and indemnity caps are engine and catalog truth.
- Settlement, obligations and NAV are engine postings; the UI displays them and never recomputes them.
