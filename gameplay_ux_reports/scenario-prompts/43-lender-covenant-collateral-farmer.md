# Lender covenants and collateral - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/43-lender-covenant-collateral-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk already shows a credit-line gauge, a borrowing-base panel with headroom, collateral lien ratios, a covenant table with derived status and days left, policies with a detail drawer and a finance calendar, but there is no Lender header, covenant headroom or remedy, package checklist, guarantee quote card, distress tray or credit-access reconciliation.

## What the prompt asks for

- See what the lender sees: live NAV, covenant inputs and results, borrowing base, package gaps, review windows, rating, pending disbursements and what-if without side effects.
- Keep covenants green: which test is near its threshold, what happens on breach, and the waiver fee or rate step-up before it happens.
- Manage collateral honestly: pledge eligible assets, release liens cleanly, see headroom, and never sell a liened asset by accident.
- Pass review windows: file a complete package on time and understand what an incomplete package does to limits and spread.
- Price guarantees: compare a government-guaranteed product against a what-if guarantee calculator and know whether the quote actually posts.
- Handle distress well: emergency micro credit, returned payments, supplier holds and recorded denials, each with a recovery path.
- Reconcile credit access across a clean, a breached and a denied season.
- Screens: Lender header, covenant board, collateral shelf, package checklist, guarantee quote card, distress tray and credit-access reconciliation.
- Preview before commitment: borrowing-base change, covenant headroom after, fee and rate, cash in and debt after.
- Never hide: a guarantee quote is not a credit, which asset backs the base, or that a breach has a fee and a rate step-up.
- Accessibility: keyboard path, no color-only covenant status, tabular money, one-decimal percentages, written dates, table views, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender header: rating, base, review, covenant lights, package | partial | partial | partial | Header chips are Cash, Debt, NAV, Operating line and Nearest deadline (`finance-desk.tsx:480-512`); no rating, review or package |
| Covenant board: threshold, actual, status, headroom, remedy | partial | yes | partial | Covenants table (`finance-desk.tsx:1248-1312`) via `covenantRows` (`finance-plan.ts:320-355`); status is derived (`:276-317`); no headroom or remedy |
| Collateral shelf: value, advance, pledged, lien holder, release | partial | partial | partial | Collateral table (`finance-desk.tsx:1171-1246`) via `collateralRows` (`finance-plan.ts:239-267`); borrowing-base panel (`:580-674`); `pledge` action (`action-catalog.ts:928-935`) |
| Borrowing base and headroom | yes | yes | partial | `Borrowing base` panel (`finance-desk.tsx:580-674`) from `borrowingBase` (`finance-plan.ts:584-630`) |
| Credit line limit, drawn, available, utilisation | yes | yes | partial | Credit-line gauge and figures (`finance-desk.tsx:538-578`) from `creditLine` (`finance-plan.ts:212-236`); no draw or repay verb |
| Package checklist with effect on limit/spread | no | partial | no | `file_lender_package` (`finance-credit.ts:599`); no package board in the UI |
| Guarantee quote and what-if | no | partial | no | `get_lender_status` supports a side-effect-free `whatIf` (`finance.ts:1379-1480`); no quote card |
| Distress tray: returned payment, supplier hold, denial | no | partial | no | `record_returned_payment` (`finance-credit.ts:1125`), `clear_supplier_hold` (`:1207`), `record_credit_denial` (`:735`); alerts are plain text |
| Credit-access reconciliation | no | no | no | No season table of applications, decisions, disbursements, interest, fees and NAV |
| Lien block on a sale, naming the loan and release | partial | partial | no | Sale actions disable through `action.available` and `action.reason`; no outlet names the lien or the release |
| Pending disbursement lane | no | no | no | Pending credit is not separated from cash anywhere |
| NAV breakdown with labelled bases | partial | partial | no | NAV panel (`finance-desk.tsx:773-806`) on one basis; no forced-liquidation or haircut buckets |
| Policy detail with estimate labels | partial | partial | no | Policies table and drawer (`finance-desk.tsx:1314-1421`); indemnity labelled estimate (`:444-451`); claim wizard (`:514-521`) |
| AI job view with underwriting and covenant codes | no | no | partial | `AIScreen.tsx` logs and timeline; rejected codes in the transcript (`history-desk.tsx:98-100`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- `desks.lender` is projected by the engine - pledged lots, advance, enforcement, next covenant check and enabling tools (`observe.ts:3271-3315`; `observation.ts:625-639`) - but no component reads it; `FinanceDesk` only reads `desks.finance` and `desks.carryover`.
- No Lender header exists: no rating, review window, package completeness or pending disbursements; the chip row is a flat summary.
- Covenant headroom and remedy are missing. `CovenantRow` carries threshold, actual, status and days left only (`finance-plan.ts:39-47`), and the status is UI-derived from key names and direction heuristics (`:276-317`) while the engine computes `covenantResults` and `covenantRemedy` with waiver fees and rate step-ups (`lender.ts:458-558`).
- Collateral rows lack advance rate, pledged value and release condition (`CollateralRow` in `finance-plan.ts:30-37`).
- No package checklist, so an incomplete package cannot be seen, let alone linked to the missing document.
- No guarantee quote card; the rich what-if path in `get_lender_status` is unreachable from the dashboard.
- No distress tray for returned payments, supplier holds or recorded denials.
- No credit-access reconciliation for the season.
- Lien release is not a first-class Guided action; `pledge_collateral` is in the catalog but release and payoff are Manual-only.
- Pending disbursements are not separated from cash.
- `DeskViews.finance` and `DeskViews.lender` are `unknown` (`protocol.ts:934`, `:952`), so every panel guesses from record field names with regexes (`finance-plan.ts:60-127`); a renamed field silently drops a row.

## Proposed UX

- **Lender header** at the top of Finance: rating, borrowing base, eligible collateral, covenant lights, next review date, pending disbursements and package completeness - each chip opens its panel.
- **Covenant board**: each test with name, threshold, current value, headroom bar, status (clear, watch, breach), last Night check and the remedy with its fee and rate step-up.
- **Collateral shelf**: asset rows with type, engine value, advance rate, pledged value, lien holder and release condition; pledged rows show a Release action and a blocked-sale note.
- **Package checklist**: each required document with received or missing status, due date and its effect on limits or spread; a missing row links to the action that produces it.
- **Guarantee quote card**: guarantee percentage, fee quote, what-if rate and limit, clearly labelled "quote only; not a commitment", with a separate Request button.
- **Distress tray**: each event with amount, cause, rating effect and the recovery action.
- **Credit-access reconciliation**: a season table of applications, decisions, disbursements, interest, fees and NAV.
- **What-if mode**: a toggle on the header that renders the `get_lender_status` what-if values in a dashed outline, never mixing them with live figures, and never mutating state.
- **Primary flow**: Finance -> Lender header -> covenant board -> pick a watch covenant -> see headroom and remedy cost -> collateral shelf -> pledge an asset -> preview base, headroom, fee and rate -> confirm -> shelf and board update -> package checklist -> file the missing document -> review window advances.

## Data and server needs

- A typed `lender` block (rating, borrowing base, review window, package documents, guarantees, distress events, pending disbursements) instead of `unknown` slices in `protocol.ts:931-962`, sourced from `LenderObservation` (`observe.ts:3271-3315`).
- Covenant rows with headroom, last check day, remedy, waiver fee and rate step-up, published by the engine from `covenantResults` and `covenantRemedy` (`lender.ts:458-558`) rather than derived in the client.
- Collateral rows with advance rate and release condition added to `CollateralRow` (`finance-plan.ts:30-37`).
- A package checklist projection from `lenderPackageStatus` and `lenderFiledDocuments` (`lender.ts:102-119`, `:589-600`).
- A what-if projection exposed on the desk that never mutates state, visually separated from live values.
- Extend `PreviewResult.details` for pledges, releases and credit requests with base change, headroom after, fee and rate.
- Keep `redactSeeds`; lending approval odds stay private.

## Accessibility

- Keyboard path: Finance tab -> board -> dialog -> confirm; `useFocusTrap` covers the office and action dialogs.
- No color-only covenant status: light, icon and word plus the headroom number.
- Money tabular with units; percentages to one decimal; dates written out.
- The covenant board has a table view; charts of base and debt have text summaries.
- Reduced motion turns off warning pulses and count-ups; values appear final (`global.css:216-219`).
- 8th-grade copy with glossary entries for covenant, borrowing base, collateral, guarantee, lien and spread (`glossary.ts:239-251`, `:325-338`).

## Player mental model and learnability

- **Prerequisites:** a loan has terms, a lender can require conditions, assets can secure debt, and net worth is not cash.
- **Likely misconception:** a covenant is a formality, or a guarantee quote is an approval. The board shows thresholds and headroom, the quote card says it is not a commitment, and the breach remedy corrects it.
- **First success:** pledging one asset and seeing the borrowing base rise.
- **Teaching order:** operating line -> covenant and headroom -> package and review -> collateral pledge/release -> guarantee quote versus request -> distress and recovery.
- **Safe practice:** practice mode; every credit, pledge and release previewed; what-if never mutates state.

## Usability risks

- **What-if is mistaken for a request** - prevention: the quote card is visually distinct and labelled, with a separate Request button; recovery: the request receipt.
- **A covenant breach is discovered only at Night** - prevention: headroom is visible all day with a watch threshold; recovery: a breach card with remedy and cost.
- **A pledged asset is sold by mistake** - prevention: the sale outlet blocks and names the lien; recovery: release then sell.
- **Trust risk: the derived covenant status disagrees with the engine** - prevention: publish the engine status and mark any UI-derived value as derived; recovery: the engine check at Night overwrites and explains.
- **A missing package document is unclear** - prevention: the checklist lists each document and its effect; recovery: a link to produce it.

## Emotional experience and pacing

- **Before:** the serious calm of a borrower with books in order.
- **During:** careful reading of a covenant and a package; a spike at a breach alert.
- **After:** relief when the window passes clean; resolve when remedying a breach.
- **Peak and ending:** passing a review with the line renewed is the peak; the credit-access reconciliation is the ending. Remove the fear of opaque rules: every test shows its number.

## Juice and feedback moments

- **Collateral pledged** (level 2): the shelf row stamps "Pledged" and the borrowing-base bar extends; reduced motion: static bar; sound: a soft stamp, opt-in.
- **Covenant warning** (level 2): the light turns watch with the headroom number and remedy; reduced motion: static light; sound: one low note, opt-in.
- **Review passed / line renewed** (level 3): the package checklist folds to complete and the line bar refills; reduced motion: static complete state; sound: quiet completion, opt-in.
- **Lien released** (level 2): the asset chip clears and the sale block lifts; reduced motion: static cleared chip; sound: none.

## Open questions

- How much of the covenant formula should a student see: the ratio, or just the headroom?
- Should the guarantee product ever post the quoted fee, or remain a teaching quote?
- Is a breach in the first season too punishing, or the lesson that sticks?
- How much of the review-window calendar should be visible before it feels like a countdown timer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] What-if values are visibly separate from live values and never mutate state.
- [ ] Each covenant shows its threshold, current value, headroom, status and next remedy.
- [ ] The collateral shelf shows engine value, advance rate, pledged value, lien holder and release condition.
- [ ] A liened asset cannot be sold from any outlet, and the block names the loan and the release action.
- [ ] The package checklist shows each document's status and its effect on limits or spread.
- [ ] A guarantee quote is labelled as a quote and the request is a separate action.
- [ ] Credit access reconciles applications, disbursements, interest, fees, cash, debt and NAV for the season.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, tests, remedies, waiver fees and rate step-ups are engine rules (`lender.ts`).
- Eligible collateral, advance rates, borrowing base and lien enforcement are engine authority.
- Underwriting, credit products, guarantee pricing, caps, denial reasons and disbursement timing are engine rules (`credit.ts`, `finance-credit.ts`).
- Package requirements, review windows and rollover decisions are engine state.
- NAV computation, ledger postings and invariants are engine state the UI reads.
- Any value the engine does not publish (for example a lender's private approval odds) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `desks.lender` is projected by the engine - pledged lots, advance, enforcement, next covenant check and enabling tools (`observe.ts:3271-3315`; `observation.ts:625-639`) - but no component reads it; `FinanceDesk` only reads `desks.finance` and `desks.carryover`.
  - No Lender header exists: no rating, review window, package completeness or pending disbursements; the chip row is a flat summary.
  - Covenant headroom and remedy are missing. `CovenantRow` carries threshold, actual, status and days left only (`finance-plan.ts:39-47`), and the status is UI-derived from key names and direction heuristics (`:276-317`) while the engine computes `covenantResults` and `covenantRemedy` with waiver fees and rate step-ups (`lender.ts:458-558`).
  - Collateral rows lack advance rate, pledged value and release condition (`CollateralRow` in `finance-plan.ts:30-37`).
  - No package checklist, so an incomplete package cannot be seen, let alone linked to the missing document.
  - No guarantee quote card; the rich what-if path in `get_lender_status` is unreachable from the dashboard.
  - No distress tray for returned payments, supplier holds or recorded denials.
  - No credit-access reconciliation for the season.
  - Lien release is not a first-class Guided action; `pledge_collateral` is in the catalog but release and payoff are Manual-only.
  - Pending disbursements are not separated from cash.
  - `DeskViews.finance` and `DeskViews.lender` are `unknown` (`protocol.ts:934`, `:952`), so every panel guesses from record field names with regexes (`finance-plan.ts:60-127`); a renamed field silently drops a row.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
