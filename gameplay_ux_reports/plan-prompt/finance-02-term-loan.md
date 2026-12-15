# Term loan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-02-term-loan.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - loan records render in a Loans table with principal, rate, due day and remaining balance, and the desk pairs them with collateral, covenant and borrowing-base panels plus working repay and refinance tools that carry a real fee, rate step-up and duplicate guard; but there is no offer dialog, no amortisation schedule anywhere in the product, no payment-split receipt on screen, no "Finance this" option in the shop, and no refinance comparison with break-even.

## What the prompt asks for

- The loan legible: principal, rate, term, payment schedule, fees, collateral.
- Pricing from prime plus standing, never a caller-supplied rate.
- Collateral and the lien gate concrete: what is pledged, what cannot be sold, what happens at default.
- Covenants and the day-306 check visible before they bite.
- Refinancing understandable, including costs and guards.
- Every cash movement exact and reconcilable.
- Guided Farm: a Finance card, "Finance this" on big purchases, Inbox notices, a deadline rail, journal.
- Manual: issue, refinance, repay, inspect, credit dashboard, ledger, collateral list.
- AI cockpit: a trace of underwriting, issue, payments and refinance.
- An offer with principal, rate, APR, term, total interest, monthly payment, fees and collateral; an amortisation table; a refinance sheet with old versus new and break-even.
- A receipt in the dialog and a horizon guard.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Loan visible with principal, rate, due day, remaining | partial | partial | no | Loans table `finance-desk.tsx:1795-1875`; record fields `finance-state.ts:31-43`; rate parsed from `annualInterestBps` (`finance-plan.ts:169-173`, `:192-204`) |
| Rate built from prime and standing, read-only | no | partial | no | Prime 8.0%, spreads A/B/C (`credit.ts:87-91`, `:916`); published by `get_credit_status` (`finance.ts:1416-1466`) but not rendered |
| Offer dialog with APR, total interest, payment | no | no | no | `request_credit` is a specialist fallback form (`action-catalog.ts:2674-2695`); no offer view exists in `_astro` |
| Amortisation schedule | no | no | no | No amortisation code or table anywhere in `src/farmbench` or `src/_astro`; `TermLoanState` stores a balance, rate and due date only (`finance-state.ts:31-43`) |
| Payment with a principal/interest split | partial | partial | no | `repay_term_loan` returns the split (`finance.ts:690-705`); the receipt keeps only numeric cents details, at most four (`action-dialog.tsx:905-910`) |
| Refinance with fees and break-even | partial | partial | no | Curated `Refinance a loan` (`action-catalog.ts:1402-1408`); 1% fee, +100 bps, one year later (`finance.ts:735`, `lender.ts:32-35`); no old-vs-new sheet |
| Duplicate refinance guard | yes | yes | no | `finance.ts:756-770` refuses a refi of a refi or a second replacement |
| Collateral and lien gate | yes | yes | no | Collateral panel `finance-desk.tsx:1877-1952`; lender shelf `:239-351`; release/payoff actions `action-catalog.ts:1370-1387` |
| Covenants and day-306 check | partial | partial | no | Table with threshold, actual, status, days left (`finance-desk.tsx:1954-2017`); status derived client-side (`finance-plan.ts:276-317`); check day `lender.ts:98` |
| "Finance this" on a big purchase | no | no | no | Shop offers Buy new / Buy used only (`shop-dialog.tsx:396-426`); the engine can finance a machine (`registry/machinery.ts:1068-1095`) |
| Late/default explained and remembered | partial | partial | no | Generic loan codes only (`language.ts:221-225`); no late fee or default card in the desk |
| AI replay of underwriting and payments | no | no | partial | No finance domain in the trace (`decision-trace.ts:5-99`); transcript lists tool names only (`RunDetail.tsx:668-670`) |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **No offer surface.** `request_credit` carries the product, amount, rating and decision (`finance-credit.ts:173-330`), but the dashboard only offers it as a humanised specialist form (`action-catalog.ts:2674-2695`), with no APR, total interest, monthly payment or collateral requirement.
- **No amortisation table.** The engine models a balloon balance (`finance-state.ts:31-43`), and no schedule exists to render; even the per-payment split returned by `repay_term_loan` (`finance.ts:690-705`) is not shown.
- **The rate is in the table but not its build.** A bps rate becomes a percent (`finance-plan.ts:169-173`), yet prime, spread and standing are never shown together, so the student cannot learn why the rate is what it is.
- **No "Finance this" path.** The shop's Buy buttons pass only `equipmentId` (`shop-dialog.tsx:396-426`), while `buy_machine` accepts `financed: true` and issues an equipment loan (`registry/machinery.ts:1068-1095`).
- **The refinance sheet is missing.** The tool posts the 1% fee, +100 bps and a one-year extension (`finance.ts:735`, `:775-795`), but the form shows no old vs new payment and no break-even month.
- **Collateral is a table, not a gate in context.** The asset's own sale screen does not say "cannot sell until released"; the block is only visible on the Money tab (`finance-desk.tsx:1877-1952`).
- **Covenant status is heuristic.** The caption says the badge is derived unless the record states one (`finance-desk.tsx:1960-1963`), and the derivation can only guess floor versus ceiling (`finance-plan.ts:298-316`).
- **No cure path.** A covenant row shows status and days left but no pay-down or substitute-collateral action.
- **No late or default receipt.** There is no `Late payment` card with fee and standing effect, and no default card naming the lender's next step.
- **The receipt loses the loan story.** `accept` details such as rate bps, term or loan id are not cents fields, so they never render (`action-dialog.tsx:905-910`).
- **The Inbox leaks tool names.** A payment reads `repay_term_loan` as a badge (`journal-panel.tsx:409`).
- **No ledger link from the loan row.** The table is not joined to the journal posting, so reconciling a payment takes manual search.

