# Grain grade haircut - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/13-grain-grade-haircut-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - saleable lots project a grade, a flat quality list and a combined grade/standing haircut, and the engine builds an itemized elevator ticket, but no screen shows factor bands, the discount ladder or a working buyer comparison, and nothing reconciles the lot-card grade with the grade that settles.

## What the prompt asks for

- Grade visible on every lot and every quote, with the discount expressed in bushels and dollars.
- Teach what moves grade: moisture, test weight, damage, foreign matter, sample grade, contamination.
- Pre-sale levers: clean, dry, blend only where legal, route to a different buyer, or hold.
- A settlement ticket with its own grade line, never just a smaller total.
- Fair buyer comparison: the same lot, the same grade, the same deductions.
- One authoritative grade per lot - never two contradictory grades in two panels.
- A grade badge, grade panel, discount ladder, buyer comparison, grade guide and an empty state.
- Post-sale attribution: the actual buyer grade and the difference from the estimate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grade shown per lot | partial | partial | partial | Market desk `SaleableLots` Grade column (`components/game/market-depth.tsx:87,119`); haul wizard lot list (`haul-settle-wizard.tsx:156-160`); tool previews only in Manual. |
| Grade badge with a cause | no | no | no | Grade cell is the bare string or `ungraded` (`market-depth.tsx:119`); PHI and wet-holding get separate markers (`:123-130`). |
| Grade panel with factor values and bands | partial | no | no | Collapsed "Quality detail" list (`market-depth.tsx:169-197`) fed by `lotQuality` (`game/lot-quality.ts:37-244`); values are unbanded lines. |
| Discount as $/bu and as a total | partial | partial | no | Haircut column base-minus-net (`market-depth.tsx:135-148`); one combined "Grade / standing haircut" row (`game/sale-estimate.ts:22-30`); grade rate only as `-x%` (`lot-quality.ts:55-62`). |
| Discount ladder by grade | no | no | no | No component reads `GRADE_DISCOUNTS` (`engine/grade-discounts.ts`); `get_quality_schedule` returns it but has no screen (`tools/registry/quotes.ts:371-430`). |
| Buyer comparison on one lot | no | partial | no | `get_elevator_matrix` ranks haul destinations with dockage lines but is a tool output only (`tools/registry/logistics.ts:801-806`); `buyerComparison` exists (`lot-quality.ts:321-343`) but `BuyerBoard` is rendered without a lot (`components/game/market-desk.tsx:700-703`), so the table never appears. |
| Clean/dry improvement levers | partial | partial | no | `manage_storage action=dry_batch` (`tools/registry/storage.ts:2340-2400`); no grain-cleaning tool in the registry; no cost-versus-grade comparison. |
| Settlement ticket with a grade line | partial | partial | no | `ActionDialog` derives a ticket from preview details (`action-dialog.tsx:264-303`) with a `Grade discount` label (`settlement-preview.ts:54-70`); `SettlementTicketBoard` is never mounted (`market-depth.tsx:397-457`, `market-desk.tsx:705-710`). |
| Grade guide | partial | partial | no | Glossary entries for grade, sample grade, dockage, test weight, protein (`game/glossary.ts:92-132`); no guide page. |
| One authoritative grade | no | no | no | Lot card shows the projected grade (`observe-views.ts:876-883,918-924`) while settlement re-grades with bin mixing and inspection (`logistics.ts:1728-1739`); no reconciliation. |
| Post-sale attribution | partial | partial | no | Settle result details carry `grade`, `gradeDiscountCents`, `moistureSpreadPts` (`logistics.ts:2100-2106`), shown as a grouped details list (`preview-ticket.tsx:104-123`). |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview or transcript covers part of it; no = nothing in that mode.

## Gaps

- Per-lot grade exists only in the Market desk table; `HoldingsCard` aggregates inventory by product (`components/play/holdings-card.tsx:119-138`), so two lots of one product at different grades collapse into one row and a grade disagreement cannot even be seen.
- `lotQuality` mixes engine values with display heuristics (test weight gauge max 60, moisture max 25) without naming which is a band and which is a limit (`game/lot-quality.ts:259-313`); only wet holding is labelled "engine limit".
- The discount is never shown as a grade-specific dollar figure: the lot card shows base-minus-net, and `estimateSale` folds grade and buyer standing into a single debit row (`sale-estimate.ts:22-30`).
- The per-buyer comparison table is dead code in practice (the elevator matrix tool above is the only buyer ranking, and it lives in tool output): `BuyerBoard` accepts an optional `lot` (`market-depth.tsx:252-264`) but `MarketDesk` never passes it (`market-desk.tsx:700-703`), and it models only the standing multiplier, not buyer grade standards.
- `SettlementTicketBoard` (`market-depth.tsx:397-457`) is only reachable through `MarketingSignals` with a `settlementDetails` prop (`market-depth.tsx:459-464,586-589`), and the Market desk passes none (`market-desk.tsx:705-710`).
- The grade that settles can differ from the lot card with no warning: bin mixing steps the grade down (`logistics.ts:1728-1739`), a revealed inspection defect downgrades it, and a PHI breach stamps sample grade at harvest (`crop-completion-harvest.ts:643-668`).
- `priceSourceId` is projected (`observe-views.ts:939`) but rendered as a raw id with no plain sentence (`lot-quality.ts:236-242`).
- No improvement comparison: drying cost and expected output exist in the estimate (`storage.ts:2150-2320`) but are never weighed against the grade discount.
- `sample_lot` is an identity-evidence sample (`markets-specialty.ts:625-706`), not a grade sample, and `quote_elevator_inspection` is read-only defect pricing (`logistics.ts:2242-2306`); neither closes the loop to a grade estimate.

