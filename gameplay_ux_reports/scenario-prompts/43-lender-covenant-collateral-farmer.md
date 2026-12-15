# Lender covenants and collateral - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/43-lender-covenant-collateral-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk already shows a Lender shelf with pledged lots and a payoff path, a covenant table with threshold, actual, status and days left, a collateral/lien table, borrowing-base headroom, an emergency-credit card and NAV buckets, while the engine refuses sales of liened assets and runs review-window and package logic; but there is no package checklist, guarantee quote card, distress tray, what-if calculator or review-window board.

## What the prompt asks for

- See what the lender sees: live NAV, covenant inputs and results, borrowing base, package gaps, review windows, rating, pending disbursements, and what-if without side effects.
- Keep covenants green: know which test is near its threshold, what happens on breach, and the waiver fee or rate step-up before it happens.
- Manage collateral honestly: pledge eligible assets, release liens cleanly, see headroom, and never sell a liened asset by accident.
- Pass review windows: file a complete lender package on time, understand the day-1/day-30/day-275/day-306 boundaries and what an incomplete package does to limits and spread.
- Price guarantees: compare a government-guaranteed product against a what-if guarantee calculator and know whether the quote actually posts.
- Handle distress well: emergency micro credit, returned payments, supplier holds and recorded denials, each with a visible recovery path.
- Reconcile credit access: applications, disbursements, term loans, the operating line, interest, fees, cash, debt and NAV across clean, breached and denied seasons.
- Read the result: shelf and board updates, disbursement scheduled, ledger receipt, and a journal line ("Pledged the combine; borrowing base up $40,000").
- Warn before harm: covenant watch or breach, package overdue, review window closing, lien on a sale attempt, disbursement pending, distress event.
- Never hide that a guarantee quote is not a credit, which asset backs the base, or that a breach has a fee and a rate step-up.
- Keep it accessible: keyboard path, no color-only covenant status (light, icon, word and headroom), tabular money, percentages to one decimal, written dates, a table view, text summaries for charts, reduced motion and 8th-grade explanations of covenant, borrowing base, collateral, guarantee and spread.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lender header: rating, base, covenants, review, pending, package | partial | partial | no | `LenderShelfCard` (`finance-desk.tsx:237`) shows advance, receipted grain, enforcement and next covenant check (`:255-265`); no rating, review window or package completeness |
| Covenant board: threshold, current, headroom, status, last check, remedy | partial | partial | no | Covenant table (`finance-desk.tsx:1815`) with threshold, actual, status and days left from `covenantRows` (`finance-plan.ts:320`); no headroom, last check or remedy |
| Collateral shelf: value, advance rate, pledged value, lien holder, release condition | partial | partial | no | Pledged-lot table (`finance-desk.tsx:311-343`) and generic lien table (`:1739`) from `collateralRows` (`finance-plan.ts:239`); no advance rate, lien holder or release condition |
| Package checklist with status and effect | no | no | no | `file_lender_package` (`finance-credit.ts:601`) is a tool form only; package status, haircut and spread penalty live in the engine (`lender.ts:50-53`, `:102-108`) and are never projected |
| Guarantee quote card, separate from the request | no | no | no | `guaranteePricingCents` (`lender.ts:1303`) feeds `request_credit` (`finance-credit.ts:173`); the desk has no quote card or what-if |
| Distress tray: events, rating effect, recovery action | partial | partial | no | Emergency credit card (`finance-desk.tsx:413`) with terms and annual equivalent (`finance-plan.ts:822`); denial and returned-payment records appear only in All records; tools at `finance-credit.ts:742`, `:771` |
| Pledge collateral and release lien | partial | yes | yes | Pledge (`finance-credit.ts` and `action-catalog.ts:1364`); release (`action-catalog.ts:1373`); payoff (`:1382`); Pay off button on the shelf (`finance-desk.tsx:330-340`) |
| Draw the operating line | partial | yes | yes | `borrow_operating_line` (`action-catalog.ts:1389`); credit chips (`finance-desk.tsx:985-989`) |
| Borrowing base and headroom | partial | partial | no | `borrowingBase` (`finance-plan.ts:584`) rendered at `finance-desk.tsx:1144-1188`, headroom marked "derived" |
| What-if without side effects | no | no | no | No quote or what-if surface; the guarantee percentage is only an input on the credit form |
| Credit access reconciliation for the season | partial | partial | no | Finance calendar (`finance-plan.ts:742`), obligation rows (`:965`), NAV ledger; no season credit table |
| Lien blocks a sale and names the release | yes | yes | yes | `SALE_REQUIRES_LIEN_RELEASE` (`core/errors.ts:52`, `:98`), `saleBlocked` (`lender.ts:917`), plain-language copy (`language.ts:127`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The Lender shelf is a summary, not a header: `LenderDeskView` (`protocol.ts:1726`) carries pledged ids, advance, receipted grain, enforcement and the next covenant check, but no rating, review window, pending disbursement or package completeness.
- The covenant table has no headroom number and no remedy. `covenantRows` derives status from a threshold and a direction (`finance-plan.ts:320`), but the player cannot see how close a test is or what a breach would cost.
- No package checklist exists. `file_lender_package` is reachable only as a form; the day-1/day-30/day-275/day-306 boundaries (`lender.ts:41`, `:44`, `:98`) and the limit/spread consequences (`lender.ts:50-53`) are invisible.
- No guarantee quote card or what-if. `guaranteePricingCents` (`lender.ts:1303`) is applied inside `request_credit`, so a student cannot price a guarantee before committing to an application.
- No distress tray: the emergency credit card covers one distress path (`finance-desk.tsx:413`), while returned payments, supplier holds and denials are records with no recovery action attached.
- The collateral table shows value and lien only; advance rate, lien holder and release condition are not projected, so the player cannot reason about the base.
- The pledged-lot shelf lists lots but not which loan holds the lien; the release path is a payoff button, not a named loan and condition.
- No review-window board, no disbursement list, and no what-if; every number on the desk is live.
- The lien-sale block is explained in `language.ts:127`, but it only appears when the player attempts the sale.

## Proposed UX

- **Lender header (top of the Money desk):** rating chip, borrowing base with eligible collateral, covenant lights (clear, watch, breach) with the worst headroom, next review date, pending disbursements and package completeness - each one line, no wall of numbers.
- **Covenant board:** one row per test with name, threshold, current value, headroom, status, last Night check and the remedy (waiver fee, rate step-up, cure action). A watch row expands to show the distance to the threshold.
- **Collateral shelf:** asset rows with type, engine value, advance rate, pledged value, lien holder and release condition; the pledge action previews the borrowing-base change, and a liened asset's row says which loan blocks it.
- **Package checklist:** documents required, received or missing, each with its due date and its effect on limits or spread; a missing row links to the action that produces it.
- **Guarantee quote card:** guarantee percentage input, fee quote, what-if rate and limit, with "quote only; not a commitment" and a separate Request button that opens the underwriting form prefilled.
- **Distress tray:** each event (returned payment, supplier hold, denial, emergency micro) with amount, cause, rating effect and the recovery action; the emergency credit line stays inside it.
- **Credit access reconciliation:** a season table of applications, decisions, disbursements, interest, fees, cash, debt and NAV, with the breach season and the denied season readable side by side.
- **Primary flow:** draw the operating line -> pledge an asset and watch the base rise -> read a covenant's headroom -> what-if a guarantee -> request it -> file a package document -> pass a review -> handle a denial -> reconcile the season.
- **Empty state:** "No lender relationship yet. Draw the operating line to open the covenant board."

## Data and server needs

- Extend `LenderDeskView` (`protocol.ts:1726`) with rating, review window (open day, close day), pending disbursements and a package completeness count; the fields already exist in the engine's lender state.
- Add headroom and the last Night check day to each covenant row; the threshold and actual are already projected (`finance-plan.ts:320`).
- Project advance rate, lien holder and release condition per pledged asset so the shelf can explain the base.
- Return a package checklist (document type, status, due day, effect on limit or spread) from the lender state that `file_lender_package` mutates (`finance-credit.ts:601`).
- Add a read-only guarantee quote endpoint or preview that calls `guaranteePricingCents` (`lender.ts:1303`) without mutating state, clearly separate from `request_credit` (`finance-credit.ts:173`).
- Project distress events (returned payment, supplier hold, denial) with their rating effect and enabling tool into the finance desk slice.
- Add a season credit-access row set (applications, decisions, disbursements, interest, fees) to the season summary rather than deriving it in the UI.

## Accessibility

- Keyboard path: Money desk -> covenant or collateral board -> dialog -> confirm; focus is trapped and restored.
- No color-only covenant status: light, icon and word travel with the headroom number.
- Money is tabular with units; percentages to one decimal; dates are written out ("day 306, 12 Nov").
- The covenant board has a table view; any chart of base and debt has a text summary.
- Reduced motion turns off warning pulses and count-ups; values appear final.
- At 360 px the Lender header, covenant board and collateral shelf stack in one column with no horizontal overflow; row actions and shelf verbs are 44 px targets; axe is clean (no serious/critical) on the Lender desk and an open pledge dialog.
- Each covenant row's accessible name matches its visible test, number and status, clear/watch/breach carries a word not colour alone, and copy is 8th-grade with covenant, borrowing base, collateral, guarantee and spread explained on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows a loan has terms, that a lender can require conditions, that assets can secure debt, and that net worth is not cash.
- **Likely misconception:** a covenant is a formality, and a guarantee quote is an approval. The board must show thresholds and headroom, the quote card must say it is not a commitment, and the breach remedy must be the correction.
- **First success:** pledging one asset and seeing the borrowing base rise.
- **Teaching order:** operating line -> covenant and headroom -> package and review -> collateral pledge and release -> guarantee quote versus request -> distress and recovery.
- **Safe practice:** practice mode; every credit, pledge and release is previewed; what-if never mutates state.

## Usability risks

- **What-if is mistaken for a request** - prevention: the quote card is visually distinct and labelled, with a separate Request button; recovery: the request receipt.
- **A covenant breach is discovered only at Night** - prevention: headroom is visible all day with a watch threshold; recovery: a breach card with remedy and cost.
- **A pledged asset is sold by mistake** - prevention: the sale outlet blocks and names the lien; recovery: release then sell.
- **The package's missing document is unclear** - prevention: the checklist lists each document and its effect; recovery: a link to produce it.
- **Trust risk: a covenant value that is not published reads as healthy** - prevention: an unavailable input shows "not published" with status "unknown", never clear; recovery: the board names which input the engine is missing.
- **A release action is disabled with no visible reason** - prevention: a lien that cannot be released says why under the action ("loan balance not zero"); recovery: the loan row links the repayment.
- **A quoted guarantee fee is read as the posted fee** - prevention: the quote card is labelled "quote only" and separated from the request receipt; recovery: the receipt shows the fee that actually posted.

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
- Should the distress tray surface a denial's underwriting reason verbatim or summarize it first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] What-if values are visibly separate from live values and never mutate state.
- [ ] Each covenant shows its threshold, current value, headroom, status and next remedy.
- [ ] The collateral shelf shows engine value, advance rate, pledged value, lien holder and release condition.
- [ ] A liened asset cannot be sold from any outlet, and the block names the loan and the release action.
- [ ] The package checklist shows each document's status and its effect on limits or spread.
- [ ] A guarantee quote is labeled as a quote and the request is a separate action.
- [ ] Credit access reconciles applications, disbursements, interest, fees, cash, debt and NAV for the season.
- [ ] No raw tool name, engine id or JSON appears on the Lender header, board or shelf; loans, assets and documents are named as the player knows them.
- [ ] Draw and request amounts are bounded by headroom or cap, unit-labelled and defaulted; an over-limit entry shows its error at the field.
- [ ] Borrowing base, covenant headroom and lien state sit beside each choice, and what-if values are visually distinct from live values.
- [ ] A pledge ends in an in-dialog receipt, and a test names it: pledging an asset raises the borrowing base and marks the asset liened everywhere it is listed.

## Core dependencies (out of scope)

- Covenant definitions, thresholds, tests, remedies, waiver fees and rate step-ups are engine rules (`lender.ts`).
- Eligible collateral, advance rates, borrowing base and lien enforcement are engine authority.
- Underwriting, credit products, guarantee pricing, caps, denial reasons and disbursement timing are engine rules (`finance-credit.ts`).
- Package requirements, review windows and rollover decisions are engine state.
- NAV computation, ledger postings and invariants are engine state the UI reads.
- Any value the engine does not publish (for example a lender's private approval odds) keeps an honest unavailable state instead of a UI estimate.
