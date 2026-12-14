# Emergency microloan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-10-emergency-microloan.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk now has a working Emergency credit card backed by a structured `finance.emergencyLoan` slice, a second-draw guard, full/partial repayment, 7/1-day reminders and a default receipt; still missing are a purpose-built draw sheet, an interest-saved repay preview, closed-loan rows and receipts with ledger links, AI-cockpit replay, and catalog, glossary and error copy for the verbs.

## What the prompt asks for

- Distress as the trigger: the loan appears only when cash is short, overdrawn or otherwise distressed, not as a menu item.
- The full price in plain language before drawing: flat charge per 10-day period, annual equivalent and due day.
- The repayment deadline always in front of the player, with one clear `Repay` action.
- Default recorded and shown as a standing effect, never a silent disappearance.
- A second draw blocked on an open loan and a closed loan id never reused.
- Guided Farm: an `Emergency cash` card in the Money desk with cap, price, due day and one `Draw`; Inbox and Deadline wall reminders.
- Manual: `request_emergency_micro` and `repay` with read-only cap, rate and period; `get_insolvency_status` one click away.
- AI cockpit: a Distress monitor with cash, overdraft days, loan balance, due day, the model's draw/repay decisions and the interest lines they produced.
- Screens: emergency card, loan card, draw sheet, repay sheet, default receipt, Deadline wall item, Records > Loans row and empty state.
- Feedback: one interest line per 10 days, an amber `Due soon` chip, one repayment receipt with a `Paid` stamp and a specific default outcome.
- Progression: tutorials for covering a gap, reading the annual equivalent and repaying on time, plus mastery badges.
- Accessibility: annual equivalent beside the period rate at the same size; due date as a date plus a word countdown, never colour alone.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress-triggered `Emergency cash` card | yes | partial | no | `finance-desk.tsx:230-513` renders the card in the Money desk (`office-dialog.tsx:235`); the slice exists only under distress or micro debt (`credit.ts:218-268`, reasons `credit.ts:275-293`); Manual has only the tool (`registry/finance.ts:519-624`) |
| Cap, period rate and annual equivalent before drawing | yes | partial | no | Card rate line `finance-desk.tsx:274-289` and `:305-313` from engine constants `credit.ts:94`, `credit.ts:132-153`; Manual gets the tool description `registry/finance.ts:526-527` and post-draw data `:600-609`, with no read-only terms panel |
| Due day and reminders in front | partial | partial | no | Inbox notices at 7 and 1 days `compliance-night.ts:182-206`; the deadline names `repay_term_loan` `observe-alerts.ts:647-657`; Money desk obligation line `finance-desk.tsx:76-91`, `:1360`; no set-reminder control |
| One `Repay` action | yes | yes | no | `repay_term_loan` tool `registry/finance.ts:625-724`; card button prefills loan id and balance `finance-desk.tsx:407-424`; result fields `registry/finance.ts:699-713` |
| Default recorded with a standing effect shown | partial | partial | no | Default engine `finance.ts:660-700`; receipt `credit.ts:254-266` rendered `finance-desk.tsx:473-508`; a recorded default is terminal (`scoring.ts:1817-1820`, `facade.ts:340-342`), so the prompt's "repay later and recover" is not supported |
| One interest line per 10 days | yes | partial | partial | `accrueEmergencyMicroInterest` posts one line per period `finance.ts:590-607`; journal and history show it generically, with no per-loan grouping |
| Second-draw guard and closed-id reuse guard | yes | yes | partial | Engine guard `finance.ts:757-763`; structured refusal `registry/finance.ts:559-575`; id-reuse loop `finance.ts:768-786` against the repaid stamp `:831-834`; tests `tests/unit/engine/emergency-micro-loan.test.ts:52-95` |
| Draw sheet with `Cover the gap`, cash after and first charge | partial | partial | no | Only the generic `ActionDialog` Review step `action-dialog.tsx:133-152`, `:250-378`; the card prefills the gap `finance-desk.tsx:269-273`; no cash-after or first-charge field appears before confirming |
| Repay sheet with interest saved | partial | partial | no | Repay prefills the full balance `finance-desk.tsx:415-420`; the engine pays accrued charge before principal `finance.ts:879-884` and returns both portions `registry/finance.ts:702-711`; no interest-saved figure exists |
| Deadline wall item and `Due soon` chip | partial | partial | no | Chip `finance-desk.tsx:349-364`; the global deadline list still reads "Term Loan Due" `journal-panel.tsx:501-515`; Manual `DeadlineList` `PlayScreen.tsx:989-992`; the calendar marker is a colour dot only `game-ui.tsx:639-643` |
| Records > Loans with open/closed state and ledger links | partial | partial | no | Loans table `finance-desk.tsx:1409-1489`; the row shows Rate 0% because the loan carries `annualInterestBps: 0` (`finance.ts:797`, `finance-plan.ts:169-173`); a repaid loan is removed (`finance.ts:889-906`) leaving only a funds stamp `:918-925`; records skip the ledger `records.ts:17-30` |
| Distress monitor and replay in the AI cockpit | no | no | no | `AIScreen.tsx:806-830` renders only log/timeline text; the slice reaches `TurnContext` (`observe.ts:3975`, `:4034-4045`, `protocol.ts:997-1021`) but no cockpit panel reads it |
| Empty state | yes | n/a | n/a | `finance-desk.tsx:292-295`; asserted in `src/_astro/tests/finance-plan.test.ts:787-789` |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- No purpose-built draw sheet: `Draw` opens the generic specialist form, so there is no `Cover the gap` label, no cash before → after, no first-charge date, and no due-day warning beyond the card (`finance-desk.tsx:318-330`, `action-dialog.tsx:133-152`).
- No curated game-catalog entries for either verb: both surface as specialist actions named "Request Emergency Micro" and "Repay Term Loan" (`action-catalog.ts:1480-1496`), so the card's buttons depend on tool availability rather than a designed flow.
- The panel is always present: a solvent farm gets the empty-state paragraph (`finance-desk.tsx:292-295`) rather than no card, while the prompt asks that a solvent farm see no card.
- The card renders one loan (`finance-desk.tsx:244`) although the slice publishes up to four (`credit.ts:211`, `:229-245`) and the parser keeps four (`finance-plan.ts:839`, `:881-885`); any legacy stacked loan is invisible.
- The card's "Repay by day X" is derived from today + 10 (`finance-desk.tsx:267-268`) while the real due day is set at draw time (`finance.ts:764-767`); drawing later silently moves the deadline.
- No interest-saved preview and no `Paid` stamp: full repayment closes the loan and stamps the funds seam (`finance.ts:918-925`), but the UI never shows the stamp, and a maturity-settled loan is removed without one (`finance.ts:702-729`).
- Closed loans have no row: the Loans table reads live records (`finance-desk.tsx:1409-1489`), a repaid loan leaves `termLoans` (`finance.ts:889-906`), and records skip the ledger (`records.ts:17-30`), so no open/closed state or ledger link exists.
- Trust risk: the same loan shows "about 292% a year" on the card (`finance-desk.tsx:274-289`) and "0%" in the Loans Rate column (`finance-plan.ts:169-173`, `finance.ts:797`).
- Raw distress codes are title-cased into the card (`finance-desk.tsx:302`), so a player reads "Negative Cash" or "At Credit Limit" instead of a sentence.
- No copy for the new codes: `NOT_ELIGIBLE`, `OPEN_EMERGENCY_LOAN`, `ALREADY_CLOSED`, `UNKNOWN_LOAN`, `MICRO_LOAN_CROSS_YEAR` and `EMERGENCY_LOAN_DUE` all fall through to the humanized-code fallback (`language.ts:174-184`); only `PRECONDITION_FAILED` has related text (`language.ts:36-37`).
- No glossary entries for `principal`, `accrued`, `solvency` or `annual equivalent` (`glossary.ts` has none), although the card uses all four words.
- No set-reminder control; reminders are fixed engine notices (`compliance-night.ts:182-206`).
- The default receipt is read-only in practice: a recorded default is terminal (`scoring.ts:1817-1820`, `facade.ts:340-342`) and the card says "repay on the due day, not after it" (`finance-desk.tsx:501-506`); only repaying before the due-day Night pass avoids it, while partial repayment of an open loan is supported (`finance.ts:872-886`, test `:120-132`).
- The AI cockpit cannot replay a draw, charge or repayment by loan id; the slice is published but never rendered (`observe.ts:3975`, `AIScreen.tsx:806-830`).

