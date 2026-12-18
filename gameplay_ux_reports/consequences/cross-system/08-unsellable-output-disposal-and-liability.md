# Unsellable output disposal and liability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/08-unsellable-output-disposal-and-liability.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Manure hub's waste board already tracks duties, notices with a Respond action, posted fines, the pollution rider with its cap and premium, and a penalty history; the Finance desk's obligations now carry severity, amount, due date and an inline action, and its insurance section shows claim status and an estimate-labelled indemnity. But there is still no Disposal desk or disposal decision, no unsound-lot card, no donation counter, no spill card with volume and reached ids, and no liability card that links an obligation to its source record.

## Since the last report

The previous Playwright pass (2026-12-16) is not re-run this time: the user's compute constraint allows static reading only. Each prior finding is classified from the current source; live-only checks are marked.

- **Remains - unsound blocked at every outlet.** The sale gate is shared across families (`sale-gate-banner.tsx:41-46`), and the engine has a real `UNSOUND_LOT` refusal with an enabling tool (`src/farmbench/engine/food-safety.ts:577-622`), but no surface lists donation, neighbour sale, feed and processing together with that one reason. Donation is still a static neighbour line (`neighbours-desk.tsx:46`).
- **Remains - disposal is a real choice.** `collect_waste` still opens a generic form: the static field spec has only a `collected` boolean (`action-fields.ts:744-750`) while the catalog adds an untyped `method` input (`action-catalog.ts:825-832`). The disposal slice is still an `EngineSlice` (`market-desk.tsx:1339-1343`).
- **Partly fixed - liability visible.** Obligations now show severity, amount, due day/year and an inline action (`finance-plan.ts:931-943`, `:967-1020`, `finance-desk.tsx:1679-1745`), and the waste board shows penalty notices grouped by year plus a bounded fines ledger (`manure-desk.tsx:1088-1141`). There is still no source record, cap or accrued-vs-posted split per liability.
- **Partly fixed - insurance bounded.** Policy detail now reads claim status, indemnity (always an estimate), days left, APH and appeal days (`finance-plan.ts:532-562`), shown on the Finance desk (`finance-desk.tsx:977-1076`); the plan also warns about deadline keys within 14 days and acres above the insured area (`insurance-plan.ts:183-208`). The claim dialog still previews no notice window, coinsurance or cap (`insurance-claim-wizard.tsx:19-202`).
- **Remains - standing affected and shown.** An inspection or spill still has no standing event on a card. Community standing is an aggregate in an untyped blob (`protocol.ts:2747-2749`).
- **Remains - no cash mint.** Nothing on the disposal path states that the output has no sale value; there is no disposal receipt to carry such a line.
- **Remains - year memory.** `desks.carryover` is still `unknown` (`protocol.ts:2813`), so no unsound grade, hold, claim key or liability is shown surviving the boundary.
- **Partly fixed - waste ledger and spill card.** The waste board is richer (duties by urgency, rider cover, notices, fines), rinsate records now show the legal cost, the illegal-dump fine and the detection probability with legal/illegal actions (`sprayer-hygiene-card.tsx:349-450`; `protocol.ts:4504-4523`), and boom-spill rows show field, machine and contained state (`sprayer-hygiene-card.tsx:453-471`). There is still no spill card with site, volume, reportable state, penalty and reached water/soil ids.
- **Partly fixed - notice-to-comply card.** Notices keep code, message, day, year and a Respond button (`manure-desk.tsx:980-1014`), but "Days left and fine per day: not published for this notice" remains (`:996-998`).
- **Remains - donation counter.** The food bank is one sentence (`neighbours-desk.tsx:46`). The engine already publishes intake remaining and a donation count (`src/farmbench/engine/community.ts:1517-1526`) and refuses unsound lots (`src/farmbench/tools/registry/community.ts:1386-1391`), but the dashboard does not type or render them.
- **Partly fixed - insurance card and claim state.** Claim status can show when the policy record carries it (`finance-plan.ts:543-547`), but there is no claim state machine with its notice-window date.
- **Partly fixed - liability card linked to source.** Obligation rows now open their enabling action (`finance-desk.tsx:1722-1745`), but the row is keyed by deadline id, not the record that created the debt.
- **Remains - receipt and once-only.** Only the generic action receipt exists (`action-dialog.tsx:1043`); there is no disposal-specific reconciliation or duplicate message.
- **Remains - teaching empty state.** The waste board empty state is still "No waste deadlines or alerts right now." (`manure-desk.tsx:1016-1019`), not a disposal empty state.

