# Emergency microloan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-10-emergency-microloan.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Money desk's `Emergency credit` panel is the strongest distress-gated finance surface in the current tree: it publishes cap, period rate with the engine's annual equivalent at the same size, a due-day estimate, `Draw`, `View solvency status`, a full `Loan` head (principal, accrued charge, balance, due day, next charge day, `Repay`, `View terms`) and a default receipt (`src/_astro/src/components/game/finance-desk.tsx:415-696`; terms projection `src/_astro/src/game/finance-plan.ts:824-920`). What blocks full support is the interaction layer: `request_emergency_micro` opens the generic action dialog where the prefilled dollar amount collapses into `More options`, the `Repay` and draw flows have no cash-after / first-charge / interest-saved deal lines (`src/_astro/src/game/action-summary.ts:201-228`, `:466-483`), the due day is a client-side `day + periodDays` estimate presented as fact (`finance-desk.tsx:450-451`), there is no player-set reminder, no closed-loan receipt, and the AI cockpit exposes only a raw log stream (`src/_astro/src/components/ai/log-panel.tsx:239`, `:111`).

## What the prompt asks for

- Distress is the trigger: the offer appears only when cash is short or a loan is open; a solvent farm sees no card.
- Full price in plain language: flat charge per 10-day period, annual equivalent at the same size, and the due day, all before a draw.
- Keep the deadline in front of the player: countdown, one `Repay`, an Inbox reminder and a Deadline-wall item.
- Record and explain default: standing effect, remaining debt, recovery path - never a silent disappearance.
- No second draw stacks on an open loan; a closed loan id is never reused.
- Guided Farm: `Emergency cash` card then `Loan` card; reminders in Inbox and on the Deadline wall.
- Manual: `More tools -> Finance` with `request_emergency_micro`, `repay`, `get_insolvency_status` and read-only terms.
- AI cockpit: a `Distress monitor` with cash, overdraft days, balance, due day, the model's draw/repay decisions and interest lines.
- Draw sheet: bounded amount defaulting to the gap, `Cover the gap`, cash before/after, first charge, due day, repeat warning.
- Repay sheet: principal, accrued charge, total, cash after, interest saved, cash-source picker.
- In-dialog receipts for draw and repay, `Records > Loans` with open/closed state, empty state, and specific failure messages.
- Accessibility: annual equivalent beside the period rate, due date as words, keyboard path with focus return, currency units, glossary for principal/accrued/solvency, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress-gated card | yes | partial | no | `finance-desk.tsx:475-478`, `:481-529`; `get_insolvency_status` `:435-437` |
| Period rate + annual equivalent together | yes | partial | no | `finance-desk.tsx:457-472`, `:589`; `finance-plan.ts:876-882` |
| Cap and due day before draw | partial | partial | no | cap `finance-desk.tsx:488-492`; due `day + periodDays` `:450-451` |
| One `Repay` with preview | partial | partial | no | `finance-desk.tsx:591-607`; no deal lines `action-summary.ts:201-228` |
| One charge line per period | partial | partial | no | next charge day only `finance-desk.tsx:581-587` |
| Near-due reminder + `Due soon` | partial | no | no | `Due soon` badge `:533-547`; generic deadline list `evidence-lists.tsx:484-525` |
| Default receipt with standing | partial | partial | no | `finance-desk.tsx:656-691`; `finance-plan.ts:833-839` |
| No second draw / no reused id | partial | partial | partial | one open loan shown `:427`; language codes `language.ts:747`, `:776`; no player-visible guard copy |
| Records > Loans open/closed | no | partial | no | loan rows from records `finance-plan.ts:178`; no closed-loan projection |
| Draw amount bounded/defaulted in dollars | partial | partial | no | cents prefill `finance-desk.tsx:453-456`; collapsed `More options` `action-dialog.tsx:637-646` |
| In-dialog draw/repay receipt | partial | partial | no | generic `ReceiptStage` `action-dialog.tsx:1043-1060`; 12-row cap `outcome-banner.tsx:174`, `:226` |
| AI distress monitor | no | no | no | only tool-tagged log lines `log-panel.tsx:111`, `:239`; `AIScreen.tsx:432` |
| Glossary for loan terms | partial | partial | no | `glossary.ts` has no principal/accrued/solvency entry; `language.ts:1064-1079` explains codes only |

