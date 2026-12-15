# Operating line of credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-01-operating-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk shows the line's limit, drawn balance, available credit and utilisation, the lender shelf, pledged lots, a covenant table and the deadline rail, and draw/repay are real tools with dry-run previews; but no surface shows the rate built from prime and standing, the day-275 renewal, or a next payment, and the draw is a generic cents form with no fee or cash-flow preview and a receipt that drops the numbers.

## What the prompt asks for

- The line understandable as a tool: what it is, what it costs, when it must be repaid or renewed.
- Pricing taught as prime plus standing, never a number the player types.
- Deadlines, covenants and collateral visible before they bite.
- Reputation shown as an asset that changes terms.
- Every draw, payment and fee exact and reconcilable.
- A missed deadline or covenant breach recoverable, not a dead end.
- Guided Farm: a Finance card, a "Draw working capital" chore, Inbox notices, a deadline rail, a suggestion when cash is tight.
- Manual: open, draw, repay, inspect terms, credit dashboard, ledger.
- AI cockpit: a trace of the decision inputs, draw, use of funds and repayment.
- A draw preview with rate, fee, interest and cash-flow effect, a receipt in the dialog, and a confirm button that carries the amount.
- A horizon guard when a draw would settle after the run ends.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Line visible with balance, limit, available and utilisation | yes | yes | no | `Credit line` panel `finance-desk.tsx:1176-1216`; header chip `:1114-1119`; KPI `office-dialog.tsx:331` |
| Rate built from prime and standing, read-only | no | partial | no | Prime 8.0% and spreads A 2.5 / B 4.0 / C 6.0 (`credit.ts:87-91`, `:916`); standing factor `credit.ts:910-913`; published only by `get_credit_status` (`finance.ts:1416-1436`, `:1462-1466`) and not rendered |
| Draw with bounded amount and preview | partial | partial | no | Curated `Draw on the operating line` (`action-catalog.ts:1389-1394`); generic cents field with a money hint (`action-inputs.tsx:537-539`, `:594-596`); no slider past a 1,000 span (`:597-610`) |
| Repay with preview | partial | partial | no | `Repay the operating line` (`action-catalog.ts:1396-1401`); the tool returns requested/paid/outstanding (`finance.ts:500-516`) but the receipt keeps only cents lines |
| Renewal or due day before it bites | no | no | no | `OPERATING_LINE_DUE_DAY = 275` (`lender.ts:44`); the desk shows no due day, and no frontend file mentions 275 |
| Covenants visible before a breach | partial | partial | no | Covenant table with threshold, actual, status, days left (`finance-desk.tsx:1954-2017`); status is derived heuristically (`finance-plan.ts:276-317`) |
| Collateral and lien gate | yes | yes | no | Borrowing base panel (`finance-desk.tsx:1244-1337`); collateral table `:1877-1952`; lender shelf pledged lots `:239-351` |
| Reputation changes terms | partial | partial | no | Standing factor is computed (`credit.ts:910-913`) but no panel shows score, tier or multiplier |
| Exact, reconcilable settlement | partial | partial | no | Ledger and NAV breakdown (`finance-desk.tsx:1436-1469`); draw/repay receipt has no new balance or next payment |
| Recoverable breach or missed deadline | partial | partial | no | Covenant status and days left (`finance-desk.tsx:2008-2010`); no cure action is offered beside a breach row |
| Specific refusals with a next step | partial | partial | no | Engine codes are mapped in `language.ts:222-232`; the disabled button carries a reason in its title only (`finance-desk.tsx:1753-1776`) |
| AI replay of the credit decision | no | no | partial | Finance tools have no trace domain (`decision-trace.ts:5-99`); transcript lists tool names only (`RunDetail.tsx:668-670`) |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **The rate is invisible.** Prime, spread and standing are all computed (`credit.ts:87-91`, `:910-916`), and `get_credit_status` publishes `primePct`, `rateBps`, `lenderStandingScore` and `lenderStandingFactor` (`finance.ts:1416-1466`), but the Money desk shows no rate at all. The emergency card, by contrast, shows its period rate and annual equivalent (`finance-desk.tsx:459-473`).
- **The renewal day is absent.** `OPERATING_LINE_DUE_DAY = 275` (`lender.ts:44`) is never shown; the nearest-deadline chip (`finance-desk.tsx:1124-1126`) only helps if the engine emits a deadline record.
- **The draw is a cents form.** `borrow_operating_line` is a curated action with no suggested amount (`action-catalog.ts:1389-1394`), so the field opens empty; there is no integer-dollar field, no "draw the gap" default and no slider for a realistic draw.
- **No fee or interest preview.** The draw sheet does not show the rate, a fee, interest to the next payment, cash before → after or days to deadline; the dry run only returns the engine envelope.
- **`consent` is hidden.** The tool accepts `consent: true` to request lender consent (`finance.ts:371-373`, `:430-470`), but no control surfaces it or explains when consent is granted.
- **The receipt drops the useful numbers.** The receipt renders at most four numeric `*Cents` details (`action-dialog.tsx:905-910`); rates in bps, consent flags, limits and new balances never appear.
- **Covenant status is guessed client-side.** The table admits it: "Status is derived from the reported test and direction unless the record states one" (`finance-desk.tsx:1960-1963`). A heuristic pass/watch/breach badge can disagree with the engine's own covenant check (`lender.ts:439-520`).
- **No cure path.** A breach row shows a badge and days left but no one-click pay-down or substitute-collateral action; the promised recovery is missing.
- **No reputation panel.** Score, tier and multiplier are nowhere shown, so the player cannot see that on-time payments improved terms.
- **No balance chart.** The Finance card asks for balance over the season; the desk renders a calendar strip (`finance-desk.tsx:1779-1793`) but no line history.
- **The Inbox leaks tool names.** Entries show the raw `entry.tool` badge (`journal-panel.tsx:409`), so a draw reads `borrow_operating_line`.
- **No AI credit domain.** `borrow_operating_line`, `repay_operating_line` and `refinance_loan` fall to `other` (`decision-trace.ts:99-100`), so the cockpit cannot show the decision inputs or use of funds.

