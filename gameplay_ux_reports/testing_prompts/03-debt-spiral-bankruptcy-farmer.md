# Credit, covenants and the insolvency edge - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Money desk already shows credit line, lender shelf, emergency credit, covenants, collateral and a reconciled Night ticket, and the Home cash strip labels payables and runway as estimates, but there is no payable-wall timeline, no credit decision card, no covenant remedy, no distress itemization and no terminal screen that matches the refusal.

## What the prompt asks for

- A denied loan says why (rating, collateral, covenant, capacity) and what would change it, with the FSA fallback and the emergency micro-credit cap shown.
- Covenant headroom, the trigger line, the remedy and the cost of breach are visible before a draw, not after.
- A pledged asset shows its lien, the borrowing base it supports, and why it cannot be sold without release.
- Overdraft interest and emergency-loan interest are separated and shown as a running cost, not buried in a total.
- Upcoming obligations and a projected cash flow show the shortfall day before it arrives, with the basis of every estimate labelled.
- Penalties and interest post exactly once per Night pass in the documented order, and the settlement ticket shows them.
- The same bankruptcy reason appears in the dispatcher refusal, the snapshot and the score, at the documented threshold.
- If the player repays, the covenant clears and the run continues.
- A draw or repayment keeps a receipt in the dialog: cash before/after, debt before/after, daily interest and covenant headroom change.

## Current UX support

Legend: yes = the mode has a player-facing surface with the evidence behind it; partial = some of it exists; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Headroom strip (cash, next due, covenant, runway) | partial | partial | no | Home cash strip with payables estimate, overdue and runway (`src/_astro/src/components/game/farm-desk.tsx:207-265`); Money chips (`finance-desk.tsx:981-993`) |
| Payable wall timeline | partial | partial | no | Obligations list with amount/due/action (`finance-desk.tsx:1544-1612`); calendar strip (`:1640-1654`) |
| Cash-flow forecast with assumptions | partial | partial | no | Engine `CashFlowView` (`protocol.ts:3830-3836`); only payables/runway shown, no curve or assumption list |
| Credit decision card | no | partial | no | `get_credit_status` tool returns rating/product/amount/next check (`src/farmbench/tools/registry/finance.ts:1254-1360`); no desk card |
| Covenant detail and remedy | partial | partial | no | Table of metric/threshold/actual/status/days (`finance-desk.tsx:1815-1878`); no remedy or breach cost |
| Collateral, lien and release path | partial | partial | no | Collateral table (`finance-desk.tsx:1738-1813`); pledged lots with payoff (`:237-346`); borrowing base (`:1104-1198`) |
| Distress itemized by interest type | partial | partial | no | Emergency credit rate and cap (`finance-desk.tsx:413-697`); no overdraft days/interest split |
| Night posts once, reconciled | partial | partial | no | Settlement desk ticket and reconciliation (`settlement-desk.tsx:277-278`, `:550-595`); `ticket-reconcile.ts:40` |
| Terminal reason consistent everywhere | partial | partial | no | Solvency KPI (`office-dialog.tsx:313-326`), ledger reason (`integrity-desk.tsx:582-590`), score terminal (`season-recap.ts:162-180`) |
| Insolvency explanation screen | partial | partial | no | `get_insolvency_status` returns liquidation order, recovery, discharge, remaining debt (`finance.ts:1770-1815`); no screen renders it |
| Repayment clears a covenant visibly | partial | partial | no | Covenant status derives from the reported test (`finance-plan.ts:40-47`, `:269`); no cleared-state receipt |

## Gaps

