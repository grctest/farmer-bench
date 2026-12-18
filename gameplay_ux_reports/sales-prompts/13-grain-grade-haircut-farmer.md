# Grain grade haircut - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/13-grain-grade-haircut-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - grade, the grade rate and a dollar haircut are now visible per saleable lot, and the post-action receipt itemizes settlement deductions, but the haircut is still never shown as bushels x dollars per grade, there is no discount ladder or grade guide, buyer comparison is explicitly standing-only, and the engine's ranked buyer matrix is reachable as a tool whose ranked table the dashboard never renders.

## What the prompt asks for

- Grade visible on every lot and every quote, with the discount it causes shown as bushels and dollars.
- A short lesson on what moves grade: moisture, test weight, damage, foreign matter, sample grade, contamination.
- Levers before the sale: clean, dry, blend only where legal, route to a buyer with different standards, or hold.
- A settlement ticket with the grade as its own line item, never just a lower total.
- A fair buyer comparison: same lot, same grade, same deductions, side by side.
- One authoritative grade per lot, never two contradictory grades in two panels.
- Guided Farm: a Grade badge on the lot card, the elevator offer card, an "improve before you sell" suggestion, and the ticket.
- Manual: the spot sale form, buyer matrix, grain handling tools and Records -> Crops -> Grade guide.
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
| Grade on every lot | yes | yes | no | `LotGrade` in the lot table (`market-depth.tsx:167-180`, rows `market-depth.tsx:322-348`); sale-wizard lot rows carry grade (`grain-sale-wizard.tsx:199-209`); the trace groups tool names only (`decision-trace.ts:175-246`). |
| Grade on every quote | partial | partial | no | Net quote and a dollar haircut per lot (`market-depth.tsx:221-226`); buyer comparison rows carry the buyer's band and score, not the lot grade (`market-depth.tsx:642-670`). |
| Grade badge with a short cause | partial | partial | no | Grade plus PHI and wet-hour tags (`market-depth.tsx:167-180`); the only cause text is the grade name inside Quality detail (`lot-quality.ts:57-64`). |
| Grade drivers with values and bands | partial | partial | no | Factor list (`lot-quality.ts:51-254`); gauges (`lot-quality.ts:277-337`); bands exist only for wet holding (engine limit) and test weight (catalog typical); moisture is a 25% display scale (`lot-quality.ts:290-299`). |
| Discount as bushels and dollars | partial | partial | no | Haircut as $/unit (`market-depth.tsx:182-190`); grade rate as % plus one `Haircut (engine quote)` row (`sale-estimate.ts:48-56`, `sale-estimate.ts:106-114`); no bushel total. |
| Discount ladder Grade 1 to sample grade | no | no | no | Only Base / Grade / Standing / Net (`sale-estimate.ts:122-136`); a grade-ladder pattern exists outside grain (e.g. `florist-bench.tsx:497-520`), but not for grain. |
| Improve levers (clean, dry, blend, route, hold) | partial | partial | no | Dry action (`action-catalog.ts:834-840`); no grain cleaning or blending tool - the only clean is a feedlot pen (`action-catalog.ts:150-154`); routing is not projected (`haul-plan.ts:131-147`). |
| Buyer comparison on the same lot | partial | partial | no | The net-by-buyer table exists (`market-depth.tsx:593-690`) but states standing is the only modelled difference (`market-depth.tsx:685-689`). |
| Rank-buyers route | partial | partial | no | `Rank buyers` opens `get_elevator_matrix` prefilled with the lot (`destination-board.tsx:169-186`, wired `settlement-desk.tsx:224-245`, `settlement-desk.tsx:407-411`); the tool's `destinations` array is rendered nowhere. |
| Settlement ticket grade line | partial | partial | no | Sale preview has `Grade discount` (`sale-estimate.ts:48-56`); the post-action receipt itemizes settlement details (`action-dialog.tsx:985-1008`, `settlement-preview.ts:37-50`); the settlement desk collapses record fields into one Discount (`settlement-desk.tsx:60-66`, `settlement-desk.tsx:115-144`); the persisted receipt carries net only (`protocol.ts:1457-1464`). |
| Ticket reconciliation | yes | yes | no | `reconcileTicket` compares net with posted (`ticket-reconcile.ts:41-65`) and the mismatch is shown with advice (`settlement-desk.tsx:578-626`). |
| Sample request with cost and wait | partial | partial | no | `sample_lot` exists (`action-catalog.ts:915-920`) but samples identity evidence, not test weight or protein (`markets-specialty.ts:617-689`); the inspection quote (`logistics.ts:2256-2330`) is not on the elevator card. |
| Grade guide in Records | no | no | no | Records is an id index (`records-dialog.tsx:36-39`, `records-dialog.tsx:116-118`); only glossary entries exist (`glossary.ts:145-156`). |
| One authoritative grade | partial | partial | no | Separate projections `SaleableLotView.grade` (`protocol.ts:1164-1196`) and `StorageLotView.grade` (`protocol.ts:1550-1592`); no grade source or sampled day; the engine can reconcile (`grade-discounts.ts:93-107`) but the UI does not. |
| Unsampled lot never reads as a zero discount | partial | partial | no | `lot.grade ?? 'ungraded'` (`market-depth.tsx:170`) and a haircut is computed regardless (`sale-estimate.ts:39`); the moisture gate can say `No moisture reading` (`sale-estimate.ts:243-249`). |
| Empty state for unsampled grain | no | no | no | Only `No saleable lots in storage.` (`market-depth.tsx:265-266`); no "not sampled" state. |