## Proposed UX

- **Operating line card**: drawn / limit with a bar, available credit, the all-in rate with its build (`8.0% prime + 2.5% spread · standing B`), next payment estimate, renewal day 275 with days left, and covenant chips (pass / watch / breach).
- **Terms drawer**: prime, spread by rating, standing score and multiplier, fees, renewal day, and the collateral behind the limit.
- **Draw sheet**: a whole-dollar field synced to a slider (max = available credit), quick values `Cover the gap`, `Half`, `All`, fee and interest to next payment, cash before → after, and a confirm button reading `Draw $12,000`.
- **Repay sheet**: amount, principal vs interest, cash after, interest saved, and `Repay in full`.
- **Covenant row**: threshold, actual, status from the engine, days left, and a `Cure` action that opens pay-down or collateral substitution.
- **Renewal beat**: at 7 days the card turns amber, at 1 day red, each with the amount due and one action.
- **Primary flow:** notice tight cash -> open the line -> read rate and renewal -> draw with the gap pre-filled -> see cash arrive -> monitor covenant chips -> repay or renew -> read the interest line.
- **Mode labels**: a manual draw `Human`; an AI-planned draw `AI-assisted`; a replay `AI`.
- **Never**: a rate field. Terms are read-only from the lender.

## Data and server needs

- Publish the operating-line rate build and standing on the turn context: prime, spread, all-in bps, standing score and multiplier. `get_credit_status` already computes them (`finance.ts:1416-1466`).
- Put `OPERATING_LINE_DUE_DAY` (275), the persisted line limit and rollover day in the finance desk slice; `get_credit_status` returns `operatingLine.rolloverDay` (`finance.ts:1446-1452`) but `FinanceDeskView` carries only four amounts (`protocol.ts:1633-1639`).
- Return draw preview details: fee, interest to next payment, cash before/after, available after, days to renewal and the consent outcome.
- Return repay preview details: principal, interest, cash after and outstanding after.
- Surface engine covenant results rather than re-deriving status in the client (`lender.ts:439-520`).
- Add a finance domain to the decision trace and a typed credit section to the run report.

## Accessibility