## Proposed UX

- **Term loan card**: balance, all-in rate with its build, next due day and countdown, payoff day, collateral chip, covenant chip.
- **Offer dialog**: principal (whole dollars, bounded by the lender min/max), term picker in months, read-only rate and APR, total interest, estimated payment, fees, required collateral and a "compare with the operating line" hint. Accept is disabled with the reason beside it when collateral is short or the horizon would be crossed.
- **Amortisation view**: payment number, date, payment, interest, principal, remaining balance, with a stacked row view at 360 px and a plain-table export.
- **Payment sheet**: scheduled or custom amount, principal vs interest split, cash after, remaining, and a receipt that matches the amortisation row.
- **Refinance sheet**: old payment vs new payment, the fee, the rate step-up, the new due date and the break-even month, with the duplicate guard's refusal in plain words.
- **Collateral panel**: each pledged asset with value, lien state and "cannot sell until released", plus a payoff or substitute action per asset.
- **Primary flow:** see a big purchase -> `Finance this` -> read the offer -> pick collateral -> accept -> read the first payment -> pay on time -> watch the covenant chip -> refinance or pay off -> read the interest total.
- **Mode labels**: a manual payment `Human`; an AI-scheduled payment `AI-assisted`; a replay `AI`.
- **Never**: a rate field, or a payment count-up that ends on a rounded number.

## Data and server needs

- Publish the rate build and standing for each loan (prime, spread, all-in bps), already computed in `get_credit_status` (`finance.ts:1416-1466`).
- Project a payment schedule or at least the term and scheduled payment on `TermLoanState`; neither exists today (`finance-state.ts:31-43`).
- Return offer details from `request_credit`/`get_credit_status`: APR, total interest, payment, fees, processing lag, collateral required and the settlement day (`finance-credit.ts:323`, `:533-548`).
- Return refinance details: fee, new rate, new due date and break-even.
- Surface the day-306 covenant results from the engine (`lender.ts:98`, `:469-520`) rather than re-deriving status in the client.
- Link each loan row to its journal posting and ledger entry; the posting exists in the ledger but is not joined in the desk.
- Add a finance domain and typed loan section to the decision trace and run report.

## Accessibility