## Gaps

- No compact grade badge with a cause: the row shows grade plus PHI/wet tags, and the reasons sit two disclosures down (`market-depth.tsx:167-180`, `market-depth.tsx:124-165`).
- The haircut is still not decomposed per grade: the player sees a percent and a single `Haircut (engine quote)` row, never `$0.18/bu x 1,000 bu = $180` (`sale-estimate.ts:36-144`, `market-depth.tsx:182-190`).
- No discount ladder: the engine owns a named-grade table (`grade-discounts.ts:15-67`) and only the applied rate reaches the lot (`observe-views.ts:1285-1293`).
- Buyer comparison is a standing ranking, not a grade comparison; the footnote says so in plain words (`market-depth.tsx:685-689`).
- The ranked elevator matrix is now one click away but its result is still not projected: the tool returns per-buyer premium, basis, discount, drying, transport and queue (`logistics.ts:913-931`), while the destination board only renders the chosen buyer's summary and says the ranking is not on the board (`destination-board.tsx:169-193`).
- No grain cleaning or legal blending action; storage offers dry, store, move, aerate, prep and refuel (`action-fields.ts:181-193`).
- The settlement desk's ticket inspector still merges grade, moisture, dockage and fees into one `Discount` row (`settlement-desk.tsx:60-66`, `settlement-desk.tsx:115-144`), although the action receipt after `settle_elevator` is now itemized (`action-dialog.tsx:985-1008`).
- `sample_lot` is labelled `Test weight, protein and quality` (`action-catalog.ts:915-920`) but the engine handler samples identity evidence for specialty programmes (`markets-specialty.ts:617-689`); a second, unlinked quality reading is still possible with no authority label.
- There is no Records -> Crops -> Grade guide; the Records dialog lists ids for forms (`records-dialog.tsx:36-39`, `records-dialog.tsx:116-118`).
- An ungraded lot still shows a net quote and a haircut, so "no sample" reads as a discount of some size (`sale-estimate.ts:39`, `market-depth.tsx:221-226`).
- A grade the table does not recognise silently takes the 5% default haircut (`elevator.ts:322-324`, `grade-discounts.ts:75`) with no "unknown grade" word in the UI.
- The guided sale preview ignores the quantity the player types: `estimateSale(lot)` always prices the whole lot (`grain-sale-wizard.tsx:71`, `grain-sale-wizard.tsx:128-132`, `sale-estimate.ts:40-41`), while the subtitle shows the typed quantity (`grain-sale-wizard.tsx:129`).
- The quantity control is not the specified whole-bushel stepper: `min=0`, `step=any`, default the lot (`grain-sale-wizard.tsx:219-228`); the haul wizard's quantity has no maximum at all (`haul-settle-wizard.tsx:201-210`).
- The comparison-lot picker shows only `lotId · cropId · quantity unit` (`market-desk.tsx:1271-1286`), not grade and net as the prompt requires.

## Proposed UX

