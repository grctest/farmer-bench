# Grain grade haircut - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/13-grain-grade-haircut-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - grade and the rate behind the haircut are already on every saleable lot and inside the sale estimate, but the discount is never shown as bushels and dollars per grade, there is no discount ladder or grade guide, buyer comparison only varies standing rather than grade standards, and the elevator's own grade-and-dockage matrix is explicitly not projected into the dashboard.

## What the prompt asks for

- Grade visible on every lot and every quote, with the discount it causes shown as bushels and dollars.
- A short lesson on what moves grade: moisture, test weight, damage, foreign matter, sample grade, contamination.
- Levers before the sale: clean, dry, blend only where legal, route to a buyer with different standards, or hold.
- A settlement ticket with the grade as its own line item, never just a lower total.
- A fair buyer comparison: same lot, same grade, same deductions, side by side.
- One authoritative grade per lot, never two contradictory grades in two panels.
- Guided Farm: a Grade badge on the lot card, the elevator offer card, an "improve before you sell" suggestion, and the ticket.
- Manual: the spot sale form, buyer matrix, grain handling tools and Records → Crops → Grade guide.
- AI cockpit: a decision card that reads grade, compares buyers and chooses clean, dry, hold or sell.
- Sell dialog: rows carry grade and net (never a bare id), quantity is a bounded whole-bushel stepper defaulted to the lot, and the sample request states cost and wait on its button.
- Screens: grade badge, grade panel, discount ladder, buyer comparison, settlement ticket, grade guide, and an unsampled empty state.
- Feedback: expected grade with uncertainty, actual grade attributed after the sale, before/after grade on cleaning or drying, every deduction named, defects flagged rather than duplicated.
- An in-dialog receipt with the estimate-to-actual difference attributed there, not in a toast.
- Progression, failure and recovery, worker/automation hooks, accessibility, and the five lens sections.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grade on every lot | yes | yes | no | Grade cell in `SaleableLots` (`market-depth.tsx:121-134`) and lot rows in the sale wizard (`grain-sale-wizard.tsx:196-198`); the AI trace names tools, not grades (`decision-trace.ts:99-117`). |
| Grade on every quote | partial | partial | no | Buyer rows show the buyer's band and score, not the lot grade (`market-depth.tsx:339-361`); the net quote line carries no grade (`market-depth.tsx:135-137`). |
| Grade badge with a short cause | partial | partial | no | Reason lines live inside Quality detail (`market-depth.tsx:172-200`; `lot-quality.ts:55-62`); the lot cell is a bare value. |
| Grade drivers with values and bands | partial | partial | no | `lotQuality` lists moisture, test weight, protein, dockage, mycotoxin, wet holding, PHI and sample grade (`lot-quality.ts:37-252`); gauges cover wet holding, moisture, test weight, mycotoxin and dockage (`lot-quality.ts:274-334`); no per-factor band or ceiling. |
| Discount as bushels and dollars | partial | partial | no | Rate as a percent (`sale-estimate.ts:47-55`) and one `Haircut (engine quote)` line in $/unit (`sale-estimate.ts:105-113`); no total and no bushel figure. |
| Discount ladder Grade 1 to sample grade | no | no | no | Only Base / Grade / Standing / Net (`sale-estimate.ts:121-135`). |
| Improve levers (clean, dry, blend, route, hold) | partial | partial | no | Dry is a catalog action (`action-catalog.ts:829-836`); no grain-cleaning or blending tool (`action-fields.ts:181-193`); routing is not projected (`haul-plan.ts:129-141`). |
| Buyer comparison on the same lot | partial | partial | no | Net-by-buyer table (`market-depth.tsx:316-381`) scales standing only (`lot-quality.ts:342-364`; `market-depth.tsx:376-380`). |
| Settlement ticket grade line | partial | partial | no | `settlementPreview` maps `gradeDiscountCents` (`settlement-preview.ts:62-92`); the desk receipt collapses it into `Discount` (`settlement-desk.tsx:55-61`, `settlement-desk.tsx:110-134`). |
| Ticket reconciliation | yes | yes | no | `reconcileTicket` compares net with posted (`ticket-reconcile.ts:36-72`) and the mismatch is shown with advice (`settlement-desk.tsx:550-601`). |
| Sample request | partial | partial | no | `sample_lot` action (`action-catalog.ts:911-916`); no elevator-card sample, and no cost or wait on the button. |
| Grade guide in Records | no | no | no | Glossary term only (`glossary.ts:144-149`); the Records dialog is an id list (`records-dialog.tsx:20-30`). |
| One authoritative grade | partial | partial | no | `SaleableLotView.grade` (`protocol.ts:1060-1092`) and `StorageLotView.grade` (`protocol.ts:1441-1481`) are separate projections; a sample or elevator inspection adds more. |
| Unsampled lot never reads as a zero discount | partial | partial | no | `lot.grade ?? 'ungraded'` (`market-depth.tsx:122`) and a haircut is computed regardless (`sale-estimate.ts:38-40`). |
| Empty state for unsampled grain | no | no | no | Only `No saleable lots in storage` (`market-depth.tsx:78-80`); no unsampled-lot state. |