- Keyboard: offer dialog, payment table navigation and refinance sheet are reachable in order.
- Numbers are right-aligned and tabular; currency carries commas and units.
- Covenant status is icon plus word.
- Charts have tables; at 360 px the amortisation table becomes stacked labelled rows keeping its caption.
- Reduced motion: balance and interest updates settle instantly.
- Screen-reader table captions; the collateral panel's labels say "cannot sell until released".

## Player mental model and learnability

- **Prerequisites:** the student knows a loan is borrowed money repaid with interest and that big assets can be pledged.
- **Likely misconception:** the rate is negotiable by typing it. Pricing comes from prime plus standing, and every rate field must be read-only with the build shown.
- **First success:** inspect an offer, accept it, make one payment, and find that payment in the amortisation table and the ledger.
- **Teaching order:** the offer and its numbers -> acceptance and cash -> the amortisation table -> covenants and collateral -> refinance.
- **Safe practice:** a small starter loan against a low-value asset lets the first payment and the first covenant check pass without stress.

## Usability risks

- **Selling a pledged asset** - prevention: the collateral panel and the asset's sale screen show the lien and "cannot sell until released"; recovery: the block names the loan and offers pay-down or substitution.
- **Missing a covenant until day 306** - prevention: the covenant tracker shows threshold, actual and days left with an early Inbox notice; recovery: the breach card lists the gap and the cure options.
- **Reading the monthly payment as the total cost** - prevention: the offer shows total interest and APR beside the payment; recovery: the amortisation table totals interest paid.
- **Trust risk: an estimated APR read as the settled rate** - prevention: the offer labels the rate as the lender's quote and lists fees separately; recovery: the amortisation table and ledger are the settled source.

## Emotional experience and pacing

- **Before:** ambition mixed with weight ("this is a long commitment").
- **During:** responsible routine at each payment, with a check when a covenant nears.
- **After:** pride at a lower balance or a clean refinance; clarity at a breach.
- **Peak and ending:** the payoff month is the peak; the interest-paid total and standing are the ending. Remove the feeling that the balance moved without a trace.

## Juice and feedback moments

- **Loan accepted** (level 2): cash credits and the loan card appears with its schedule; reduced motion: instant card; sound: stamp, opt-in.
- **Payment posted** (level 2): the balance and amortisation row update together; reduced motion: instant update; sound: none.
- **Covenant status change** (level 1): the tracker flips to Watch or Breach with text and icon; reduced motion: same; sound: none.
- **Payoff** (level 3): the balance reaches zero and the lien badges clear; reduced motion: final state; sound: none.

## Open questions

- Do students learn the amortisation split better from the table or from one annotated payment?
- Is day 306 far enough ahead to feel fair?
- Should refinance be taught before or after the first payoff?

## Acceptance criteria

- [ ] A student can take a loan, see the schedule and make a payment without JSON or a tool name.
- [ ] Rate and terms are read-only and derived from lender state.
- [ ] Collateral and the lien gate are visible before and after.
- [ ] Covenants and the check day are visible ahead of time.
- [ ] The amortisation table reconciles to the ledger.
- [ ] Refinancing shows fees and break-even.
- [ ] Late and default consequences are explained and remembered.
- [ ] The AI cockpit can replay the underwriting and payments.
- [ ] No raw tool name, JSON or loan/asset id appears on the offer, card or schedule surface.
- [ ] Every number is bounded and unit-labelled ($, %, months), the rate is read-only, and the term picker defaults to the shortest schedule that fits the payment.
- [ ] The offer shows total interest, APR and collateral before acceptance, and the payment posts with an in-dialog receipt matching the schedule row.
- [ ] At 360 px there is no horizontal overflow, axe is serious/critical clean, and covenant status is icon plus word.
- [ ] A test names the pledged-asset sale block and the refinance duplicate guard.

## Core dependencies (out of scope)

- Underwriting, interest accrual and covenant evaluation live in the engine (`credit.ts`, `lender.ts:439-520`).
- The loan model is a balloon with no term or payment schedule (`finance-state.ts:31-43`); a real amortisation table needs engine state, not just UI.
- Collateral valuation is engine-side.
- Per-product pricing evidence is thin; the UI must show quoted terms and reconcile to the ledger, not assume.
