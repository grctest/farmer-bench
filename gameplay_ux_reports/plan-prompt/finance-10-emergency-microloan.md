# Emergency microloan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-10-emergency-microloan.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Money desk already renders a distress-gated `Emergency credit` card with the flat 8%-per-10-days charge beside the engine's ~292% annual equivalent, the cap, a due-day estimate and `Draw`/`Repay`, and the engine refuses a second draw and never reuses an id, but the draw and repay steps remain the generic specialist form (no visible amount, no cash-after or first-charge preview, no interest-saved line), the Inbox reminder is a fixed Night notice, and there is no closed-loan receipt or AI distress monitor.

## What the prompt asks for

- Distress is the trigger, not a menu item: the offer appears only when cash is short or the farm is in default, and a solvent farm sees no card.
- The full price in plain language: flat charge per 10-day period, the annual equivalent at the same size, and the due day, all before a draw.
- The repayment deadline stays in front of the player: countdown, one `Repay`, an Inbox reminder and a Deadline-wall item.
- Default is recorded and explained - standing effect, remaining debt, a recovery path - not silently forgotten.
- No second draw stacks on an open loan; a closed loan id is never reused.
- Guided Farm: `Emergency cash` card (gap, cap, price, due day, one `Draw`), then a `Loan` card; reminders in Inbox and on the deadline wall.
- Manual: `request_emergency_micro`, `repay` and `get_insolvency_status`, with read-only cap, rate and period fields.
- AI cockpit: a `Distress monitor` with cash, overdraft days, loan balance, due day, the model's draw/repay decisions and the interest lines each produced.
- Draw sheet: bounded amount defaulting to the gap, a `Cover the gap` shortcut, cash before/after, first charge, due day and the repeat warning.
- Repay sheet: principal, accrued charge, total, cash after, interest saved, and a cash-source picker.
- Default receipt, `Records > Loans` with open/closed state, an empty state and the listed failure messages; a rejected action changes nothing.
- Accessibility: annual equivalent beside the period rate, due date as a date and words, keyboard path, currency separators, glossary for principal/accrued/solvency, reduced motion, 360 px, axe-clean.

## Current UX support

Legend: yes = the surface does the job today; partial = something adjacent exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress-gated offer | yes | partial | no | The card shows `Cash short`, cash and the raw distress reason (`finance-desk.tsx:481-489`); the gate is state-derived (`credit.ts:275-293`) and the tool returns `NOT_ELIGIBLE` for a solvent farm (`registry/finance.ts:576-588`) |
| Period charge and annual equivalent together | yes | partial | no | One rate line renders both at one size (`finance-desk.tsx:459-474`, `:498`, `:591`); the tool description names `8%`/`292%` but the form shows no values (`registry/finance.ts:526-527`) |
| Cap and due day before the draw | partial | partial | no | Cap is published; the due day is computed in the client as `day + periodDays` (`finance-desk.tsx:452-453`, `:490-497`) while the engine assigns it at draw (`finance.ts:764-767`) |
| One `Repay` with a preview | partial | partial | no | `Repay` prefills the loan id and full balance (`finance-desk.tsx:592-609`); the generic form has no cash-after, interest-saved or partial-repay deal lines (`action-summary.ts:198-225`) |
| One charge line per period | partial | partial | no | The engine accrues once per period (`finance.ts:571-620`); the card shows only the next charge day, with no amount (`finance-desk.tsx:583-589`) |
| Near-due reminder and `Due soon` chip | partial | no | no | Fixed Night notices at 7 and 1 days (`compliance-night.ts:182-215`); `Due soon` badge at 3 days (`finance-desk.tsx:535-548`); no player-set reminder |
| Default receipt with standing effect | partial | partial | no | The receipt shows loan id, remaining debt, lender standing, rating and prose (`finance-desk.tsx:658-693`), but no before/after values and it says the run is terminal (`:686-691`) |
| No second draw, no reused id | yes | yes | partial | Open-loan refusal carries balance and due day (`registry/finance.ts:559-575`); ids skip used sequences (`finance.ts:768-786`); an AI run shows tool names, not the refusal |
| Records > Loans open/closed | partial | partial | no | Portfolio rows are live records (`finance-desk.tsx:1579-1621`); a repaid loan leaves `termLoans` (`finance.ts:887-922`) and records skip the ledger (`records.ts:18-31`) |
| Draw sheet: gap default, cash after, first charge | partial | partial | no | The card passes a hidden prefill (`finance-desk.tsx:454-458`); the amount field is a cents number with a dollar readout (`action-inputs.tsx:537-539`, `:594-596`), but no deal lines are generated (`action-summary.ts:470-487`) |
| AI distress monitor | no | no | no | The slice is in the observation (`credit.ts:218-268`, `observe.ts:4352`) but the cockpit only streams logs (`AIScreen.tsx:792-803`) |