- The payable wall is a list, not a wall. `finance-desk.tsx:1544-1612` sorts obligations by severity and shows a due badge, but no timeline, no overdue pinning at the top and no grouping by source (payroll, term loan, tax, lease, insurance).
- Runway exists but the Money desk never shows it. `context.cashFlow.runwayDays` is rendered only in the Home cash strip (`farm-desk.tsx:249-258`) and as a one-line advisory in the Integrity drawer (`integrity-desk.tsx:1027-1032`).
- No forecast curve or assumption list. `project_cash_flow` computes a projected balance and shortfall (`finance.ts:1189-1250`) but the desk shows only the payables number; the "payables only, receivables not modeled" basis is not on screen.
- No credit decision card. `get_credit_status` returns the rating, product, amount, next covenant check day and ignored arguments (`finance.ts:1254-1360`), yet the desk shows only a lender shelf and a gauge.
- Covenants lack the remedy and the cost of breach. `CovenantRow` carries metric, threshold, actual, status and days left (`finance-plan.ts:40-47`); there is no remedy text, no cost, and the breach state does not offer the action that would cure it.
- Distress is not itemized. The emergency card shows a period rate and annual equivalent (`finance-desk.tsx:460-470`, `:628-640`), while overdraft distress is only an engine event (`src/farmbench/engine/credit.ts:707-778`); no surface separates the two interests.
- The terminal outcome has no dedicated screen. The solvency KPI reads the bankruptcy reason, but the liquidation order, recovery, discharge and remaining debt that `get_insolvency_status` returns are never rendered; the Settlement desk says priority is not reported until an insolvency event exists (`settlement-desk.tsx:635`).
- The draw dialog has no deal block. The action dialog previews the tool on a copy (`action-dialog.tsx:467-505`) but does not show cash before/after, the new debt balance, the covenant effect or the runway delta as one comparison.
- NAV has no basis label on the Money desk even though `navBasis` exists on the run list (`protocol.ts:168`), so "NAV is resale value" is an unguarded misread.

## Proposed UX

Keep one Money desk and reorder it around a single question - "can I pay what is due?" - with progressive disclosure rather than more panels.

- **Headroom strip (always visible):** cash, next due, covenant state (ok / watch / breach), runway in days. Each figure carries a source label: settled, estimate, or not published. This merges the Home cash strip and the Money chips, and reuses `CashFlowView`.
- **Payable wall (primary panel):** a horizontal 30-day timeline of obligations grouped by source, overdue items pinned first, each row a button that opens the owning action. Selecting a day filters the list below. An "Open forecast" disclosure sits under it.
- **Forecast disclosure:** the projected balance curve with the first negative day marked, the assumptions listed in plain words ("payables only; no receivables; no new borrowing"), and a chip that says estimate. The shortfall day links to the wall.
- **Credit decision card:** product, amount, rating signals with values, the decision, and the one change that would flip a denial ("repay $X or pledge an eligible asset"), each as a button. The emergency cap and FSA fallback appear here when relevant.
- **Covenant detail drawer:** metric, trigger, current value, headroom, remedy action and its cost. A breach row is amber and offers "pay down" or "renegotiate" with a preview.
- **Collateral list:** asset, lien, secured debt, release condition, and a "Release" button when the debt is gone; a blocked sale row links here.
- **Distress row:** overdraft days, interest accrued by type, emergency-loan count against the cap, and the daily carrying cost, in one compact block.
- **Terminal card:** when `get_insolvency_status` says insolvent, one calm screen: the reason in plain words, liquidation priority, recovered, discharged, remaining debt, and "view the season report". It offers Escape, a close button and a report link.
- **Draw/repay dialog deal block:** cash before -> after, new debt, interest per day, covenant headroom change, runway delta, each labelled settled or estimate; the receipt repeats the same figures.
- **Empty state:** "No debt yet. The lender desk opens when you take your first loan."

## Data and server needs

- Project `get_upcoming_obligations` rows into the desk view with source, due day, amount and enabling action (`finance.ts:1123-1188`); today only `context.deadlines` reaches the UI.
- Project `project_cash_flow`'s projected balance, shortfall and basis (`finance.ts:1189-1250`) into `TurnContext`, ideally as a small daily series so a curve can be drawn without client math.
- Expose `get_credit_status` and `get_insolvency_status` outputs on the desk projection (or as first-class drawer reads), including rating signals, denial reason, liquidation order and discharge.
- Add per-type distress fields: overdraft days, overdraft interest, emergency interest, and the running daily cost; the engine already computes overdraft distress (`credit.ts:707-778`).
- Add covenant remedy text and cost to the covenant projection; the record today carries only the test inputs.
- Publish the NAV valuation basis on the finance view, not only the run list (`protocol.ts:168`).
- Keep the Night ticket's posted once-only rows and the reconcile check as the single source for penalties; the receipt links to the ticket id rather than restating amounts.

## Accessibility