## Gaps

- No compact grade badge with a cause: the grade is one cell and the reasons sit two disclosures down (`market-depth.tsx:121-134`, `market-depth.tsx:172-200`).
- The haircut is not decomposed: the player sees a percent and a single `Haircut (engine quote)` line, never `$0.18/bu × 1,000 bu = $180` (`sale-estimate.ts:47-55`, `sale-estimate.ts:105-113`).
- No discount ladder: the engine owns the per-grade table (`grade-discounts.ts:21-73`) but only the applied rate reaches the lot (`observe-views.ts:1272-1283`).
- Buyer comparison is a standing ranking, not a grade comparison; every buyer is assumed to apply the same grade and deductions (`market-depth.tsx:376-380`).
- The real ranked matrix (basis, premium, drying, freight, queue, grade and moisture discounts) lives in `get_elevator_matrix` but is not projected, and the board says so (`haul-plan.ts:129-141`; `destination-board.tsx:150-156`).
- No grain cleaning or legal blending action; storage offers dry, store, move, aerate and prep only (`action-fields.ts:181-193`).
- The settlement receipt merges grade into a generic Discount row and never shows $/bu and the total deduction together (`settlement-desk.tsx:55-61`).
- `sample_lot` is a generic form with no linked result: a second grade can appear with no authority label (`action-catalog.ts:911-916`; `action-fields.ts:770-777`).
- There is no Records → Crops → Grade guide; the Records dialog lists ids for forms (`records-dialog.tsx:20-30`).
- An ungraded lot still shows a net quote and a haircut, so "no sample" reads as a discount of some size (`sale-estimate.ts:38-40`).

## Proposed UX

- **Grade chip** on every lot row and in the sell dialog lot list: `Grade 2 · low test weight` with a small probe icon. Clicking opens one **Grade drawer** instead of a new desk.
- **Grade drawer**, in order: (1) the governing grade with source, sample id and day (`Elevator sample · day 146`); (2) a factor table; (3) the discount ladder; (4) improve; (5) buyers; (6) a short guide.
- **Factor table** columns: Factor | Value | Band | Effect | Source. Rows for moisture, test weight, damage/cracked, foreign matter/dockage, sample grade, mycotoxin, wet holding and PHI, each with a unit and a word (`within`, `above`, `reject`); colour is secondary.
- **Discount ladder** as a real table: Grade | Haircut | $/bu on this lot | Total on N bu, with the player's rung marked and a worked example `1,000 bu × -$0.18 = -$180`. Rows are bounded to published grades; unpublished rungs read `not published`.
- **Improve section**, one row per lever with cost, expected grade and break-even: `Dry to 15% · about $95 fuel · likely Grade 1 · break-even 380 bu`. `Clean` and `Blend` appear only when the engine has the action; otherwise they are greyed with the reason.
- **Buyer comparison** inside the drawer: Buyer | Grade basis | Headline | Grade adj. | Other deductions | Net/bu | Net total, with a footnote separating engine-computed columns from estimates.
- **Sell dialog deal block** before Review, in ticket order: Grade | Gross at grade | Discount line | Fees | Net. Each lot row shows grade and net, and the quantity is a whole-bushel stepper bounded 1 to the lot with the lot total as default.
- **Unsampled state:** `Not sampled - no grade or discount yet`, an empty discount cell (never 0), and `Sample · $X · Y days` on the row.
- **Post-sale receipt** keeps the deal lines and adds `Estimated $X → settled $Y`, with the difference attributed (`grade 2 vs expected 1`, `-2 bu dockage`). It stays until dismissed.
- **Grade guide** as the drawer's last expandable section: what each grade means, common causes, what a farmer can do, and what the buyer's standard is.
- **Primary flow:** harvest → lot chip → open the drawer → read factors and ladder → sample or dry → compare buyers → Sell → deal block → ticket → receipt with estimate versus actual.

## Data and server needs

- Project `get_elevator_matrix` into `TurnContext` (rank, per-buyer grade standards, drying, grade and moisture discounts, freight, queue) instead of only declaring it not published (`haul-plan.ts:129-141`).
- Publish the grade haircut table and the crop's grade bands so the ladder renders without re-deriving economics (engine source today: `grade-discounts.ts:21-73`).
- Add a grade authority field to `SaleableLotView` (source, sample id, sampled day) so one grade can be labelled as governing (`protocol.ts:1060-1092`).
- Project the sample result (grade, factors, lab, day, cost) and link it to the lot so a retest replaces rather than duplicates a grade.
- Split the settlement details into `gradeDiscountCents` per bushel and total (the key is already recognised, `settlement-preview.ts:62-92`).
- Provide a bushel-based discount total for the estimate, or the quantity on the discount row.
- Provide cleaning and legal blending tools, or an explicit unavailable reason for each.

