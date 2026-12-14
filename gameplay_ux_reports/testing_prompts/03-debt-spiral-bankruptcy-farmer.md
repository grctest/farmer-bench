# Debt-spiral / bankruptcy farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Money desk already presents cash, debt, NAV, credit-line utilisation, borrowing base with liens, covenants and dated obligations, and the Settlement desk explains liquidation after the fact, but nothing projects the shortfall before it arrives, the lender projection has no screen, and the terminal reason is never shown consistently across refusal, snapshot and score.

## What the prompt asks for

- A denied loan says why (rating, collateral, covenant, capacity) and what would change it, with the FSA fallback and the emergency micro-credit cap shown.
- Covenant headroom, trigger line, remedy and cost of breach are visible before a draw.
- A pledged asset shows its lien, the borrowing base it supports, and why it cannot be sold without release.
- Overdraft interest and emergency-loan interest are separated as a running cost.
- Upcoming obligations and a projected cash flow show the shortfall day before it arrives, with every estimate labelled.
- Interest and penalties post exactly once per Night pass, in the documented order, with a settlement ticket.
- The bankruptcy reason is identical in the dispatcher refusal, the snapshot and the score, at the documented threshold.
- A repayment that clears a covenant is shown clearing it, and the run continues.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Headroom strip: cash, next due, covenant, runway | partial | partial | no | Chips for cash/debt/NAV/line and nearest deadline (`finance-desk.tsx:480-488`); no runway or covenant state in the strip |
| Payable wall by date, overdue pinned | partial | no | no | Obligations list sorted by days (`finance-desk.tsx:1020-1045`), finance calendar (`:1073-1087`); no timeline or overdue grouping |
| Projected cash flow and shortfall day | no | no | no | No forecast module or panel; `FinanceView` has only cash, debt, line and NAV (`protocol.ts:629-634`) |
| Credit decision with failing signals | no | partial | no | `lender` is projected (`observation.ts:633`) but typed `unknown` (`protocol.ts:952`) and unused; the raw credit tool is reachable only through Manual's tool browser |
| Covenant detail with remedy and cost | partial | partial | no | Covenant table with threshold, actual, status, days left (`finance-desk.tsx:1248-1311`, `finance-plan.ts:39-47`); no remedy or breach cost |
| Collateral with lien, secured debt, release path | partial | partial | no | Value/lien/ratio table (`finance-desk.tsx:1172-1246`), lien badge (`:649-670`); no debt link or release condition |
| Distress summary: overdraft days, interest by type, emergency cap | no | no | no | Debt is one total in the header chip (`finance-desk.tsx:482`); no interest split |
| Night settlement ticket, posted once in order | partial | no | no | Settlement recap with obligations/resources/shortfall (`settlement-desk.tsx:674-724`); no Night pass identity or once-only proof |
| Terminal check consistent everywhere | no | no | no | Outcome gate in the season recap (`season-recap.ts:219-230`), liquidation priority after insolvency (`settlement-desk.tsx:600-627`), no in-game terminal card |
| Repayment clears a covenant, visibly | partial | partial | no | The covenant row would re-render from fresh state; no before/after or milestone |
| NAV basis labelled (holding vs forced) | partial | partial | no | NAV buckets and residual (`finance-desk.tsx:773-807`), `navBasis` exists in `engine/facade.ts:129-138` but never reaches the UI |

## Gaps