## Gaps

- The pre-draw amount is invisible and uneditable in the normal path: `request_emergency_micro` is an uncovered specialist action (`action-catalog.ts:2674-2705`) and its generated schema declares no required argument, so every field is optional and the prefilled `amountCents` lands in a collapsed `More options`/`More arguments` section (`action-dialog.tsx:186-201`, `:588-597`, `:623-691`).
- No deal preview for the draw or the repay: `actionSummaryLines` only special-cases a handful of chores and `CASH_SIGNS` only matches action ids `borrow`/`repay`, while these open as `tool:*` (`action-summary.ts:198-225`, `:470-487`). The player never sees cash after, the first charge or interest saved before confirming.
- The due day on the card is a client-side estimate presented as fact: `day + periodDays` (`finance-desk.tsx:452-453`) happens to match the engine rule (`finance.ts:764-767`), but it is not labelled an estimate and the cross-year case only adds "next year" (`finance-desk.tsx:496`), while the engine also writes a cross-year notice (`finance.ts:805-820`).
- The first charge amount exists in the draw result (`registry/finance.ts:607-609`) but not in the observation (`credit.ts:193-208`), so the loan card can say the charge repeats but not for how much; the next charge day is shown (`finance-desk.tsx:583-589`).
- The draw receipt truncates the numbers that matter: `OutcomeBanner` renders at most 12 detail rows in insertion order (`outcome-banner.tsx:173`, `:217-227`), so `interestChargedPerPeriodCents` and `dueDay` come after twelve earlier keys (`registry/finance.ts:594-613`).
- There is no closed-loan receipt: repayment deletes the loan from `termLoans` and stamps a funds key (`finance.ts:887-922`), the card only renders open loans (`finance-desk.tsx:429`), and records skip the ledger (`records.ts:18-31`), so a paid loan cannot be reopened.
- Trust risk on the same loan: the card says about 292% a year (`finance-desk.tsx:468-471`) while the Loans table shows a rate near 0% because the micro draw carries `annualInterestBps: 0` (`finance.ts:794-801`) and `loanRows` prices the rate from that field (`finance-plan.ts:169-173`, `:188-204`).
- The default receipt is contradictory: it presents remaining debt and standing as an ongoing state, but `defaultedLoanId` is a bankruptcy reason (`scoring.ts:1818-1820`) and appears in the failure preview (`scoring.ts:1873-1877`); the receipt's own prose admits the run is terminal (`finance-desk.tsx:686-691`).
- The distress reason is raw and title-cased (`NEGATIVE_CASH` becomes "Negative Cash", `finance-desk.tsx:487`) instead of a sentence naming the cause and next step.
- No player-set reminder: the only reminders are Night notices (`compliance-night.ts:182-215`), and there is no control on the card for 3/1/0 days.
- No tailored copy for `NOT_ELIGIBLE`, `OPEN_EMERGENCY_LOAN`, `ALREADY_CLOSED`, `UNKNOWN_LOAN`, `MICRO_LOAN_CROSS_YEAR` or `EMERGENCY_LOAN_DUE`; `language.ts` has no entry, so they fall back to humanised code text.
- No glossary entries for `principal`, `accrued`, `solvency`, `default` or `annual equivalent` (130 entries, none matching; `glossary.ts`), though the card uses all of those words.
- The due deadline only reaches the player inside the 60-day named-deadline horizon (`observe-views.ts:5131-5135`), and the HUD pins just one nearest deadline (`GameScreen.tsx:272-273`, `:861-887`).
- The AI cockpit cannot replay a draw, charge or repayment: the observation carries up to four loans (`credit.ts:210-245`), but the cockpit has no panel for them and the decision trace lives in the run detail view, not the live cockpit (`RunDetail.tsx:580`).

## Proposed UX

