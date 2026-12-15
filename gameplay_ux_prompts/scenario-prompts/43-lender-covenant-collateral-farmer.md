# Lender-covenant and collateral farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/43-lender-covenant-collateral-farmer.md`. Focus: the Guided Farm experience of keeping a farm bankable through covenants, collateral and lender reviews.

## Player fantasy

You are the borrower every lender wants to keep: your books are clean, your collateral is where you said it is, your package arrives on time, and your covenants have room. You want to feel the lender relationship as a living thing - a review window, a headroom number, a signature - and to never be surprised by a breach.

## Goals

- **See what the lender sees:** live NAV, covenant inputs and results, borrowing base, package gaps, review windows, rating, pending disbursements, and what-if without side effects.
- **Keep covenants green:** know which test is near its threshold, what happens on breach, and the waiver fee or rate step-up before it happens.
- **Manage collateral honestly:** pledge eligible assets, release liens cleanly, see headroom, and never sell a liened asset by accident.
- **Pass review windows:** file a complete lender package on time, understand day-1/day-30/day-275/day-306 boundaries and what an incomplete package does to limits and spread.
- **Price guarantees:** compare a government-guaranteed product against a what-if guarantee calculator and know whether the quote actually posts.
- **Handle distress well:** emergency micro credit, returned payments, supplier holds, recorded denials - each with a visible recovery path.
- **Reconcile credit access:** applications, disbursements, term loans, the operating line, interest, fees, cash, debt and NAV across a clean, a breached and a denied season.

## Where it appears

- **Guided Farm:** the Finance desk with a "Lender" header (rating, borrowing base, next review, covenant lights), the covenant board, the collateral shelf, the package checklist, the guarantee quote card and the distress tray.
- **Manual:** the finance and finance-credit tool groups (`get_lender_status`, `get_credit_status`, `pledge_collateral`, `file_lender_package`) - brief here.
- **AI cockpit:** a job view of underwriting, pledges, releases, package filings and Night covenant checks with codes - brief here.

## Core loop

1. **Notice** the Lender header: a covenant in watch, a review window open, a package document missing, a disbursement pending.
2. **Choose** the move: pledge collateral, release a lien, file a document, request credit, draw the line, record a distress event.
3. **Confirm** after a preview of borrowing base change, covenant effect, fees and rate.
4. **See** the result: collateral shelf updated, package status advanced, credit decision, covenant light updated.
5. **Plan** the review and the repayment on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read lender status | Lender header | - | Rating, base, covenants, review window, pending items |
| What-if a guarantee | Guarantee quote card | Guarantee % | Shows priced effect - labeled as a quote only |
| Request guaranteed credit | Credit card stack | Product, amount | Runs underwriting with the guarantee; posts fee if approved |
| Pledge collateral | Collateral shelf | Asset, loan | Raises the borrowing base; asset marked liened |
| Release a lien | Collateral shelf | Asset | Frees the asset after the loan condition is met |
| File a lender package | Package checklist | Document type | Marks it received; review window advances |
| Draw the operating line | Credit card stack | Amount | Posts cash and debt |
| Request emergency micro | Distress tray | Amount within cap | Short-term credit with a period charge |
| Record a returned payment | Distress tray | Payment | Logs the event and its rating effect |
| Clear a supplier hold | Distress tray | Supplier, evidence | Restores supplier terms if justified |
| Record a credit denial | Distress tray | Application, reason | Keeps denial provenance for later decisions |

- Loan, collateral asset, package document, supplier and application are pickers with context (loan with balance, asset with value and lien state, document with its due date), never typed ids; an asset that is already pledged is grouped under "Pledged" with its lien holder.
- Draw and request amounts are bounded by the borrowing base headroom or the product cap, whole dollars with a $ unit chip and the headroom shown live under the field; the what-if guarantee percentage is a bounded slider (0 to 100%, step 5) that never mutates state.

## Screens and panels

- **Lender header:** rating, borrowing base, eligible collateral, covenants with lights, next review date, pending disbursements, package completeness.
- **Covenant board:** each test with its name, threshold, current value, headroom, status (clear/watch/breach), last Night check, and its remedy if breached.
- **Collateral shelf:** asset rows with type, engine value, advance rate, pledged value, lien holder and release condition.
- **Package checklist:** documents required, received, or missing, each with its due date and effect on limits or spread.
- **Guarantee quote card:** guarantee %, fee quote, what-if rate and limit - with a clear "quote only; not a commitment" label.
- **Distress tray:** events with amount, cause, rating effect and the recovery action.
- **Credit access reconciliation:** a season table of applications, decisions, disbursements, interest, fees and NAV.
- **Empty state:** "No lender relationship yet. Draw the operating line to open the covenant board."

## Feedback and consequences