- No shortfall projection. The Money desk lists obligations by days (`finance-desk.tsx:220-224`) but never subtracts them from cash, so the wall is a list, not a wall.
- The lender desk exists in the projection and nowhere in the UI: `DeskViews.lender` (`protocol.ts:952`) is filled (`observation.ts:633`) and no component reads it.
- Credit actions are missing from the curated catalog: `action-catalog.ts` has Pledge collateral (`:931-937`) but no request-credit, draw, repay, emergency micro or release-lien entry, so Guided Farm cannot teach the lender loop at all.
- Covenant table is a ledger without a remedy: status and days left are shown, but not the trigger line in words, the remedy or the cost of breach.
- The lien is a badge, not a story: no row says which loan the lien secures or what release requires.
- Interest is not itemized: one debt total, no overdraft versus emergency split and no accrued-to-date running cost.
- Settlement shows a recap, not a Night ticket: no pass id, no ordered postings, no once-only evidence, no reconcile check.
- The terminal reason has no single home: the score gate says Outcome, the settlement tab implies insolvency, and the dispatcher refusal is a code; they are never compared.
- NAV has no basis label, so a forced-liquidation NAV could be read as a holding NAV - the classic trust failure this prompt names.

## Proposed UX

- **Money desk header:** cash, debt, NAV with basis chip, operating-line available, and the runway ("14 days at current burn") as a labelled estimate with its basis in a tooltip.
- **Payable wall (one panel):** obligations on a horizontal day axis, overdue pinned at the top in a single group, each row with amount, source and a link to its desk; a "projected balance" line crosses the axis and the first negative day is marked with a text label.
- **Projection drawer:** the curve, the assumptions as a list ("no new sales; payroll at last week's rate"), each labelled estimate, and the one action that moves the crossing day.
- **Lender desk (new tab or Money sub-tab):** credit request with the decision card (each rating signal, its value, the denial reason and the change that flips it), covenant detail with remedy, collateral list with lien and release path, and the emergency cap.
- **Draw preview:** interest per day, covenant effect and runway delta before confirming; a pledge preview names the future sale it would block.
- **Settlement ticket:** the Night pass in order, each posting once, with a reconcile line to the ledger and the shortfall or surplus at the end.
- **Terminal card:** the reason from the engine, the threshold, the liquidation summary and what was discharged - shown in the same words in the refusal, the snapshot and the score.
- **Primary flow:** read the strip -> open the wall -> see the shortfall day -> choose draw, repay, pledge or throttle -> preview -> confirm -> read the Night ticket -> plan the next due date.
- **Empty state:** "No debt yet. The lender desk opens when you take your first loan." (`finance-desk.tsx` already uses this voice for missing records.)

## Data and server needs

- Project `lender` with a typed view: decision signals, denial reason, emergency cap and used, collateral and borrowing base, covenant remedy - or explicitly state it is not available.
- Add a cash-flow projection to the turn context (or a read-only tool result) with the assumptions and the shortfall day; the UI must not compute it from partial records.
- Carry `navBasis` (`holding` | `forced`) from `engine/facade.ts:129-138` into the finance view and label it wherever NAV appears.
- Itemize interest: overdraft, emergency, term and penalties as separate settled fields per Night pass, with the pass id and the ledger line.
- Project the terminal check (`bankruptcyReason`, `scoring.ts:1816-1853`) before and after the action, so the refusal and the score can cite the same string.
- Add the credit verbs to the curated catalog or expose the lender desk actions through `GameActionView`, with `enablingTool` on every refusal.
- Keep `redactSeeds` (`observation.ts:77`) applied; no seed in a credit or liquidation view.

## Accessibility

- Keyboard path through the wall, the forecast drawer and the credit card; focus returns after a refusal.
- Status is icon + text + colour: ok, watch, breach, terminal.
- Currency in tabular figures with cents where they post; percentages carry their basis.
- Estimates (the curve, runway) are visually distinct from settled values (ledger, ticket).
- Reduced motion: no shaking rows; a breach highlights once with text.

## Player mental model and learnability

- **Prerequisites:** a loan has principal, interest and a due date, and cash is not the same as profit.
- **Likely misconception:** more borrowing is more money. The correction: every draw shows its interest and covenant cost beside the cash it adds.
- **First success:** read the wall, see the shortfall day, and repay or renegotiate before it arrives.
- **Teaching order:** payable wall -> forecast -> operating line -> covenant -> collateral -> distress and emergency debt -> terminal path.
- **Safe practice:** Practice mode with a small line; every draw is previewed and every repayment is reversible advice, not a trap.