- **Emergency credit card** stays in the Money desk but becomes a state machine with three heads: `Cash short` (draw), `Loan` (repay) and `Paid`/`Defaulted` (receipt). Keep the calm, serious tone and the existing empty-state sentence (`finance-desk.tsx:479`).
- **Distress header**: replace the title-cased code with a sentence built from published state, e.g. `Cash is -$800 and the operating line is fully drawn`, keeping the reason code as a small `?` disclosure.
- **Rate block**: two aligned lines, `8% every 10 days` and `≈292% a year`, plus one dollar example (`$1,000 owes $80 after 10 days`) so the period and annual figures are read together (`finance-desk.tsx:459-474`).
- **Draw sheet** for `request_emergency_micro`: an amount field in dollars (not cents), a `Cover the gap ($800)` chip, `Cash before → after`, `First charge: day X · $Y`, `Due: day Z (estimate)` and the repeat warning; the confirm restates `Draw $1,200`.
- **Loan card** keeps the id, principal/accrued/balance grid and countdown, and adds the actual due date, the next charge amount, and a `Set reminder` control (3/1/0 days) that writes an inbox entry.
- **Repay sheet**: principal, accrued charge, total, cash after, `Interest saved by repaying now`, a `Partial repay` amount, and a cash-source picker when more than one account exists.
- **Shortfall path**: when cash is short, the refusal (`registry/finance.ts:677-691`) becomes three buttons - `Sell grain`, `Partial repay`, `Ask for more credit` - instead of only naming the operating line.
- **Closed-loan receipt** on the card with a `Paid` stamp, the interest/principal split and `View ledger lines`; the row stays in `Records > Loans` as read-only.
- **Default receipt** with standing and rating before → after, remaining debt, the settlement window and either a real recovery action or one plain sentence that the run ends.
- **Records > Loans**: one row per draw (open, repaid, defaulted, matured) with due day, balance, annual equivalent and a ledger link.
- **Manual**: a read-only terms strip above the tool form (cap, period rate, annual equivalent, period days, distress reason) and `get_insolvency_status` beside it.
- **AI cockpit**: a Distress monitor card fed by `finance.emergencyLoan` - cash, distress reason, each loan's due/next charge/balance, default receipt - with the draw, charge and repay calls grouped by loan id.

Primary flow: Money desk shows the card only while distressed → the player reads the gap, cap and both rates → `Draw` opens the sheet with the gap visible → Review shows cash after, first charge and due day → confirm posts one cash line and the card flips to `Loan` → the card counts down and shows the next charge → `Repay` opens with the full balance → Review shows interest saved and cash after → confirm stamps `Paid` and leaves a closed row.

## Data and server needs

- Publish the next charge amount and per-loan principal/charge split in the emergency slice (`credit.ts:193-208`); the engine already computes them (`credit.ts:164-177`, `registry/finance.ts:607-609`).
- Add a repayment quote (dry run) returning interest saved, cash after and a partial-repay option, instead of only the raw tool result (`registry/finance.ts:628-723`).
- Project closed loans: a bounded repaid/defaulted list (id, closed day, paid, principal/interest portions, closed by repay or maturity) rather than the bare funds stamp (`finance.ts:832`, `:887-922`).
- Expose ledger links per loan id; records skip the ledger today (`records.ts:18-31`).
- Rename or document `periodRatePct`: the engine sends the fraction `0.08` (`credit.ts:248`) while the parser multiplies values ≤ 1 by 100 (`finance-plan.ts:876-880`), so the name implies percent when it is a fraction.
- Surface the structured `NOT_ELIGIBLE`/`OPEN_EMERGENCY_LOAN` payloads (`registry/finance.ts:559-588`) on the card and give each a `language.ts` sentence.
- Label the client due-day figure as an estimate or publish the next due day from the engine (`finance-desk.tsx:452-453`).
- For the cockpit, carry tool arguments and result codes in the transcript entry, not only tool names.

## Accessibility

- The period rate and annual equivalent already share one line at one size (`finance-desk.tsx:459-474`); wrap them in one accessible name so a screen reader never hears "8%" alone.
- The due day pairs a number with words through `countdownLabel` (`finance-desk.tsx:232-236`); add the absolute day and year so it is not only relative.
- Status badges carry text as well as colour (`finance-desk.tsx:535-548`); the calendar marker dot is the one colour-only encoding and needs a text alternative.
- The keyboard path card → sheet → Review → confirm runs through the office focus trap and the action wizard (`action-dialog.tsx:421-458`); Escape keeps a discard guard (`action-dialog.tsx:215-235`).
- The amount input is a cents number with a dollar hint (`action-inputs.tsx:537-539`, `:594-596`); it must be labelled `Amount (dollars)` or converted, so nobody types 5000 meaning $5,000.
- Reduced motion is already safe: the card changes state without animation (`finance-desk.tsx:415-697`); any added stamp or count-up must be skippable and end on the settled value.

## Player mental model and learnability

- **Prerequisites:** cash can go negative, borrowing must be repaid, and a rate is a price per period.
- **Likely misconception:** a 10-day charge is a 10-day interest rate. The card says it repeats and shows the annual equivalent (`finance-desk.tsx:459-474`, `:499-502`), but without a dollar example the number stays abstract.
- **First success:** cover a small scripted gap, read the annual equivalent, and repay before the due day with a receipt.
- **Teaching order:** the distress trigger, the draw and its price, the 10-day charge lines, the due day, then repayment or default.
- **Safe practice:** a tutorial overdraft of a few hundred dollars with a tiny draw and a funded repayment; no emergency tutorial or mastery badge exists today (`tutorial.ts:97-173`).

## Usability risks