## Gaps

- **The pre-draw amount is invisible in the normal path.** The card passes a cents prefill (`finance-desk.tsx:453-456`) but `request_emergency_micro` is a tool action whose optional amount lands in the collapsed `More options` disclosure (`action-dialog.tsx:637-646`), beside a `More arguments` search that prints raw keys (`action-dialog.tsx:672-722`). The required-first layout (`action-dialog.tsx:628-635`) can leave the whole form empty.
- **No tailored deal preview for draw or repay.** `actionSummaryLines` special-cases only `order-input`, `buy-livestock`, `buy-machine`, `sell`, `refuel`, `irrigate` (`action-summary.ts:466-483`), and `CASH_SIGNS` covers `borrow`/`repay`/`pay-payroll`/`deposit-margin` by action id (`action-summary.ts:201-206`); these actions open as `tool:*`, so cash-after, first charge and interest-saved are absent.
- **The due day is a client estimate labelled as fact.** `drawDueDay = day + (credit.periodDays ?? 10)` (`finance-desk.tsx:450-451`) is not marked "estimate", while `finance-plan.ts:876-882` deliberately leaves the annual equivalent engine-owned.
- **Next-charge amount is unpublished to the card.** The projection exposes `nextChargeDay` only (`finance-plan.ts:818-819`, rendered `finance-desk.tsx:581-587`); the player cannot see how much the next charge is.
- **No closed-loan receipt.** Repayment removes the loan from the open list (`finance-plan.ts:883-887`) and the panel renders only open loans (`finance-desk.tsx:427`); `Records > Loans` is not implemented for this feature.
- **Receipt truncation.** `OutcomeBanner` caps detail rows at 12 (`outcome-banner.tsx:174`, `:226`), so charge and due-day lines that arrive after twelve earlier keys are silently dropped.
- **No player-set reminder.** The only reminders are generic deadline rows (`evidence-lists.tsx:484-525`) and the fixed HUD pin; there is no `Set reminder` control on the card.
- **Raw reason text.** The distress reason is `titleCase(...)` of an engine code (`finance-desk.tsx:485`), not a sentence naming the cause and next step, despite `explainCode` existing (`language.ts:1064-1079`).
- **AI cockpit has no distress panel.** The observation already carries the finance slice, but the cockpit is a log stream with tools in brackets (`log-panel.tsx:111`, `:239`); `AIScreen.tsx:697` only tells the operator to watch for tool errors.

## Proposed UX