- Keyboard: amount field, slider, confirm, repay and the covenant table are reachable in order.
- Rate and balance have a text summary; the balance bar is not the only encoding.
- Units: $, %, days.
- Deadline status is icon plus text, never colour alone.
- Reduced motion on any chart; the balance chart collapses to text at 360 px.
- Screen-reader labels on the balance bar and the covenant table; the amount slider has a 44 px thumb and no horizontal scroll.
- The draw dialog's accessible name carries the same amount shown on the confirm button.

## Player mental model and learnability

- **Prerequisites:** the student understands cash, debt and interest at a basic level, and that a lender sets terms.
- **Likely misconception:** the interest rate is something the player enters. The rate is read-only and built from prime plus standing, and the UI must never offer a rate field.
- **First success:** inspect terms, draw a small amount, see the cash arrive, and read the next payment.
- **Teaching order:** what the line is -> rate from prime and standing -> draw and repay -> covenant and renewal -> reputation.
- **Safe practice:** a small draw in practice mode with a visible repay button, while the card explains each term in plain language.

## Usability risks

- **A fractional or accidental large draw** - prevention: whole-dollar steps, a typed field and a confirmation that restates the amount; recovery: repay immediately with the fee shown.
- **Discovering a covenant breach at the check day** - prevention: the covenant chip, days left and an early Inbox notice sit on the card; recovery: a cure action opens pay-down or collateral substitution.
- **Mistaking available credit for profit** - prevention: balance, limit and NAV sit side by side with the interest cost; recovery: the ledger reconciles every draw.
- **Trust risk: a missing rate read as 0%** - prevention: an unpublished rate prints "not published", never 0%, and the build line is hidden rather than blank; recovery: the terms drawer names the source.

## Emotional experience and pacing

- **Before:** necessity and a little anxiety about cash.
- **During:** relief as the cash arrives, then the weight of the balance.
- **After:** competence when a payment or renewal is handled; honesty when standing worsens.
- **Peak and ending:** renewal day is the peak; the season-end balance and interest line are the ending. No celebration for borrowing.

## Juice and feedback moments

- **Draw confirm** (level 2): the cash number rises, the balance bar extends and the next-payment line updates; reduced motion: final values with a highlight; sound: a neutral paper-and-coin tone, opt-in.
- **Covenant warning** (level 2): the tracker chip turns amber with a one-line cause; reduced motion: static chip; sound: one low knock, opt-in.
- **Reputation change** (level 2): the tier badge moves and the rate multiplier updates beside the rate; reduced motion: static badge; sound: none.

## Open questions

- How soon should a first-season student meet covenants, versus just draw and repay?
- Is the emergency micro-loan a safety net or a trap, and does that change how the line is framed?
- Should the lender be a character or an institution? The relationship framing changes the emotion.

## Acceptance criteria

- [ ] A student can draw, repay and read the cost without JSON or a tool name.
- [ ] Terms are read-only and derived from prime and standing.
- [ ] The draw preview shows rate, fee, next payment, cash before → after and the renewal day.
- [ ] Covenants, collateral and the check day are visible before a breach.
- [ ] A missed deadline or breach is recoverable and remembered.
- [ ] Reputation visibly changes terms.
- [ ] A lien blocks a sale with an explanation.
- [ ] Every cash movement posts exactly once.
- [ ] The AI cockpit can replay the credit decision and draw.
- [ ] No raw tool name, JSON or lender id appears on the draw, covenant or ledger surface.
- [ ] Every number is bounded (whole dollars, max = available), unit-labelled ($, %, days) and defaulted to the smallest useful draw.
- [ ] The receipt stays in the dialog with amount, rate used, new balance, new available and next payment.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and the chart has a text equivalent.
- [ ] A test names the read-only rate and the whole-dollar validation.

## Core dependencies (out of scope)

- Credit pricing, standing factors and covenant evaluation live in the engine (`credit.ts:87-91`, `lender.ts:439-520`).
- Entity-specific seed evidence for interest is still thin; the UI must reconcile against the ledger, not assume.
- Refinancing duplicate-id protection is shared with term loans and is a core guard (`finance.ts:756-770`).
