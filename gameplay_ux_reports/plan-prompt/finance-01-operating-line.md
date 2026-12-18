# Operating line of credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-01-operating-line.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Money desk shows a Credit line gauge with limit, drawn, available and utilisation (`finance-desk.tsx:1176-1216`), a Lender shelf with advance, receipted grain, covenant check day and pledged lots (`finance-desk.tsx:240-352`), a covenant table with threshold, actual, status and days left (`finance-desk.tsx:1950-2013`), an obligations rail with amount, due day and an action (`finance-desk.tsx:1679-1747`), and real draw/repay/refinance tools with dry-run previews and a staying-open receipt (`action-catalog.ts:1392-1412`, `action-dialog.tsx:471-549`, `:1043-1134`). The decisive gaps remain: the rate built from prime and standing is never rendered even though the engine publishes it, there is no next-payment or renewal figure, the covenant status is derived heuristically in the browser, and the draw is a generic cents form with no fee, interest or cash-flow preview. The AI trace has no credit domain.

## What the prompt asks for

- Make the line understandable as a tool: what it is, what it costs, when it must be repaid or renewed.
- Teach that pricing comes from prime plus standing, never from a number the player types.
- Make deadlines, covenants and collateral visible before they bite.
- Show reputation as an asset that changes terms.
- Keep every draw, payment and fee exact and reconcilable.
- Make a missed deadline or covenant breach recoverable, not a dead end.
- Guided Farm: Finance card, "Draw working capital" chore, Inbox notices, deadline rail, journal, cash-tight suggestion.
- Manual: open line, draw, repay, inspect terms, credit dashboard, ledger.
- AI cockpit: trace credit decision inputs, draw, use of funds and repayment.
- Whole-dollar draw field synced to a slider, read-only rate, preview with fee/interest/next payment, a receipt that stays in the dialog, and a horizon guard.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Balance, limit, available, utilisation | yes | yes | no | `Credit line` panel with gauge and four values (`finance-desk.tsx:1176-1216`); KPI (`office-dialog.tsx:340-345`) |
| Rate built from prime + standing, read-only | no | no | no | No `primePct`/`rateBps` string in the frontend; engine publishes them (`finance.ts:1424-1470`) |
| Emergency card does show a rate | yes | yes | no | Period rate + annual equivalent + cap + due days (`finance-desk.tsx:457-472`) |
| Draw with bounded whole-dollar amount | partial | partial | no | "Draw on the operating line" curated action (`action-catalog.ts:1392-1398`); generic cents field (`schema-form.tsx:435-468`) |
| Repay with preview | partial | partial | no | "Repay the operating line" (`action-catalog.ts:1399-1405`); `amountCents` min 1 (`action-fields.ts:978-980`) |
| Renewal / next payment / due day | no | no | no | No renewal figure rendered; obligations show generic due days (`finance-desk.tsx:1715-1721`) |
| Covenant threshold, actual, status, days left | yes | yes | no | Covenant table with derived status (`finance-desk.tsx:1950-2013`, `finance-plan.ts:271-319`) |
| Covenant headroom honesty | partial | partial | no | KPI says "Not published" with the reason (`office-dialog.tsx:346-352`) |
| Collateral and lien gate | yes | yes | no | Borrowing base gauge and table (`finance-desk.tsx:1240-1333`), Lender shelf pledged lots (`:314-348`) |
| Reputation changes terms | no | no | no | No standing score/tier/multiplier surface; only "Counterparty standing" which is a buyer, not the lender (`office-dialog.tsx:353-367`) |
| Exact, reconcilable settlement | partial | partial | no | Ledger/NAV breakdown (`finance-desk.tsx:1432-1469`); receipt lines filtered to settlement keys (`settlement-preview.ts:37-49`) |
| Recoverable breach / missed notice | partial | partial | no | Obligations action button (`finance-desk.tsx:1722-1742`); no cure action on a breach row |
| Specific refusals with a next step | partial | partial | no | Disabled quick actions show reason in `title` (`finance-desk.tsx:1756-1768`); codes explained (`journal-panel.ts:540`) |
| AI replay of the credit decision | no | no | partial | Borrow/repay/refinance fall to `other` in `domainOfTool` (`decision-trace.ts:5-20`, `:94-103`) |
| Receipt stays open and numbers are labelled | partial | partial | no | `ReceiptStage` with `ToolReceipt` and "Engine-settled amounts" (`action-dialog.tsx:1043-1134`) |

## Gaps