- **Emergency credit card** stays in the Money desk as a three-head state machine: `Cash short` (draw), `Loan` (repay), `Paid`/`Defaulted` (receipt). Keep the calm serious tone and the existing empty state (`finance-desk.tsx:475-478`).
- **Distress header** becomes one sentence built from published state - "Cash is -$800; the operating line is fully drawn" - with the reason code behind a `?` disclosure using `explainCode` (`language.ts:1064-1079`).
- **Rate block** keeps both figures at one size (`finance-desk.tsx:457-472`) and adds a dollar example ("$1,000 owes $80 after 10 days") so the repeat is concrete; label the period charge as a charge, not a rate.
- **Draw sheet** for `request_emergency_micro`: amount in dollars with a `Cover the gap ($800)` chip, `Cash before -> after`, `First charge: day X`, `Due: day Z (estimate)`, the repeat warning, and a confirm that restates `Draw $1,200`. Reuse the action dialog's Details -> Review wizard (`action-dialog.tsx:471-505`).
- **Loan card** keeps the principal/accrued/balance grid (`finance-desk.tsx:555-588`) and adds the published next-charge amount, absolute due date plus countdown, and `Set reminder` (3/1/0 days) writing an Inbox item.
- **Repay sheet**: principal, accrued charge, total, cash after, `Interest saved by repaying now`, `Partial repay`, and a cash-source picker when more than one account exists.
- **Shortfall and guard paths**: `NOT_ELIGIBLE`, `OPEN_EMERGENCY_LOAN`, `ALREADY_CLOSED`, `MICRO_LOAN_CROSS_YEAR` become plain sentences with a next action (`language.ts:747`, `:776`, `:392`); a second draw replaces `Draw` with the existing loan card rather than another form.
- **Closed-loan receipt** on the card with a `Paid` stamp, principal/charge split and a read-only `Records > Loans` row; default receipt keeps the standing before -> after but states honestly whether the run is terminal.
- **AI cockpit**: a `Distress monitor` card fed by the finance desk slice with each loan's due/next charge/balance and grouped draw/charge/repay calls, at level 0-1, no celebration.

## Data and server needs

- Publish the next-charge amount and a per-loan principal/charge split in the emergency slice (`finance-plan.ts:811-839`); mark the client due-day figure as an estimate or publish the authoritative due day.
- Add a repayment quote (dry run) returning interest saved, cash after and a partial option, rather than only the raw tool result.
- Project closed loans (id, closed day, paid, principal/interest split, closed by repay or maturity) instead of relying on the open-loans array (`finance-plan.ts:883-887`).
- Surface the structured refusal payloads with an enabling action id so the card can show `View solvency status` as the next step.
- Provide a player-set reminder channel through the existing Inbox/deadline pipeline; keep the loan id as a disclosure, never the headline.
- Redaction: the loan id is acceptable in a disclosure; visible copy uses "emergency loan" and dollars.

## Accessibility

- The paired rate line already shares one accessible block (`finance-desk.tsx:457-472`); wrap it in one name so a screen reader never hears the 8% alone.
- Due day pairs a number with `countdownLabel` (`finance-desk.tsx:232-236`, `:551`); add the absolute day/year so it is not only relative.
- `Badge` states are text, not colour only (`finance-desk.tsx:533-547`); keep it that way for `Due soon`/`Default recorded`.
- Keyboard path card -> sheet -> Review -> confirm uses the action dialog's discard guard (`action-dialog.tsx:446-463`) and focus return; the amount input must be labelled `Amount (dollars)`, not the cents key printed in `More arguments` (`action-dialog.tsx:721-722`).
- Reduced motion: the card changes state without animation today; any `Paid` stamp or count-up must be skippable and end on the settled value (`src/_astro/src/game/juice.ts:11-16`).
- At 360 px the three-column dl becomes one column (`finance-desk.tsx:555-588` already uses `grid-cols-2 sm:grid-cols-3`); keep 44 px stepper/confirm targets and axe clean with the draw sheet open.

## Player mental model and learnability

- **Prerequisites:** cash can go negative, a loan must be repaid, and a charge is a price per period.
- **Likely misconception:** a 10-day charge is a 10-day interest rate. The card states the repeat and shows the annual equivalent (`finance-desk.tsx:457-472`) but without a dollar example the number stays abstract.
- **First success:** cover a small scripted gap, read the annual equivalent, and repay before the due day with a receipt.
- **Teaching order:** distress trigger, draw and price, 10-day charge, due day, repayment or default.
- **Safe practice:** a tutorial overdraft with a tiny draw and funded repayment; no emergency-loan tutorial exists in `tutorial.ts`, so this is a new teaching scenario.

## Usability risks