- **Stacking a second draw** - prevention: the card swaps `Draw` for the `Loan` head (`finance-desk.tsx:481-531` vs `:532-655`) and the engine refuses with the balance and due day (`registry/finance.ts:559-575`); recovery: the refusal names `repay_term_loan`.
- **Missing the due day** - prevention: countdown, `Due soon` chip, Night notices and the deadline pin (`finance-desk.tsx:551-555`, `compliance-night.ts:182-215`, `observe-alerts.ts:680-690`); recovery: the default receipt explains the hit, but the run is terminal after it (`scoring.ts:1818-1820`).
- **Repaying twice** - prevention: a closed id returns `ALREADY_CLOSED` with the paid amount (`registry/finance.ts:653-668`); recovery: no closed receipt is linked, so the player cannot verify it.
- **Trust risk: reading 8% as cheap or 0% as free** - prevention: the paired annual equivalent plus a dollar example; recovery: the Loans table's ~0% rate (`finance-plan.ts:169-173`) actively contradicts the card and must be fixed to show the period basis.
- **The draw sheet trapping focus** - prevention: Escape with a discard guard and focus return (`action-dialog.tsx:215-235`); recovery: the typed amount survives as a draft (`GameScreen.tsx:445-475`).

## Emotional experience and pacing

- **Before:** cash pressure, then relief that a lifeline is visible; the card is calm and serious rather than celebratory (`finance-desk.tsx:481-531`).
- **During:** sober arithmetic on the repeating charge and the due day; the decision stays at juice level 1.
- **After:** relief when the loan closes with a receipt; responsibility, not shame, when defaulted.
- **Peak and ending:** covering the gap is the peak; the `Paid` stamp is the ending, and it is missing today, so the loop closes without closure.

## Juice and feedback moments

- **Draw** (level 2): the card crossfades into the `Loan` head and cash settles to the new value; reduced motion: instant swap; sound: none.
- **First charge** (level 1): one interest line posts and the next-charge chip advances; reduced motion: same; sound: none.
- **Repay** (level 2): the balance counts to zero and a `Paid` stamp lands before the card folds to its receipt; reduced motion: instant stamp; sound: none.
- **Default** (level 1): the receipt prints the standing and rating change in words; reduced motion: same; sound: none - deliberately quiet, never a buzzer.

## Open questions

- Does the annual equivalent beside the period rate stop students treating a 10-day charge as cheap, or is a dollar example required?
- Should the card suggest selling grain or an asset before the draw, or only after a failed repayment?
- How recoverable should a defaulted microloan feel when scoring treats the default as terminal?

## Acceptance criteria

- [x] A student can complete the core task without reading JSON - the card flow does, though the dialog still names the verb as a tool.
- [ ] Every expensive or irreversible action has a preview and a confirmation - a generic dry run exists (`action-dialog.tsx:433-458`), but no cash-after, first-charge or interest-saved preview.
- [x] The result is visible in the journal/inbox and inspectable - notices and ledger lines exist.
- [x] A student can explain why a 10-day charge is not a 10-day interest rate - the card states the repeat and the annual equivalent.
- [x] The annual equivalent and the due day are visible before the draw - `finance-desk.tsx:490-498`.
- [x] A solvent farm cannot draw and a second open loan cannot be stacked - `registry/finance.ts:559-588`.
- [ ] Interest posts once per period, not once per day - engine yes (`finance.ts:571-620`), but no per-loan display proves it.
- [ ] A missed due day produces a specific, recoverable default outcome - specific receipt, terminal recovery.
- [ ] The draw amount is bounded to the cap, defaults to the gap, and is labelled in dollars - bounded and defaulted, but the field is hidden and in cents.
- [ ] The period charge, annual equivalent, due day and cash after are on the confirm step, not only behind `View terms`.
- [ ] Draw and repay end in an in-dialog receipt naming the loan id - the receipt exists, but the draw receipt truncates the due day and charge (`outcome-banner.tsx:217-227`).
- [ ] Any missing rate, cap or balance reads `Not published`, never `$0`.
- [ ] The AI cockpit can replay the draw, charges and repayment.

## Core dependencies (out of scope)

- Caps, period rate, period length and distress eligibility are engine-owned (`credit.ts:94`, `:131-135`, `:275-293`).
- The 10-day charge schedule and due-day settlement live in the finance Night pass (`finance.ts:571-620`, `:640-720`).
- The annual-equivalent figure must stay engine-published (`credit.ts:142-153`) so the UI never computes a misleading number.
- Default and standing effects come from scoring and reputation (`scoring.ts:1818-1820`), so a recoverable default is an engine decision.
- Unique loan ids and the second-draw guard are engine rules (`finance.ts:768-786`, `registry/finance.ts:559-575`); the UI can only surface them.