- **The rate is invisible.** `get_credit_status` publishes `primePct`, `rateBps`, `lenderStandingScore`, `lenderStandingFactor` and `operatingLine.rolloverDay` (`finance.ts:1424-1470`), but no frontend file references those keys. The emergency card, by contrast, shows its period rate and annual equivalent (`finance-desk.tsx:457-472`), which makes the omission conspicuous.
- **No renewal or next payment.** The obligations rail prints a due day and amount when published (`finance-desk.tsx:1715-1721`), but there is no line naming the operating line's renewal day or the amount due on it, and the `Nearest deadline` HUD chip prints the raw `enablingTool` (`GameScreen.tsx:874-875`).
- **The draw is a generic form.** `borrow_operating_line` has no curated field override; the schema form renders a number input with `aria-label={name}` (`schema-form.tsx:435-468`) and `NumberControl` only adds a slider when the span is ≤ 1000 (`action-inputs.tsx:785-798`). There is no whole-dollar default, no "cover the gap" quick value, and no fee or interest preview.
- **Covenant status is guessed in the browser.** `covenantStatus` infers pass/watch/breach from threshold, actual and regex direction hints (`finance-plan.ts:271-319`), and the table caption admits "Status is derived from the reported test and direction unless the record states one" (`finance-desk.tsx:1956-1959`). A client badge can disagree with the engine's own check.
- **No cure path.** A covenant row shows a badge and days left but no pay-down or substitute-collateral action (`finance-desk.tsx:1980-2007`).
- **No reputation panel.** Score, tier and multiplier are nowhere shown; the only "standing" KPI is a buyer's (`office-dialog.tsx:353-367`).
- **Raw tool names and codes on player surfaces.** Obligations print `enablingTool` as a monospace token (`finance-desk.tsx:1722-1727`), the journal shows `entry.tool` raw (`journal-panel.tsx:533`) and receipts show engine `code` (`game-ui.tsx:564-568`), even though `toolLabel` exists (`tool-labels.ts:66-68`).
- **No balance history.** The Finance card asks for balance over the season, but the desk renders a calendar strip (`finance-desk.tsx:1775-1789`), not a balance trend.
- **No AI credit domain.** `borrow_operating_line`, `repay_operating_line` and `refinance_loan` fall to `other` (`decision-trace.ts:94-103`), so the cockpit cannot show decision inputs or use of funds.

## Proposed UX

- **Finance card (extend `FinanceDesk`):** drawn / limit with the existing gauge (`finance-desk.tsx:1181-1185`), available credit, the all-in rate with its build (`8.0% prime + 2.5% spread · standing B`), next payment estimate, renewal day with days left, and covenant chips. Reuse the `Credit line` panel rather than adding a desk.
- **Terms drawer:** prime, spread by rating, standing score and multiplier, fees, renewal day and the collateral behind the limit. Print "not published" — never 0% — when the engine withholds a rate (`office-dialog.tsx:346-352` is the house pattern).
- **Draw sheet (reuse `ActionDialog`):** a whole-dollar field synced to a slider with max = available credit, quick values "Cover the gap", "Half", "All", fee and interest to next payment, cash before → after, days to renewal, and a confirm button reading `Draw $12,000` rather than the generic `Do it` (`action-dialog.tsx:481`). Show the horizon guard when the draw would settle after the run ends.
- **Repay sheet:** amount, principal vs interest, cash after, interest saved and `Repay in full`; `amountCents` already has a minimum (`action-fields.ts:978-980`).
- **Covenant row:** threshold, actual, engine status, days left and a `Cure` action that opens pay-down or collateral substitution; replace the client heuristic with the engine result.
- **Renewal beat:** amber at 7 days, red at 1, each with the amount due and one action; the obligations rail already has an action button (`finance-desk.tsx:1729-1742`).
- **Mode labels:** a manual draw `Human`, an AI-planned draw `AI-assisted`, a replay `AI` (`PlayScreen.tsx:485`).
- **Never:** a rate field, a raw tool name as the only label, or a toast-only receipt.

## Data and server needs

- Project the operating-line rate build onto the turn context: prime, spread, all-in bps, standing score and multiplier. `get_credit_status` already computes them (`finance.ts:1424-1470`); the frontend simply does not consume them.
- Put the renewal day, persisted line limit and next-payment amount in the finance desk slice. `get_credit_status` returns `operatingLine.rolloverDay` (`finance.ts:1460`), but `FinanceView` carries only four amounts (`protocol.ts:1135-1140`).
- Return draw/repay preview details: fee, interest to next payment, cash before/after, available after, days to renewal and consent outcome. The current preview only reports changed sections and a state digest (`action-dialog.tsx:530-549`).
- Surface engine covenant results instead of re-deriving status in the client (`finance-plan.ts:271-319`).
- Add a `credit` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed credit section to the run report.
- Privacy: game lenders only; no personal data. Provider keys/seeds are redacted separately (`redact.ts:25-45`, `observation.ts:255-278`).

## Accessibility