- **Grade chip** on every lot row and in the sell dialog lot list: `Grade 2 · low test weight` with a small probe icon. Clicking opens one **Grade drawer** instead of a new desk.
- **Grade drawer**, in order: (1) the governing grade with source, sample id and day (`Elevator sample · day 146`); (2) a factor table; (3) the discount ladder; (4) improve; (5) buyers; (6) a short guide.
- **Factor table** columns: Factor | Value | Band | Effect | Source. Rows for moisture, test weight, damage/cracked, foreign matter/dockage, sample grade, mycotoxin, wet holding and PHI, each with a unit and a word (`within`, `above`, `reject`); colour is secondary.
- **Discount ladder** as a real table: Grade | Haircut | $/bu on this lot | Total on N bu, with the player's rung marked and a worked example `1,000 bu x -$0.18 = -$180`. Rows are bounded to published grades; unpublished rungs read `not published`.
- **Improve section**, one row per lever with cost, expected grade and break-even: `Dry to 15% · about $95 fuel · likely Grade 1 · break-even 380 bu`. `Clean` and `Blend` appear only when the engine has the action; otherwise they are greyed with the reason.
- **Buyer comparison** inside the drawer: Buyer | Grade basis | Headline | Grade adj. | Other deductions | Net/bu | Net total, fed by the ranked matrix instead of the standing multiplier, with a footnote separating engine-computed columns from estimates.
- **Sell dialog deal block** before Review, in ticket order: Grade | Gross at grade | Discount line | Fees | Net. Rows carry grade and net, and the quantity is a whole-bushel stepper bounded 1 to the lot with the lot total as default; the ticket must re-price on every quantity change.
- **Unsampled state:** `Not sampled - no grade or discount yet`, an empty discount cell (never 0), and `Sample · $X · Y days` on the row.
- **Post-sale receipt** keeps the deal lines and adds `Estimated $X -> settled $Y`, with the difference attributed (`grade 2 vs expected 1`, `-2 bu dockage`). It stays until dismissed.
- **Grade guide** as the drawer's last expandable section: what each grade means, common causes, what a farmer can do, and what the buyer's standard is.
- **Primary flow:** harvest -> lot chip -> open the drawer -> read factors and ladder -> sample or dry -> compare buyers -> Sell -> deal block -> ticket -> receipt with estimate versus actual.

## Data and server needs

- Project `get_elevator_matrix` into `TurnContext` (rank, per-buyer grade standards, drying, grade and moisture discounts, freight, queue) instead of leaving the ranked array inside a tool result (`logistics.ts:913-931`).
- Publish the grade haircut table and the crop's grade bands so the ladder renders without re-deriving economics (engine source `grade-discounts.ts:15-67`).
- Add a grade authority field to `SaleableLotView` (source, sample id, sampled day) so one grade can be labelled as governing (`protocol.ts:1164-1196`).
- Project the sample result (grade, factors, lab, day, cost) and link it to the lot so a retest replaces rather than duplicates a grade.
- Split the settlement details into `gradeDiscountCents` per bushel and total (the key is already recognised, `settlement-preview.ts:88-118`).
- Provide a bushel-based discount total for the estimate, or the quantity on the discount row.
- Provide cleaning and legal blending tools, or an explicit unavailable reason for each.

## Accessibility

- Grade is a letter or number plus a word, never colour alone; the chip's accessible name is the visible cause (`Grade 2, low test weight`).
- The ladder is a `<table>` with `<th scope>` headers and a caption naming the lot and quantity; every row is keyboard reachable (the lot table already uses scoped headers, `market-depth.tsx:290-310`).
- Every discount gives `$` and `¢/bu` with a unit and the bushel count it applies to.
- The ticket is announced line by line through the labelled `SettlementTicket` region (`game-flows.tsx:104-137`).
- Plain-language mode links test weight, foreign matter and sample grade to the existing glossary entries (`glossary.ts:118-156`).
- Keyboard path: lot row -> Grade -> Sample/Dry -> Compare buyers -> Sell -> Review -> receipt; focus starts on the lot picker and returns to the lot row on close.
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
- **A disabled Sell with an invisible reason** - prevention: the gate names the check in text (`sale-gate-banner.tsx:66-140`); recovery: the dialog offers sample, another buyer or hold.
- **Trust risk - a grade with no source** - prevention: every grade names its source and day; recovery: missing data reads `not published`, never `Grade 1`.
- **Trust risk - a preview that does not match the typed quantity** - prevention: the deal block re-prices on quantity change and labels estimates; recovery: the receipt shows the settled quantity and net side by side.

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

- How grade is formed on the lot and which grade helper reaches settlement (`crop-completion-harvest.ts:1446-1463`; `grade-discounts.ts:93-107`).
- The elevator settlement ticket and the discount schedule data (`elevator.ts:922-1005`).
- Per-buyer standards, the spot sale path and the elevator matrix ranking (`logistics.ts:792-935`).
- Any recalibration of grade discounts.