Newly found this pass:

- **Newly found - a raw tool name in the obligation row.** When no action is available the row prints `entry.enablingTool` in a monospace chip (`finance-desk.tsx:1722-1727`), which is a raw tool name on a player surface.
- **Newly found - rider is typed.** The pollution rider is now a typed view with `active`, `capCents` and `premiumCents` (`protocol.ts:2997-3001`), and the board offers `activate_pollution_rider` as a button (`manure-desk.tsx:915-917`, `:951-966`); the prompt's "premium once, cap" framing can now be shown from data rather than a badge.
- **Newly found - `donate` is marked irreversible with no guided surface.** It is in the irreversible set (`action-catalog.ts:2512`) yet has no static field spec, so the player meets a generic form and only learns the soundness and daily-intake rules from the engine response.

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
| Unsound blocked at every outlet | partial | partial | no | shared ordered sale gate (`sale-gate-banner.tsx:41-46`); engine `UNSOUND_LOT` (`src/farmbench/engine/food-safety.ts:577-622`); donation only a note (`neighbours-desk.tsx:46`) |
| Disposal is a real choice | partial | partial | no | `collect_waste` with an untyped `method` (`action-catalog.ts:825-832`, `action-fields.ts:744-750`); disposal slice (`market-desk.tsx:1339-1343`) |
| Liability visible | partial | partial | no | obligations with severity/amount/due/action (`finance-desk.tsx:1679-1745`); waste notices and fines (`manure-desk.tsx:980-1014`, `:1088-1141`); no source or cap |
| Insurance bounded | partial | partial | no | policy detail and claim status (`finance-plan.ts:532-562`, `finance-desk.tsx:977-1076`); deadline warnings (`insurance-plan.ts:183-208`); no notice window/coinsurance/cap in the claim |
| Standing affected and shown | partial | no | no | community standing aggregate untyped (`protocol.ts:2747-2749`); no inspection or spill event card |
| No cash mint | no | no | no | no disposal receipt or value statement on the disposal path |
| Year memory | no | no | no | `desks.carryover` is `unknown` (`protocol.ts:2813`) |
| Waste ledger and spill card | partial | partial | no | waste board (`manure-desk.tsx:860-1146`); rinsate record and legal/illegal split (`sprayer-hygiene-card.tsx:349-450`); boom spills (`:453-471`); no spill volume/location/reached card |
| Notice-to-comply card | partial | partial | no | notice code, message, day, year and Respond (`manure-desk.tsx:980-1014`); days left and fine per day not published (`:996-998`) |
| Donation counter | no | no | no | static line (`neighbours-desk.tsx:46`); engine intake exists (`src/farmbench/engine/community.ts:1517-1526`) |
| Insurance card and claim state | partial | partial | no | policy rows and drawer (`finance-desk.tsx:844-880`, `:977-1076`); claim status only when the record carries it (`finance-plan.ts:543-547`) |
| Liability card linked to source | partial | no | no | obligations are deadline-keyed rows with an action (`finance-desk.tsx:1679-1745`); no source record or cap |
| Receipt and once-only | partial | partial | no | generic receipt stage (`action-dialog.tsx:1043`); no disposal reconciliation or duplicate message |
| Teaching empty state | partial | no | no | "No waste deadlines or alerts right now." (`manure-desk.tsx:1016-1019`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- There is no Disposal desk. The only route is the generic `collect_waste` form from a tool list, and `sales.disposal` is still an untyped slice (`protocol.ts:1522`) rendered as an `EngineSlice` (`market-desk.tsx:1339-1343`).
- The waste board says each duty's "Interval, last done, cost and penalty: not published for this duty" (`manure-desk.tsx:1064-1067`), so an overdue duty has no projected cost and no cap remaining.
- No liability card: obligations carry severity, amount, due date and an action (`finance-desk.tsx:1679-1745`), but no source record, no cap and no accrued-versus-posted split; the Settlement priority/recovery/discharge tabs exist only for insolvency (`settlement-desk.tsx:656-730`).
- No donation counter. Intake remaining, donation count and the soundness refusal exist in the engine (`src/farmbench/engine/community.ts:1517-1526`, `src/farmbench/tools/registry/community.ts:1386-1391`) but not on the dashboard.
- No unsound-lot card: storage publishes grade, mycotoxin risk and hold hints (`lot-quality.ts:38-255`), but nothing says "refused at every outlet" with one code.
- Insurance: `insurancePlan` shows coverage, deductible, premium and a labelled indemnity estimate (`insurance-plan.ts:155-234`), but not the notice window, coinsurance or cap, and a closed claim dialog leaves only the generic receipt (`insurance-claim-wizard.tsx:19-202`).
- No disposal method rows with fee, duration and liability left. `collect_waste` has no `method` field spec (`action-fields.ts:744-750`) and no preview of what the method leaves.
- No spill card. The pollution rider is typed (`protocol.ts:2997-3001`) and boom spills show a contained flag (`sprayer-hygiene-card.tsx:453-471`), but no screen shows site, volume, reportable state, penalty and reached water or soil ids.
- The obligation row falls back to a raw enabling tool name in a mono chip (`finance-desk.tsx:1722-1727`).
- `donate` is flagged irreversible (`action-catalog.ts:2512`) with no guided fields, so the soundness and daily-cap gates are invisible until the engine answers.
- No once-only record message; a repeated disposal has no stated effect.
- No year-boundary memory surface (`protocol.ts:2813`).

## Proposed UX

- **Disposal desk** (a tab beside Manure, not a fourth parallel hub): three compact cards on top - Unsound now (count, by kind), Liability open (sum under caps, with the cap), Insurance (policies, window state) - then one list and one drawer.
- **Unsound lot card:** product or head, grade, hold, residue, traceability, source, and the outlets that refuse it, each with the same code in plain words. One primary action: "Lawful disposal".
- **Disposal card:** the item and a table of methods (render, compost, bury, removal), each row with fee, duration, predation or disease effect and the liability left after it. The lawful default is preselected, never a cheaper unlawful one. Confirm shows the chosen row, the total fee and the remaining liability; the receipt stays in the dialog with quantity removed, fee posted, liability before -> after and "Dispose another" / "Done".
- **Waste duty ledger:** one row per duty kind with its due event, posted cost and nightly accrual against its cap; an overdue row is first and shows the cap remaining.
- **Spill card:** site, volume, reportable state, penalty, pollution rider and the water or soil ids reached; remediation steps are actions, not prose.
- **Notice-to-comply card:** requirement, deadline, fine if missed and the compliance action; the posted fine stays after compliance.
- **Donation counter:** daily intake against the cap, the transfer id, and "sound lots only" with the same refusal code as the cash buyer when it refuses - all from the engine figures already at `src/farmbench/engine/community.ts:1517-1526`.
- **Insurance card:** coverage, notice window with its close date, coinsurance, deductible, cap and claim state (none, filed, adjuster, paid, void); a void claim names the obligation that remains.
- **Liability card:** every open obligation with source record, posted day, cap or consequence and one settlement action; a picker, never a raw posting id - extending the current Obligations panel (`finance-desk.tsx:1679-1745`).
- **Primary flow:** Disposal desk -> an unsound carcass or lot -> the outlet refusals confirm it cannot be sold or gifted -> choose a method -> read fee, duration and liability left -> confirm -> receipt reduces the liability -> the liability card shows the remainder -> pay it at the Settlement desk or carry it to the year end.
- **Empty state:** "No unsellable output today. Spoiled lots, dead stock and notices appear here."

## Data and server needs

- Type `desks.sales.disposal` (`protocol.ts:1522`) as a disposal view: items, methods with fee, duration, effect and remaining liability, plus the receipt fields.
- Add an obligation projection with `sourceRecordKind`, `sourceRecordId`, `postedDay`, `capCents`, `accruedCents`, `interestCents` and `settlementTool`, extending `ObligationRow` (`finance-plan.ts:931-943`).
- Project the donation gate: daily cap, intake today, counterparties, transfer id and the refusal code shared with the cash buyer. The engine already has intake remaining and a donation count (`src/farmbench/engine/community.ts:1517-1526`); `desks.community.neighbours` and `standing` are `unknown` today (`protocol.ts:2747-2749`).
- Extend the insurance policy view with notice window, coinsurance, cap, claim state and claim key; keep the existing honest indemnity estimate (`insurance-plan.ts:219-221`).
- Project spill details (site, volume, reportable, penalty, rider, reached ids); the pollution rider is already typed (`protocol.ts:2997-3001`) and the sprayer hygiene view already publishes rinsate and boom spills (`protocol.ts:4504-4523`).
- Add disposal, unsound grade, claim key and liability rows to the year-boundary carryover contract (`protocol.ts:2813`).
- Keep `redactSeeds` (`observation.ts:269`): soundness, holds and liability amounts must survive redaction.

## Accessibility

- Keyboard path: Disposal desk -> item list -> method row -> confirm; the item stays selected through a refusal.
- Unsound, held and refused states are icon plus text plus the reason, never colour alone.
- Costs are dollars and cents with their unit (per head, per load, nightly); totals are tabular.
- Reduced motion: the liability line updates as a number, with no flashing on a spill; the receipt appears at its final values.
- Plain words for condemned, render, coinsurance, pollution rider and uncovered obligation with first-use tooltips; the glossary has compost and digestate (`glossary.ts:596`, `:603`), and the rest still need entries.
- At 360 px the methods stack as one card per method with its fee and remaining liability; no horizontal scroll.
- Method options and Pay obligation are at least 44 px, and axe reports no serious or critical violations with the disposal card and the insurance claim open.

## Player mental model and learnability

- **Prerequisites:** unsafe output cannot be sold as food, disposal costs money, and ignoring a duty makes it larger.
- **Likely misconception:** "Donating it is a free way to get rid of it." The correction: the food bank uses the same soundness gate as the cash buyer and has a daily intake cap (`src/farmbench/tools/registry/community.ts:1386-1391`).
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
- **A raw tool name is read as the settlement action** - prevention: the obligation row shows a player verb or nothing, with the tool only behind a disclosure; recovery: the action dialog opens the right tool.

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
- [ ] The insurance claim shows notice window, coinsurance, deductible and cap before it is assumed, and the receipt shows the payout actually posted.
- [ ] The payment amount is bounded to the outstanding obligation and defaults to the full balance.
- [ ] The disposal card and claim dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A refused donation keeps the lot selected with the lawful next step and the same refusal code as the cash buyer.

## Core dependencies (out of scope)

- Soundness grades, hold rules and food-safety codes are engine truth.
- Disposal methods, waste duty, fine caps and inspection outcomes are engine rules.
- Insurance coverage, notice windows and indemnity caps are engine and catalog truth.
- Settlement, obligations and NAV are engine postings; the UI displays them and never recomputes them.