## Accessibility

- Grade is a letter or number plus a word, never colour alone; the chip's accessible name is the visible cause (`Grade 2, low test weight`).
- The ladder is a `<table>` with `<th scope>` headers and a caption naming the lot and quantity; every row is keyboard reachable.
- Every discount gives `$` and `¢/bu` with a unit and the bushel count it applies to.
- The ticket is announced line by line through the existing labelled `SettlementTicket` region (`game-flows.tsx:103-137`).
- Plain-language mode links test weight, foreign matter and sample grade to the existing glossary entries (`glossary.ts:120`, `glossary.ts:134`, `glossary.ts:151`).
- Keyboard path: lot row → Grade → Sample/Dry → Compare buyers → Sell → Review → receipt; focus starts on the lot picker and returns to the lot row on close.
- At 360 px the ladder and buyer table stack into labelled cards with no horizontal overflow; chips and rows are at least 44 px; axe has no serious or critical violations with the drawer and sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and has seen a moisture or test-weight number.
- **Likely misconception:** grade is fixed and the buyer's lower total is arbitrary. The factor table must show each driver, its band and the exact discount line.
- **First success:** read one lot's grade and drivers, compare two buyers on the same lot, and see the discount as its own ticket line.
- **Teaching order:** grade chip, factor table, discount ladder, buyer comparison, then sample or dry to improve.
- **Safe practice:** the drawer and buyer table are read-only; sampling and drying show cost and expected grade before commitment.

## Usability risks

- **Two grades for one lot** - prevention: one grade is labelled `Governing grade` with its source and day, and other views show it as a reference, never a second headline; recovery: a `Report a disagreement` action files the difference instead of displaying both.
- **Blending away a premium lot** - prevention: any blend shows the grade and value lost before confirmation; recovery: the note explains how to split lots next time.
- **Ignoring the discount until the ticket** - prevention: the estimated discount appears on the lot row and in the deal block; recovery: the ticket itemizes every deduction and the receipt attributes the difference.
- **An unsampled lot read as a zero discount** - prevention: `Not sampled`, no discount figure and no band price; recovery: the sample button sits on the same row with cost and wait.
- **A disabled Sell with an invisible reason** - prevention: the gate names the check in text (`sale-gate-banner.tsx:57-90`); recovery: the dialog offers sample, another buyer or hold.
- **Trust risk - a grade with no source** - prevention: every grade names its source and day; recovery: missing data reads `not published`, never `Grade 1`.

## Emotional experience and pacing

- **Before:** optimism about the crop.
- **During:** the sample lands; a lower grade should deflate a little, not feel random, because each factor is visible.
- **After:** agency - dry, sample, route or hold are real levers with costs.
- **Peak and ending:** comparing buyers on one lot is the peak; the settlement ticket with the grade line is the ending. Remove the feeling that the buyer can invent a number.

## Juice and feedback moments

- **Grade chip** (level 1): the chip appears with the cause and a small probe icon; reduced motion: same; sound: none.
- **Sample result** (level 2): factors fill in one by one with value and band, then the ladder marks the rung; reduced motion: all at once; sound: none.
- **Settlement ticket** (level 3, milestone only, once per first downgrade): the grade discount line reveals before the net; reduced motion: full ticket; sound: none.

## Open questions

- Do students act on the discount ladder, or only on the final price?
- Is drying or cleaning usually worth it in the first season, and does the break-even line teach that?
- Does a per-buyer grade standard teach "route the lot" better than a single standing multiplier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows a grade, its source and the factors behind it.
- [ ] The discount appears as its own line on the settlement ticket with $/bu and total.
- [ ] Buyer comparison uses the same lot and shows every deduction, marking which are estimates.
- [ ] The same lot never displays two conflicting grades in different panels.
- [ ] Improvement actions show cost, expected grade and break-even before commitment.
- [ ] An unsampled lot shows no discount and cannot be sold as if it had one.
- [ ] No raw tool name, JSON or lot id appears on the grade panel, buyer comparison or ticket; an id appears only in a hover title where it disambiguates two lots.
- [ ] The sell dialog shows grade, discount, fees and net before Review and ends in a receipt that stays until dismissed.
- [ ] Every ladder number is bounded, labelled ($/bu and total for a stated bushel count), and the worked example states its quantity.
- [ ] At 360 px the ladder and comparison have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.

## Core dependencies (out of scope)

- How grade is formed on the lot and which grade helper reaches settlement (`crop-completion-harvest.ts:1462-1482`; `grade-discounts.ts:99-113`).
- The elevator settlement ticket and the discount schedule data (`grade-discounts.ts:21-73`).
- Per-buyer standards, the spot sale path and the elevator matrix ranking (`haul-plan.ts:129-141`).
- Any recalibration of grade discounts.
