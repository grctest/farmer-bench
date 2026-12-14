# Operating line of credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-01-operating-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk now shows a credit-line panel, covenant and collateral tables, obligations and deadline badges, and draw/repay are quick actions with dry-run previews, but the rate build, standing, next payment, emergency cap and a draw-cost preview are still missing, so the line reads as a number, not a relationship.

## What the prompt asks for

- The line as a tool: what it is, what it costs, when it must be repaid or renewed.
- Pricing from prime plus standing, never from a number the player types.
- Deadlines, covenants and collateral visible before they bite.
- Reputation as an asset that changes terms.
- Every draw, payment and fee exact and reconcilable.
- A missed deadline or covenant breach recoverable, not a dead end.
- Finance card with balance, limit, available credit, rate, next payment, days to deadline, covenant status and a balance chart.
- Credit dashboard with prime (8.0%), standing tier, the rate build, collateral list and the $5,000 emergency micro cap.
- Draw dialog with integer dollars, fee preview, interest preview and cash-flow effect.
- Covenant tracker with threshold, current value, pass/watch/breach and check day 306.
- Reputation panel and inbox notices.
- AI-cockpit trace of the credit decision inputs, draw, use of funds and repayment.
- Accessibility: keyboard amount and confirm, text+chart rate summary, units, icon+text deadline, reduced motion, screen-reader labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Line card: balance, limit, available, utilisation | yes | yes | no | "Credit line" panel with a derived utilisation gauge and four figures (`finance-desk.tsx:538-578`); `creditLine` reads a record or falls back to `finance.operatingLineCents` (`finance-plan.ts:212-236`, `finance-desk.tsx:286-295`) |
| Current rate and next payment | no | no | no | `FinanceView` carries only cash, debt, operating line and NAV (`protocol.ts:629-634`); no rate or payment is projected |
| Rate build from prime + standing, read-only | no | no | no | Prime is an engine constant (`credit.ts:783`) and standing is a term factor (`credit.ts:777-780`); neither reaches the UI, and no rate field is ever rendered |
| Draw dialog with fee/interest/cash-flow preview | partial | partial | no | `borrow_operating_line` is a quick action (`finance-desk.tsx:1047-1070`); the finance domain is dry-runnable (`registry.ts:218-230`) but the draw returns no rate or fee (`registry/finance.ts:452-469`) |
| Covenant tracker before breach | partial | partial | no | Covenants table with threshold, actual, derived status and days left (`finance-desk.tsx:1248-1311`, `finance-plan.ts:320-355`), but the record must carry the check day and `nextCovenantCheckDay` is not projected |
| Collateral list | yes | yes | no | Collateral table with value, lien and ratio gauge (`finance-desk.tsx:1172-1246`); borrowing base panel (`finance-desk.tsx:581-674`) |
| Reputation panel | no | no | no | `reputation` is in `SKIP_KEYS`, so it is not even in Records (`sessions/records.ts:17-27`) |
| Days to deadline and deadline urgency | partial | partial | no | Obligations panel sorts deadlines and badges ≤7 days (`finance-desk.tsx:1020-1045`); deadline rail in Play (`PlayScreen.tsx` `DeadlineList`) |
| Emergency micro up to $5,000 with cap shown | partial | partial | no | `request_emergency_micro` exists (`registry/finance.ts:517`) with a $500,000 cap (`credit.ts:94`), but the cap and the distress gate are not shown anywhere |
| Repay / renew | partial | partial | no | `repay_operating_line` (`registry/finance.ts:476`); renewal is another credit request, with no status card |
| Ledger reconciliation of draws/payments/fees | no | partial | no | NAV breakdown and selected-record receipt (`finance-desk.tsx:773-806`, `960-1018`); no line-specific ledger with a running balance |
| Balance-over-season chart | no | no | no | Only gauges; no sparkline or history series |
| AI trace of decision, draw, use and repayment | no | no | no | Trace groups tool calls by round and domain (`decision-trace.ts:166-241`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No rate anywhere: the line has a lender-set rate built from prime and standing (`credit.ts:769-783`) but the desk shows only limit, drawn and utilisation (`finance-desk.tsx:538-578`).
- Standing is invisible by construction: `records.ts:17-27` skips `reputation`, so the asset that changes terms cannot be inspected, let alone connected to the rate.
- The draw is blind: the confirmation shows the generic form, and the tool's result carries only `amountCents`, `consentRequested`, `consentGranted` and `limitCents` (`registry/finance.ts:452-469`). No fee, interest or next payment.
- The draw silently marks the `no_new_debt` covenant unless lender consent is granted (`registry/finance.ts:414-450`); a player can trigger a covenant consequence from a form that never mentions it.
- There is no next payment or line deadline on the line card; obligations are generic deadlines (`finance-desk.tsx:1020-1045`).
- Covenant status is derived from whatever fields the record happens to carry (`finance-plan.ts:276-355`); the published thresholds and the day-306 check (`lender.ts:89-98`) are not guaranteed to appear, and the 7-day cure window (`lender.ts:98-102`) is never explained.
- The emergency micro-loan is a raw tool entry with a cap (`credit.ts:94`) and a distress gate (`credit.ts:138-142`) that the player cannot see before opening it.
- No line ledger: draws, payments and fees cannot be reconciled to a running balance in one place.
- The balance chart in the prompt has no data source in `FinanceView` (`protocol.ts:629-634`).

## Proposed UX

- **Operating line card** at the top of the Money desk: `Balance $12,000 of $25,000 · available $13,000`, rate `9.2%`, `Next payment $1,120 on day 214`, `12 days to renewal`, a covenant chip (`ok` / `watch` / `breach`) and a small season sparkline with a text summary.
- **Terms drawer (read-only)**: `Prime 8.0% + spread 1.0% × standing 1.02 = 9.2%`, the standing tier (`Good · multiplier 0.98`), fees and deadlines, with a one-line plain explanation: "The lender sets the rate; you cannot type it."
- **Draw dialog**: integer-dollar field with step buttons, available credit, `Fee $0 · interest to next payment $84`, cash before/after and days of runway, and a covenant line: `This draw counts as new debt under the no_new_debt covenant unless lender consent is granted`. Confirm restates the amount.
- **Covenant tracker**: each covenant with threshold, current value, status and `Check day 306 · cure window 7 days`, plus a plain sentence for a breach.
- **Reputation panel**: `Lender standing · Good · rate multiplier 0.98`, with a short "what moves it" line.
- **Emergency card**: `Emergency micro-loan · up to $5,000 · 8% per 10 days`, disabled with a reason unless distressed.
- **Ledger tab** filtered to line draws, payments and interest, with a running balance that ties to `Balance`.
- **Primary flow:** notice a cash need → open the line card → read the rate build → draw a small amount → see the preview → confirm → read the receipt → repay before the deadline.
- **Mode labels:** terms explained by the accountant read `Human + advisor`; the draw and repayment read `Human`; the cockpit replay reads `AI`.

## Data and server needs

- Extend `FinanceView` (`protocol.ts:629-634`) with line limit, drawn, available, rate, spread, standing tier and multiplier, next payment day/amount, renewal day, covenant thresholds/values, check day and emergency cap.
- Stop skipping `reputation` in the player-facing records projection or add a dedicated view (`sessions/records.ts:17-27`); keep hidden scoring internals out.
- Add structured `details` to the draw result: amount, rate, fee, next payment and covenant consequence (`registry/finance.ts:452-469`).
- Return the rate build and next payment from the draw preview so the dialog is not guessing; the dry run already isolates state (`tools/dry-run.ts:28-60`).
- Keep lender terms authoritative and read-only; reject caller-supplied rate/rating args and echo them in `ignoredArgs` (`registry/finance-credit.ts:238-252`).
- Project the emergency cap, period rate and distress reason (`credit.ts:94-142`) into the tool metadata.

## Accessibility

- Keyboard: amount field with arrow steps, confirm dialog, repayment; focus trapped in the dialog and restored on close.
- Rate and balance have a text summary beside any chart; units $, %, days.
- Deadline status is icon plus text (`12d · due`, `overdue 2d`), never colour alone.
- Covenant table has a caption and header cells; the sparkline has an accessible table equivalent.
- Reduced motion: the draw number updates without a count-up, or the count-up is skippable.

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and interest at a basic level, and that a lender sets terms.
- **Likely misconception:** the interest rate is something the player enters, or available credit is profit. The rate is read-only from prime plus standing, and every draw adds debt.
- **First success:** inspect the terms, draw a small amount, see the cash arrive and read the next payment.
- **Teaching order:** what the line is → the rate build → draw and repay → covenant and deadline → standing.
- **Safe practice:** a small draw in practice mode with the repay button visible and the credit terms explained in plain language.

## Usability risks

- **Fractional or accidental large draw** - prevention: whole-dollar steps, typed amount and a confirmation that restates it; recovery: repay immediately with the fee shown.
- **Covenant breach discovered at the check day** - prevention: the tracker shows threshold, value and days left on the card; recovery: the breach card lists the gap and a one-click cure path.
- **Missed payment buried in the inbox** - prevention: the deadline rail and line card show amber ≤7 / red ≤1 with the amount; recovery: pay from the notice.
- **Trust risk: mistaking available credit for profit** - prevention: balance, limit and NAV sit together with the interest cost, and the rate is labelled as the lender's settled term; recovery: the ledger reconciles every draw.

## Emotional experience and pacing

- **Before:** necessity and a little anxiety about cash.
- **During:** relief as the cash arrives, then the weight of the balance.
- **After:** competence when a payment or renewal is handled; honesty when standing worsens.
- **Peak and ending:** renewal day is the peak; the season-end balance and interest line are the ending. No celebration for borrowing.

## Juice and feedback moments

- **Draw confirm** (level 2, Guided Farm): the cash number rises, the balance bar extends and the next-payment line updates; reduced motion: final values with a highlight; sound: a neutral paper-and-coin tone, opt-in.
- **Covenant warning** (level 1, decision surface): the tracker chip turns amber with a one-line cause; reduced motion: static chip; sound: one low knock, opt-in.
- **Standing change** (level 1, Guided Farm): the tier badge moves and the multiplier updates beside the rate; reduced motion: static badge; sound: none.

## Open questions

- How soon should a first-season student meet covenants, versus just draw and repay?
- Is the emergency micro-loan a safety net or a trap? The answer changes how it is framed.
- Should the lender be a character or an institution? The relationship framing changes the emotion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can open, draw, repay and read the cost without JSON.
- [ ] Terms are read-only and derived from prime and standing.
- [ ] The draw preview shows rate, fee, next payment and deadline.
- [ ] Covenants, collateral and check day are visible before a breach.
- [ ] A missed deadline or breach is recoverable and remembered.
- [ ] Standing visibly changes terms.
- [ ] Every cash movement posts exactly once and reconciles to the ledger.
- [ ] The draw preview is labelled an estimate; posted interest and fees are settled.

## Core dependencies (out of scope)

- Credit pricing, standing factors and covenant evaluation live in the engine (`credit.ts:769-783`, `lender.ts:470-529`).
- Entity-specific seed evidence for interest is still thin; the UI reconciles against the ledger rather than assuming.
- Refinancing duplicate-id protection is shared with term loans and is a core guard.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - No rate anywhere: the line has a lender-set rate built from prime and standing (`credit.ts:769-783`) but the desk shows only limit, drawn and utilisation (`finance-desk.tsx:538-578`). - _likely addressed - verify_ (wave: "lender/tax cards")
  - Standing is invisible by construction: `records.ts:17-27` skips `reputation`, so the asset that changes terms cannot be inspected, let alone connected to the rate. - still open
  - The draw is blind: the confirmation shows the generic form, and the tool's result carries only `amountCents`, `consentRequested`, `consentGranted` and `limitCents` (`registry/finance.ts:452-469`). No fee, interest or next payment. - still open
  - The draw silently marks the `no_new_debt` covenant unless lender consent is granted (`registry/finance.ts:414-450`); a player can trigger a covenant consequence from a form that never mentions it. - _likely addressed - verify_ (wave: "lender/tax cards")
  - There is no next payment or line deadline on the line card; obligations are generic deadlines (`finance-desk.tsx:1020-1045`). - still open
  - Covenant status is derived from whatever fields the record happens to carry (`finance-plan.ts:276-355`); the published thresholds and the day-306 check (`lender.ts:89-98`) are not guaranteed to appear, and the 7-day cure window (`lender.ts:98-102`) is never explained. - _likely addressed - verify_ (wave: "lender/tax cards")
  - The emergency micro-loan is a raw tool entry with a cap (`credit.ts:94`) and a distress gate (`credit.ts:138-142`) that the player cannot see before opening it. - still open
  - No line ledger: draws, payments and fees cannot be reconciled to a running balance in one place. - still open
  - The balance chart in the prompt has no data source in `FinanceView` (`protocol.ts:629-634`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