- Keyboard path through the wall (each obligation a focusable row), the forecast disclosure, and the credit card; Escape closes the credit dialog with a discard guard only when an amount was typed, and focus returns to the Lender button.
- Status is icon + text + colour: ok, watch, breach, terminal; never a coloured chip alone.
- Currency in tabular figures with cents where they post; percentages carry their basis; estimates are visually distinct from settled values and labelled in words.
- Reduced motion: no shaking ledger rows; a breach highlights once with text. The terminal screen appears statically with its summary.
- At 360 px the headroom strip wraps into labelled rows, the wall scrolls vertically only, and the draw dialog's amount field and confirm are reachable without horizontal overflow.
- Axe must be clean on the Money desk and the terminal card.

## Player mental model and learnability

- **Prerequisites:** a loan has principal, interest and a due date; cash is not the same as profit.
- **Likely misconception:** more borrowing is more money. The correction: the desk shows the interest and covenant cost of each draw beside the cash it adds.
- **First success:** read the payable wall, see the shortfall day, and repay or renegotiate before it arrives.
- **Teaching order:** payable wall -> forecast -> operating line -> covenant -> collateral -> distress/emergency -> terminal path.
- **Safe practice:** Practice mode with a small line; every draw is previewed and every repayment is reversible advice, not a trap.

## Usability risks

- **NAV is read as resale value** - prevention: the NAV basis is labelled and the buckets listed; recovery: the liquidation view is shown separately.
- **A lien block is mistaken for a bug** - prevention: the blocked card names the lien, the debt and the release action; recovery: one click to the release form.
- **An estimate is mistaken for a posted number** - prevention: the forecast is styled differently and labelled; recovery: the settlement ticket reconciles to the ledger.
- **Emergency debt is read as cheap** - prevention: the daily interest cost is shown, not just the principal; recovery: the distress row shows the total cost so far.
- **A missing covenant value reads as zero headroom** - prevention: an unpublished metric shows "not published" with its source; recovery: the covenant links to the ticket once it posts.
- **The terminal dialog traps the player** - prevention: Escape, a close button and "view the season report" are always present; recovery: focus returns to the Money desk.

## Emotional experience and pacing

- **Before:** alertness, a little pressure.
- **During:** deliberate care while reading a covenant or a forecast, with the honest temptation of one more draw.
- **After:** relief when a repayment clears the breach, or resolve after a terminal ticket that explained itself.
- **Peak and ending:** the peak is surviving a due date that looked fatal; the ending is either a cleared season or an honest insolvency screen that teaches rather than punishes. Remove shame from the terminal screen - it should read as information.

## Juice and feedback moments

- **Payment posts** (level 2): the cash and debt rows settle together and the delta reads once; reduced motion: final values; sound: one soft ledger click, opt-in.
- **Covenant clears** (level 3, milestone): the watch badge returns to ok and the headroom number grows, once; reduced motion: static badge; sound: quiet completion, opt-in.
- **Terminal check fires** (level 3, milestone): the screen slows, the reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Shortfall day appears** (level 1): the day is marked with a text label and no animation; sound: none.

## Open questions

- How much accounting must a student know before the lender desk teaches rather than terrifies?
- Should the Money desk lead with cash flow or with NAV for a first-year student?
- Is the terminal screen a teaching moment, an ending, or a place to restart with context?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A credit denial names each failing signal and the change that would flip it.
- [ ] The payable wall and forecast show the shortfall before it arrives, with estimates labelled.
- [ ] Interest and penalties post exactly once per Night and reconcile to the ledger.
- [ ] A lien is visible on the asset and on any blocked sale, with the release path.
- [ ] The bankruptcy reason is identical in the refusal, the snapshot and the score.
- [ ] A repayment that clears a covenant is shown clearing it.
- [ ] No raw tool name, JSON or account id appears on the Lender or Money desk; products, assets and covenants are picked by human name.
- [ ] Every money field is bounded, dollar-labelled and defaulted (full repayment pre-filled), and an unpublished number reads "not published", never zero.
- [ ] A draw's deal block is visible before confirm and repeated in the receipt.
- [ ] The forecast stays visually distinct from settled ledger values, and each assumption is listed under it.
- [ ] The credit and terminal dialogs are keyboard-complete with Escape and focus return, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Credit decisions, covenant math, borrowing base and the bankruptcy threshold are engine authority; the UI displays them (`src/farmbench/engine/credit.ts`).
- Night settlement ordering and once-only posting are dispatcher and finance-system behaviour; the UI shows the ticket.
- Liquidation priority and debt discharge are FSA/engine settlement; the UI explains the outcome in plain words (`settlement-plan.ts:67`, `:329`).
- Any number the engine does not publish stays an honest unavailable state, never a UI guess.