- **Stacking a second draw** - prevention: the open-loan head replaces `Draw` (`finance-desk.tsx:530-693`); recovery: a plain "You already have an emergency loan" names balance and due day.
- **Missing the due day** - prevention: countdown, `Due soon` badge and the generic deadline list (`evidence-lists.tsx:484-525`); recovery: the default receipt explains the standing hit (`finance-desk.tsx:656-691`).
- **Repaying twice** - prevention: closed ids return a plain refusal (`language.ts:392`); recovery: link the read-only receipt instead of leaving the player with a toast.
- **Trust risk - 8% read as cheap or a missing cap read as $0** - prevention: annual equivalent plus dollar example; `NOT_REPORTED` is already used for missing figures (`finance-desk.tsx:460-468`); recovery: `View terms` repeats the schedule.
- **Disabled `Draw` with no visible reason** - prevention: the button carries `drawAction?.reason` as its title (`finance-desk.tsx:505`) but it is hover-only; recovery: print the reason on the card face.
- **Trapped draw sheet** - prevention: Escape with discard guard (`action-dialog.tsx:446-463`); recovery: the typed amount survives as a draft.

## Emotional experience and pacing

- **Before:** cash pressure and relief that a lifeline is visible; the panel is calm and serious (`finance-desk.tsx:474-529`).
- **During:** sober arithmetic on the repeating charge and the due day; decision surfaces stay at juice level 1 (`juice.ts:11-16`).
- **After:** relief when the loan closes with a receipt; responsibility, not shame, when defaulted.
- **Peak and ending:** covering the gap is the peak; the `Paid` stamp is the ending - currently missing, so the loop closes without closure.

## Juice and feedback moments

- **Draw** (level 2): the card crossfades into the loan head and cash settles once; reduced motion: instant swap; sound: none.
- **First charge** (level 1): one interest line posts and the next-charge chip advances; reduced motion: same; sound: none.
- **Repay** (level 2): balance counts to zero and a `Paid` stamp lands; reduced motion: instant stamp; sound: none.
- **Default** (level 1): the receipt prints standing and rating in words; reduced motion: same; sound: none, never a buzzer.

## Open questions

- Does the annual equivalent beside the period rate stop students treating a 10-day charge as cheap, or is the dollar example required?
- Should the card suggest selling grain before the draw, or only after a failed repayment?
- How recoverable should a default feel when the receipt itself says the run is terminal (`finance-desk.tsx:686-688`)?

## Acceptance criteria

- [ ] A student can draw and repay without reading a tool name, JSON or an id on the surface.
- [ ] Every expensive action has a preview and confirmation with cash before -> after.
- [ ] Draw, charge and default each appear in the journal/inbox and are inspectable.
- [ ] A student can explain why a 10-day charge is not a 10-day interest rate.
- [ ] Annual equivalent, period charge, due day and cash after are all on the Review step.
- [ ] A solvent farm cannot draw and a second open loan cannot be stacked.
- [ ] The next charge amount and date are shown, not only the day.
- [ ] A missed due day produces one specific, recoverable default receipt.
- [ ] The AI cockpit can replay draw, charges and repayment from the finance slice.
- [ ] The amount is bounded, defaulted to the gap and labelled in dollars on the visible form.
- [ ] Draw and repay end in an in-dialog receipt naming the loan id in a disclosure.
- [ ] A missing rate, cap or balance reads `Not reported`, never `$0`.
- [ ] At 360 px the card and sheet do not overflow and axe is clean with the sheet open.
- [ ] A test would fail if a second draw appeared on an open loan or a missing cap rendered as zero.

## Core dependencies (out of scope)

- Caps, period rate, period length, distress eligibility, unique loan ids and the second-draw guard are engine rules; the UI can only publish them (`finance-plan.ts:824-839`).
- The 10-day charge schedule and due-day settlement are engine/Night behaviour.
- The annual-equivalent figure must stay engine-published so the client never recomputes a misleading number (`finance-plan.ts:829-830`).
- Default and standing effects come from reputation/scoring state; whether a default is recoverable is an engine decision.
- A repayment quote with interest saved needs a server dry run the current schema form does not expose.