- **Before commitment:** borrowing base change, covenant headroom after, fee and rate, cash in and debt after.
- **After commitment:** shelf and board updates, disbursement scheduled, ledger receipt, and a journal line ("Pledged the combine; borrowing base up $40,000").
- **Warnings:** covenant watch or breach, package overdue, review window closing, lien on a sale attempt, disbursement pending, distress event.
- **Never hide:** that a guarantee quote is not a credit, which asset backs the base, or that a breach has a fee and a rate step-up.
- **In-dialog receipt:** a pledge, release, package filing or credit request ends on a receipt stage inside the dialog - the borrowing base change, the covenant headroom after, the fee and rate posted, and the journal line - with "Do another" rather than a separate toast.
- **Deal visible before commitment:** the pledge dialog shows the engine value, advance rate and pledged value for the asset, the borrowing base before and after, and the covenant headroom after; the credit request shows the guarantee fee and rate - all before the confirm button.

## Progression and unlocks

- **New player:** the operating line and one covenant - "Draw your first line" then "Pledge one asset".
- **Mid game:** a term loan with a package and a review window, a covenant in watch and a remedy.
- **Later:** guarantees, emergency micro, a denial and recovery, a full season with a clean and a breached cycle.

## Failure and recovery

- "This asset is pledged and cannot be sold until the loan is released." -> name the loan and the release action.
- "The lender package is incomplete; the line is frozen." -> list missing documents with links.
- "A covenant was breached; a fee posted and the rate stepped up." -> show the cure action and the cost.
- "Your credit request was denied: [reason]." -> show the engine reason and the improving action (more collateral, lower debt, a package).
- "The guarantee calculator is a quote; requesting the product is a separate underwriting step." -> link to the request.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Payroll and workers' compensation are posted lines; the lender view shows how they affect the base and the wall.
- Night covenant checks run automatically; the board shows last check and next check.
- No automation pledges or releases collateral for the player.

## Accessibility and comfort

- Keyboard path: Finance desk -> board -> dialog -> confirm; focus trapped and restored.
- No color-only covenant status: light, icon and word with the headroom number.
- Money tabular with units; percentages to one decimal; dates written out.
- The covenant board has a table view; charts of base and debt have text summaries.
- Reduced motion turns off warning pulses and count-ups; values appear final.
- 8th-grade copy; "covenant", "borrowing base", "collateral", "guarantee" and "spread" are explained on first use.
- Keyboard path is complete: Finance desk -> board or shelf row -> dialog -> confirm, with covenant rows focusable in order, focus trapped in the dialog and returned to the row on Escape.
- At 360 px the Lender header, covenant board and collateral shelf stack in one column with no horizontal overflow; row actions and shelf verbs are 44px targets; axe is clean (no serious/critical) on the Lender desk and an open pledge dialog; each covenant row's accessible name matches its visible test, number and status, and clear/watch/breach carries a word, not colour alone.

## Player mental model and learnability

- **Prerequisites:** a loan has terms; a lender can require conditions; assets can secure debt; net worth is not cash.
- **Likely misconception:** that a covenant is a formality, or that a guarantee quote is an approval. The board must show thresholds and headroom, and the quote card must say it is not a commitment; the breach remedy is the correction.
- **First success:** pledging one asset and seeing the borrowing base rise.
- **Teaching order:** operating line -> covenant and headroom -> package and review -> collateral pledge/release -> guarantee quote versus request -> distress and recovery.
- **Safe practice:** practice mode; every credit, pledge and release previewed; what-if never mutates state.

## Usability risks

- **What-if is mistaken for a request** - prevention: the quote card is visually distinct and labeled, with a separate Request button; recovery: the request receipt.
- **A covenant breach is discovered only at Night** - prevention: headroom is visible all day with a watch threshold; recovery: breach card with remedy and cost.
- **A pledged asset is sold by mistake** - prevention: the sale outlet blocks and names the lien; recovery: release then sell.
- **The package's missing document is unclear** - prevention: the checklist lists each document and its effect; recovery: a link to produce it.
- **A covenant value that is not published reads as healthy** - prevention: an unavailable input shows "not published" with status "unknown", never clear; recovery: the board names which input the engine is missing.
- **A release action is disabled with no visible reason** - prevention: a lien that cannot be released says why under the action ("loan balance not zero"); recovery: the loan row links the repayment.
- **A quoted guarantee fee is read as the posted fee** - prevention: the quote card is labeled "quote only" and separated from the request receipt; recovery: the receipt shows the fee that actually posted.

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

- Covenant definitions, thresholds, tests, remedies, waiver fees and rate step-ups are engine rules.
- Eligible collateral, advance rates, borrowing base and lien enforcement are engine authority.
- Underwriting, credit products, guarantee pricing, caps, denial reasons and disbursement timing are engine rules.
- Package requirements, review windows and rollover decisions are engine state.
- NAV computation, ledger postings and invariants are engine state the UI reads.
- Any value the engine does not publish (for example a lender's private approval odds) keeps an honest unavailable state instead of a UI estimate.