## Proposed UX

- **Lot grade chip** on each `SaleableLots` row and haul-wizard row: `Grade 2 · low test weight`, tone from the worst factor, with the `$/bu` haircut beside it. Clicking opens a Grade drawer; the row keeps `Sell` as a separate verb.
- **Grade drawer** (right-side sheet, one lot): authoritative grade header with source and as-of day (`Grade 2 · elevator sample · day 42`), then a factors table `Factor | Value | Band | Effect` built from the same list `lotQuality` already assembles, then the ladder, then "Improve before you sell".
- **Discount ladder**: a real table, `Grade 1..sample`, with the crop's rate, `$/bu`, and `$` on this lot's quantity; one worked example on 1,000 bu below the table; the lot's row highlighted. Fed by the canonical table the `get_quality_schedule` tool already returns.
- **Buyer comparison**: pass the selected lot to `BuyerBoard`; columns `Buyer | Headline bid | Grade adjustment | Other deductions | Net/bu | Net total`, sorted by net, with the note "grade standards are shared today; standing is the only modelled difference" until buyer standards exist.
- **Sale preview**: keep base, grade, moisture, standing and fees as separate lines, each with `$/bu` and total, an `estimate` tag on every projected line, and a "what could change my grade" link back to the drawer.
- **Settlement ticket**: mount `SettlementTicketBoard` on the Market and Settlement desks; grade appears as its own adjustment with per-bushel and total; after settlement, a reconciliation row `Lot card Grade 1 -> settled Grade 2 (bin mixing +1 step)` with a `Report a disagreement` button that copies lot id and both values.
- **Grade guide** tab in the Market desk (or Records): what each grade means, the common causes, and what a farmer can do - prose first, ladder second.
- **Empty state**: "No grain sampled yet. Harvest or open a stored lot to see its grade." with a link to the Storage desk.

Primary flow: Market -> Saleable lots -> pick a lot -> Grade drawer (factors, ladder) -> compare buyers -> open dry or sell preview -> confirm -> settlement ticket with the grade line -> reconciliation row.

## Data and server needs

- Extend `SaleableLotView` (`_elysia/app/src/protocol.ts:644-676`) with `gradeFactors` (name, value, band, source), `gradeDiscountCentsPerUnit`, `gradeDiscountTotalCents` and `settledGradePreview` from the same effective-grade path settlement uses.
- Project the crop discount ladder and test-weight bands into a Market desk slice; `get_quality_schedule` already reads them from the canonical tables (`quotes.ts:371-430`).
- Add buyer grade standards to `CounterpartyStandingView` (`protocol.ts:711-717`) when the engine has them; until then the comparison must say it does not.
- Pass the most recent settlement ticket lines (already in `settle_elevator` result details) into `MarketDesk` so `SettlementTicketBoard` can render, or add a bounded `recentSettlements` slice to `SalesDeskView`.
- Add a drying/cleaning estimate record with cost, expected grade and break-even, reusing `estimateDrying` (`engine/drying.ts:455`).
- Add a disagreement record or route so a reported mismatch has a destination rather than a dead button.
- Keep grade formation and all discount tables server-side; the client only formats.

## Accessibility

- Grade is always text plus letter (`Grade 2`), with tone colour secondary, matching `TONE_CLASS` (`market-depth.tsx:44-50`); never a colour-only chip.
- The ladder is a table with `scope="col"` headers and a caption naming the crop and the quantity basis; the drawer is reachable by keyboard and returns focus to the lot row.
- Every money line shows `$/bu` and the total for a stated quantity; units are spelled (`bu`, `lb/bu`, `%`, `$`).
- Ticket lines are a description list read line by line; the estimate marker is text (`estimate`), not italics alone (`preview-ticket.tsx:125-137`).
- Plain-language mode links test weight, foreign matter and sample grade to the existing glossary entries (`glossary.ts:92-132`).
- No animation is required to read the grade; reduced motion changes nothing.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and seen a moisture or test-weight number; grade is the name for the combination of those factors.
- **Likely misconception:** grade is fixed and the buyer's lower total is arbitrary - and, second, that the lot card's `net quote` is what the check will pay. The drawer must show each factor, its band and the exact discount line, and the preview must say it is an estimate until the buyer's sample settles.
- **First success:** open one lot's grade, compare two buyers on that lot, and see the grade discount as its own line on the ticket.
- **Teaching order:** grade chip -> factors -> ladder -> buyer comparison -> drying or cleaning to improve. Improvement levers appear after the first downgrade has been seen, not before.
- **Safe practice:** the drawer and ladder are read-only, drying previews cost and expected grade before commitment, and a `Practice, unranked` run lets the student sample and route a lot without a ranked consequence.