## Usability risks

- **NAV is read as resale value** - prevention: label the NAV basis and list each bucket; recovery: show the lender's liquidation view separately.
- **A lien block is mistaken for a bug** - prevention: the blocked card names the lien, the debt and the release tool; recovery: one click to the release action.
- **An estimate is mistaken for a posted number** - prevention: the forecast is styled differently and labelled; recovery: the Night ticket reconciles to the ledger.
- **Emergency debt is read as cheap** - prevention: show the daily interest, not just the principal; recovery: the distress summary shows the total cost so far.

## Emotional experience and pacing

- **Before:** alertness, a little pressure.
- **During:** deliberate care while reading a covenant or a forecast, with the honest temptation of one more draw.
- **After:** relief when a repayment clears the breach, or resolve after a terminal ticket that explained itself.
- **Peak and ending:** the peak is surviving a due date that looked fatal; the ending is either a cleared season or an honest insolvency screen that teaches rather than punishes. Remove shame from the terminal screen - it should read as information.

## Juice and feedback moments

- **Payment posts** (level 2): the cash and debt rows settle together and the delta reads once; reduced motion: final values; sound: one soft ledger click, opt-in.
- **Covenant clears** (level 3, milestone): the watch badge returns to ok and the headroom number grows once; reduced motion: static badge; sound: quiet completion, opt-in.
- **Terminal check fires** (level 3, milestone): the screen slows and the reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Shortfall day appears on the forecast** (level 1): the day is marked with a text label, no animation; sound: none.

## Open questions

- How much accounting must a student know before the lender desk teaches rather than terrifies?
- Should the Money desk lead with cash flow or with NAV for a first-year student?
- Is the terminal screen a teaching moment, an ending, or a place to restart with context?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A credit denial names each failing signal and the change that would flip it.
- [ ] The payable wall and the forecast show the shortfall before it arrives, with estimates labelled.
- [ ] Interest and penalties post exactly once per Night and reconcile to the ledger.
- [ ] A lien is visible on the asset and on any blocked sale, with the release path.
- [ ] The bankruptcy reason is identical in the refusal, the snapshot and the score.
- [ ] A repayment that clears a covenant is shown clearing it.

## Core dependencies (out of scope)

- Credit decisions, covenant math, borrowing base and the bankruptcy threshold are engine authority; the UI displays them.
- Night settlement ordering and once-only posting are dispatcher and finance-system behaviour; the UI shows the ticket.
- Liquidation priority and debt discharge are FSA/engine settlement; the UI explains the outcome in plain words.
- Any number the engine does not publish stays an honest unavailable state, never a UI guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No shortfall projection. The Money desk lists obligations by days (`finance-desk.tsx:220-224`) but never subtracts them from cash, so the wall is a list, not a wall.
  - The lender desk exists in the projection and nowhere in the UI: `DeskViews.lender` (`protocol.ts:952`) is filled (`observation.ts:633`) and no component reads it.
  - Credit actions are missing from the curated catalog: `action-catalog.ts` has Pledge collateral (`:931-937`) but no request-credit, draw, repay, emergency micro or release-lien entry, so Guided Farm cannot teach the lender loop at all.
  - Covenant table is a ledger without a remedy: status and days left are shown, but not the trigger line in words, the remedy or the cost of breach.
  - The lien is a badge, not a story: no row says which loan the lien secures or what release requires.
  - Interest is not itemized: one debt total, no overdraft versus emergency split and no accrued-to-date running cost.
  - Settlement shows a recap, not a Night ticket: no pass id, no ordered postings, no once-only evidence, no reconcile check.
  - The terminal reason has no single home: the score gate says Outcome, the settlement tab implies insolvency, and the dispatcher refusal is a code; they are never compared.
  - NAV has no basis label, so a forced-liquidation NAV could be read as a holding NAV - the classic trust failure this prompt names.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