## Proposed UX

- **Draw sheet** (replacing the generic form for `request_emergency_micro`): amount input with a `Cover the gap` shortcut showing the signed gap, `Cash before → after`, `First charge: day X ($Y)`, `Due: day Z`, the annual equivalent beside the period rate, and one warning line; confirm restates the settled numbers.
- **Loan card** refinements: keep the principal/accrued/balance grid (`finance-desk.tsx:372-390`), add the actual due date beside the countdown, and label the next charge with both date and amount.
- **Repay sheet:** principal, accrued charge, total, cash after, `Interest saved versus carrying to maturity`, and a `Partial repay` field; confirm returns a ticket with the interest-then-principal split and a `Paid` stamp at zero.
- **Closed-loan receipt:** a read-only card for repaid and maturity-settled loans with the loan id, paid total, principal/interest portions, the day it closed and a ledger link.
- **Loans table:** one row per draw with open/closed state, annual equivalent (not 0%), due day and a link to its ledger lines; closed rows open the receipt.
- **Default receipt:** show standing before → after, the credit-rating band, the remaining debt and the exact recovery window ("repay before the day-X Night pass"); if the engine keeps the terminal gate, say the run ends instead of implying recovery.
- **Reminders:** a `Set reminder` control on the loan card writing an Inbox notice N days before due, and a Deadline wall item that says `Emergency loan due · in 2d · $X` with `Open loan`.
- **Manual:** a read-only terms panel above the tool form (cap, 8% per 10 days, about 292% a year, period days) plus `get_insolvency_status` in a side panel (`registry/finance.ts:1770-1772`).
- **AI cockpit:** a Distress monitor panel fed by `finance.emergencyLoan` with cash, distress reason, each loan's due and next charge, and the draw/charge/repay ledger lines grouped by loan id.
- **Copy:** plain-language distress sentences, `explainCode` entries for every new code, and glossary tooltips for principal, accrued, solvency and annual equivalent.