## Usability risks

- **Seeing two grades for one lot** - prevention: one authoritative grade source is labelled with its origin and as-of day, and no panel prints a second number; recovery: the reconciliation row explains a settled difference and the `Report a disagreement` action flags the rest.
- **Blending away a premium lot** - prevention: the bin-mixing warning already names the dockage (`lot-quality.ts:246-249`); add the value lost before the merge; recovery: split lots next time, with the note kept on the panel.
- **Ignoring the discount until the ticket** - prevention: the grade-specific discount appears on the lot row, not just the combined haircut; recovery: the ticket itemizes every deduction.
- **Trust risk - the estimate read as the settled grade** - prevention: the pre-sale grade is labelled an estimate ("likely Grade 2; a sample may come back Grade 3") with `$/bu` and total `$` for a stated quantity; recovery: the ticket shows the buyer's actual grade and the delta, attributed.

## Emotional experience and pacing

- **Before:** optimism about the crop, a little pride in the sample.
- **During:** the probe result lands - a small deflation if the grade is lower than hoped, delivered as arithmetic rather than judgement; factors fill in calmly.
- **After:** agency - clean, dry, route or hold are real levers, and each has a visible cost.
- **Peak and ending:** the buyer comparison on one lot is the peak; the settlement ticket with the grade line and its reconciliation is the ending. Remove the feeling that the buyer can invent a number.

## Juice and feedback moments

- **Grade chip** (level 1): the grade and cause appear with a single soft emphasis; reduced motion: same; sound: none.
- **Factor reveal** (level 2): factors fill one by one with values and bands, ending on the authoritative grade; reduced motion: all at once; sound: none.
- **Settlement ticket** (level 3 at the first elevator sale, level 2 thereafter): the grade line reveals before the net, and the reconciliation row lands last; reduced motion: full ticket; sound: none.
- **AI cockpit grade decision** (level 0-1): the model reading grade, comparing buyers and choosing dry, hold or sell appears as static chips with the `AI` autonomy label; no celebration; sound: none.

## Open questions

- Do students act on the discount ladder, or only on the final price?
- Is cleaning or drying usually worth it in the first season, and does the break-even line teach that?
- When two engine views disagree on grade, is a defect flag enough, or does the player need a support path?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every lot shows a grade and the factors behind it.
- [ ] The discount appears as its own line on the settlement ticket.
- [ ] Buyer comparison uses the same lot and shows every deduction.
- [ ] The same lot never displays two conflicting grades in different panels.
- [ ] Improvement actions show cost, expected grade and break-even before commitment.
- [ ] The same seed produces the same buyer grade and the same settlement.

## Core dependencies (out of scope)

- How grade is formed on the lot and which grade helper actually reaches settlement.
- The elevator settlement ticket and the discount schedule data.
- Buyer standards and the spot sale path.
- Any recalibration of grade discounts.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Per-lot grade exists only in the Market desk table; `HoldingsCard` aggregates inventory by product (`components/play/holdings-card.tsx:119-138`), so two lots of one product at different grades collapse into one row and a grade disagreement cannot even be seen.
  - `lotQuality` mixes engine values with display heuristics (test weight gauge max 60, moisture max 25) without naming which is a band and which is a limit (`game/lot-quality.ts:259-313`); only wet holding is labelled "engine limit".
  - The discount is never shown as a grade-specific dollar figure: the lot card shows base-minus-net, and `estimateSale` folds grade and buyer standing into a single debit row (`sale-estimate.ts:22-30`).
  - The per-buyer comparison table is dead code in practice (the elevator matrix tool above is the only buyer ranking, and it lives in tool output): `BuyerBoard` accepts an optional `lot` (`market-depth.tsx:252-264`) but `MarketDesk` never passes it (`market-desk.tsx:700-703`), and it models only the standing multiplier, not buyer grade standards.
  - `SettlementTicketBoard` (`market-depth.tsx:397-457`) is only reachable through `MarketingSignals` with a `settlementDetails` prop (`market-depth.tsx:459-464,586-589`), and the Market desk passes none (`market-desk.tsx:705-710`).
  - The grade that settles can differ from the lot card with no warning: bin mixing steps the grade down (`logistics.ts:1728-1739`), a revealed inspection defect downgrades it, and a PHI breach stamps sample grade at harvest (`crop-completion-harvest.ts:643-668`).
  - `priceSourceId` is projected (`observe-views.ts:939`) but rendered as a raw id with no plain sentence (`lot-quality.ts:236-242`).
  - No improvement comparison: drying cost and expected output exist in the estimate (`storage.ts:2150-2320`) but are never weighed against the grade discount.
  - `sample_lot` is an identity-evidence sample (`markets-specialty.ts:625-706`), not a grade sample, and `quote_elevator_inspection` is read-only defect pricing (`logistics.ts:2242-2306`); neither closes the loop to a grade estimate.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