- Keyboard: amount field, slider, confirm, repay and the covenant table reachable in order; focus returns to the line card after a dialog.
- Rate and balance have text summaries; the gauge is not the only encoding. Deadline status is icon + word (`sale-gate-banner.tsx:23-38`).
- Units: `$`, `%`, days. Numbers right-aligned and tabular; cents fields show a money line (`schema-form.tsx:464-466`).
- Reduced motion on charts; the chart collapses to its text summary at 360 px.
- 360 px: the amount slider, rate build and covenant table stack in one column with a 44 px thumb (`action-inputs.tsx:737-740`), no horizontal overflow, axe serious/critical clean.
- Accessible names match visible content; use `actionLabelForTool` (`tool-labels.ts:71-86`) instead of raw `name` attributes (`schema-form.tsx:394-395`).

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and interest at a basic level and that a lender sets terms.
- **Likely misconception:** the rate is something the player enters. It is read-only and built from prime plus standing; the UI must never offer a rate field.
- **First success:** inspect terms, draw a small amount, see the cash arrive and read the next payment.
- **Teaching order:** what the line is → rate from prime and standing → draw and repay → covenant and renewal → reputation.
- **Safe practice:** a small draw with a visible repayment button; the terms drawer explains each field in plain language, and the dry-run confirms before cash moves.

## Usability risks

- **Fractional or accidental large draw** - prevention: whole-dollar steps, a typed field and a confirm restating the amount; recovery: repay immediately with the fee shown.
- **Covenant breach discovered at the check day** - prevention: engine status, days left and an early Inbox notice on the card; recovery: a `Cure` action opens pay-down or substitution.
- **Trust risk: a missing rate read as 0%** - prevention: print "not published" and hide the build line rather than showing a blank or zero (`office-dialog.tsx:346-352`); recovery: the terms drawer names the lender source.
- **Disabled option with an invisible reason** - prevention: `Draw` says why beside it (limit reached, covenant hold, settles after the run ends) instead of only in `title` (`finance-desk.tsx:1762`); recovery: each reason links to repay, reduce the amount or a shorter term.
- **Mistaking available credit for profit** - prevention: balance, limit and NAV side by side with interest cost (`finance-desk.tsx:1432-1469`); recovery: the ledger reconciles every draw.
- **A missed notice buried in the Inbox** - prevention: deadline rail with amber/red word and amount; recovery: pay now from the notice.

## Emotional experience and pacing

- **Before:** necessity and a little anxiety about cash.
- **During:** relief as cash arrives, then the weight of the balance.
- **After:** competence when a payment or renewal is handled; honesty when standing worsens.
- **Peak and ending:** renewal day is the peak; the season-end balance and interest line are the ending. No celebration for borrowing.

## Juice and feedback moments

- **Draw confirm** (level 2): cash number rises, balance bar extends and the next-payment line updates; reduced motion: final values with a highlight; sound: neutral paper-and-coin tone, opt-in.
- **Covenant warning** (level 2): tracker chip turns amber with a one-line cause; reduced motion: static chip; sound: one low knock, opt-in.
- **Reputation change** (level 2): tier badge and multiplier move beside the rate; reduced motion: static badge; sound: none.

## Open questions

- How soon should a first-season student meet covenants versus just the draw/repay loop?
- Is the emergency micro-loan a safety net or a trap, and does that change how the line is framed? The card currently treats it as a distress option (`finance-desk.tsx:475-477`).
- Should the lender be a character or an institution? The framing changes the emotion.

## Acceptance criteria

- [ ] A student can open, draw, repay and read the cost without JSON or a tool name.
- [ ] Terms are read-only and derived from prime and standing; no rate field exists.
- [ ] The draw preview shows rate, fee, next payment, cash before → after and the deadline before commitment.
- [ ] Covenants, collateral and the check day are visible before a breach; status comes from the engine.
- [ ] A missed deadline or breach is recoverable and remembered; reputation visibly changes terms.
- [ ] A lien blocks a sale with an explanation; every cash movement posts exactly once.
- [ ] No raw tool name, JSON or lender id appears on the draw, covenant or ledger surface.
- [ ] Whole dollars, max = available credit, `$`/`%`/days units, smallest useful default.
- [ ] The receipt stays in the dialog with amount, rate used, new balance, new available and next payment.
- [ ] The AI cockpit can replay the credit decision and draw.
- [ ] At 360 px no horizontal overflow, 44 px targets, axe serious/critical clean, chart text equivalent.
- [ ] A test names the read-only rate and the whole-dollar validation.

## Core dependencies (out of scope)

- Credit pricing, standing factors and covenant evaluation live in the engine (`finance.ts:1424-1470`; `lender.ts` covenant checks). The UI must show the engine's status, not re-derive it.
- Entity-specific seed evidence for interest is thin; reconcile against the ledger rather than assuming.
- Refinancing duplicate-id protection is a shared core guard.
- A pre-commit draw/repay preview with fee and interest is an engine endpoint dependency; the current preview only yields changed sections and a state digest (`action-dialog.tsx:530-549`).