## Data and server needs

- The slice already publishes cap, period rate/days, annual equivalent, distress reason, up to four loans and the default receipt (`credit.ts:210-268`); `protocol.ts:997-1021` types it and `observe.ts:4034-4045` attaches it to `finance`.
- Rename or document `periodRatePct`: the engine sends the fraction `0.08` (`credit.ts:248`) while the parser multiplies values ≤ 1 by 100 (`finance-plan.ts:876-880`); the field name implies percent.
- Project closed loans: keep a bounded repaid-loan list (id, closed day, paid, principal/interest portions, settled by maturity or voluntarily) instead of only the `term_loan_repaid:<id>` funds stamp (`finance.ts:831-834`).
- Expose ledger links per loan id so the Loans row and receipt can open the charge/repay lines; records currently skip the ledger (`records.ts:17-30`).
- Add a repay quote (dry run) returning interest saved and post-repay cash so the sheet shows a settled estimate, not a UI guess.
- Add curated catalog actions `emergency-draw`, `emergency-repay` and `insolvency-status` with property keys and suggested values (`action-catalog.ts:1417-1497`), plus glossary and language entries.
- For the cockpit, publish a per-loan event grouping (draw, period charge, repay, default) in the run transcript instead of raw log lines.

## Accessibility

- The card pairs the period rate and annual equivalent in one line at one size (`finance-desk.tsx:274-289`); keep them in one label so a screen reader never hears "8%" alone.
- Due day uses a number plus words (`due in 6d`, `3d overdue`) and text badges, not colour alone (`finance-desk.tsx:349-370`, `:391-404`); the calendar dot (`game-ui.tsx:639-643`) remains the one colour-only encoding.
- Keyboard path card → action dialog → Review → confirm works through the focus trap, which restores focus to the invoking control (`use-focus-trap.ts:11-45`, `action-dialog.tsx:64`).
- Money values use `money()` separators; the raw lender standing (`finance-desk.tsx:491-495`) needs a unit or band.
- No animation gates the card state change, so reduced motion is already satisfied; `View terms` is a plain disclosure (`finance-desk.tsx:425-472`).

## Player mental model and learnability

- **Prerequisites:** the student knows cash can go negative and that borrowing must be repaid.
- **Likely misconception:** a 10-day charge is a 10-day interest rate; the card says the charge repeats every 10 days and shows about 292% a year (`finance-desk.tsx:274-289`, `:314-317`).
- **First success:** cover a small scripted gap, read the annual equivalent, and repay on time.
- **Teaching order:** the distress trigger, the draw and its price, the 10-day charge lines, the due day, then repayment or default.
- **Safe practice:** a tutorial overdraft of a few hundred dollars with the first draw tiny and the repay already funded; today no emergency tutorial scenario or mastery badge exists (`achievements.ts` has no loan entry).

## Usability risks

- **Stacking a second draw** - prevention: the engine refuses with the open balance and due day (`registry/finance.ts:559-575`) and the card replaces Draw with the loan card (`finance-desk.tsx:347-433`); recovery: the refusal names `repay_term_loan`.
- **Missing the due day** - prevention: 7/1-day Inbox notices (`compliance-night.ts:182-206`), the Money desk obligation and the `Due soon` chip (`finance-desk.tsx:349-364`); recovery: the default receipt explains the standing hit, but the run is terminal after the Night pass (`scoring.ts:1817-1820`).
- **Repaying twice** - prevention: a closed id returns `ALREADY_CLOSED` with the paid amount (`registry/finance.ts:653-668`); recovery: there is no linked closed receipt yet.
- **Trust risk: reading 8% as cheap or 0% as free** - prevention: the annual equivalent beside the period rate; recovery: `View terms`; the Loans table's 0% rate (`finance-plan.ts:169-173`) actively undermines this and should be fixed.

## Emotional experience and pacing

- **Before:** cash pressure and relief that a lifeline is visible; the card is calm and serious, not celebratory (`finance-desk.tsx:291-346`).
- **During:** sober calculation of the 10-day charge and the due day; the decision surface stays quiet (juice level 1).
- **After:** relief when the loan closes; responsibility, not shame, when defaulted - the receipt is factual (`finance-desk.tsx:473-508`).
- **Peak and ending:** covering the gap is the peak; the missing `Paid` stamp is the absent ending, so the loop currently ends without closure.

## Juice and feedback moments

- **Draw** (level 2): the card becomes a loan card and cash settles; reduced motion: instant; sound: none.
- **First charge** (level 1): one interest line posts with the next charge date; reduced motion: same; sound: none.
- **Repay** (level 2): the card should close with a `Paid` stamp and the balance settle to zero; reduced motion: instant stamp; sound: none - not implemented.
- **Default** (level 1): the receipt prints the standing penalty in words; reduced motion: same; sound: none (`finance-desk.tsx:473-508`).

## Open questions

- Does the annual equivalent beside the period rate stop students treating a 10-day charge as cheap, or is a dollar example needed?
- Should the card suggest selling an asset before the draw, or only after a failed repayment?
- How should a terminal default be framed so it teaches the cost without reading as punishment?

## Acceptance criteria

- [x] A student can complete the core task without reading JSON or a tool name - the card flow does, though the verbs are still named as tools inside the dialog.
- [ ] Every expensive or irreversible action has a preview and a confirmation - generic dry-run Review exists (`action-dialog.tsx:133-152`), but there is no cash-after/first-charge preview.
- [x] The result is visible in the journal/inbox and can be inspected - notices and ledger lines.
- [x] A student can explain why a 10-day charge is not a 10-day interest rate - the card states the repeat and the annual equivalent.
- [x] The annual equivalent and the due day are visible before the draw - `finance-desk.tsx:305-313`.
- [x] A solvent farm cannot draw, and a second open loan cannot be stacked - `registry/finance.ts:559-588`.
- [ ] Interest posts once per period, not once per day - engine yes (`finance.ts:590-607`), but no per-loan display proves it.
- [ ] A missed due day produces a specific, recoverable default outcome - the receipt is specific, recovery is not; the run is terminal.
- [ ] The AI cockpit can replay the draw, charges and repayment.

## Core dependencies (out of scope)

- Caps, period rate, period length and distress eligibility are engine-owned (`credit.ts:94-153`, `:275-293`).
- The charge schedule, due-day settlement and default are engine-owned (`finance.ts:571-732`).
- Whether a default stays terminal is an engine/scoring policy (`scoring.ts:1817-1820`); the UI cannot promise recovery the engine forbids.
- The annual equivalent is already published by the engine (`credit.ts:142-153`); the UI must never compute it.
- A repay quote for interest saved needs an engine dry-run value, not a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - No purpose-built draw sheet: `Draw` opens the generic specialist form, so there is no `Cover the gap` label, no cash before → after, no first-charge date, and no due-day warning beyond the card (`finance-desk.tsx:318-330`, `action-dialog.tsx:133-152`). - still open
  - No curated game-catalog entries for either verb: both surface as specialist actions named "Request Emergency Micro" and "Repay Term Loan" (`action-catalog.ts:1480-1496`), so the card's buttons depend on tool availability rather than a designed flow. - still open
  - The panel is always present: a solvent farm gets the empty-state paragraph (`finance-desk.tsx:292-295`) rather than no card, while the prompt asks that a solvent farm see no card. - still open
  - The card renders one loan (`finance-desk.tsx:244`) although the slice publishes up to four (`credit.ts:211`, `:229-245`) and the parser keeps four (`finance-plan.ts:839`, `:881-885`); any legacy stacked loan is invisible. - still open
  - The card's "Repay by day X" is derived from today + 10 (`finance-desk.tsx:267-268`) while the real due day is set at draw time (`finance.ts:764-767`); drawing later silently moves the deadline. - still open
  - No interest-saved preview and no `Paid` stamp: full repayment closes the loan and stamps the funds seam (`finance.ts:918-925`), but the UI never shows the stamp, and a maturity-settled loan is removed without one (`finance.ts:702-729`). - still open
  - Closed loans have no row: the Loans table reads live records (`finance-desk.tsx:1409-1489`), a repaid loan leaves `termLoans` (`finance.ts:889-906`), and records skip the ledger (`records.ts:17-30`), so no open/closed state or ledger link exists. - still open
  - Trust risk: the same loan shows "about 292% a year" on the card (`finance-desk.tsx:274-289`) and "0%" in the Loans Rate column (`finance-plan.ts:169-173`, `finance.ts:797`). - still open
  - Raw distress codes are title-cased into the card (`finance-desk.tsx:302`), so a player reads "Negative Cash" or "At Credit Limit" instead of a sentence. - still open
  - No copy for the new codes: `NOT_ELIGIBLE`, `OPEN_EMERGENCY_LOAN`, `ALREADY_CLOSED`, `UNKNOWN_LOAN`, `MICRO_LOAN_CROSS_YEAR` and `EMERGENCY_LOAN_DUE` all fall through to the humanized-code fallback (`language.ts:174-184`); only `PRECONDITION_FAILED` has related text (`language.ts:36-37`). - still open
  - No glossary entries for `principal`, `accrued`, `solvency` or `annual equivalent` (`glossary.ts` has none), although the card uses all four words. - still open
  - No set-reminder control; reminders are fixed engine notices (`compliance-night.ts:182-206`). - still open
  - The default receipt is read-only in practice: a recorded default is terminal (`scoring.ts:1817-1820`, `facade.ts:340-342`) and the card says "repay on the due day, not after it" (`finance-desk.tsx:501-506`); only repaying before the due-day Night pass avoids it, while partial repayment of an open loan is supported (`finance.ts:872-886`, test `:120-132`). - still open
  - The AI cockpit cannot replay a draw, charge or repayment by loan id; the slice is published but never rendered (`observe.ts:3975`, `AIScreen.tsx:806-830`). - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the finance desk has lender and lien sections (`finance-desk.tsx:238-322,1174-1180`), but the emergency card was not seen to gain the draw sheet, closed-loan rows, glossary entries or an AI replay; the 292% vs 0% rate inconsistency remains open.
