# Grain grade haircut - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/13-grain-grade-haircut-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - lots carry a grade, quality grade and settlement grade cap in the engine, and the dashboard can sell a lot or request a sample through generic forms, but no screen shows a lot's grade, its drivers, the discount ladder or a grade line on a settlement ticket.

## What the prompt asks for

- Grade visible on every lot and quote, with the discount shown as bushels and dollars.
- Teaching what moves grade: moisture, test weight, damage, foreign matter, sample grade, contamination.
- Levers before sale: clean, dry, blend where legal, route to a different buyer, or hold.
- A settlement ticket with a grade line item, never just a lower total.
- Fair buyer comparison: same lot, same grade, same deductions.
- One authoritative grade per lot - never two contradictory grades in two panels.
- A grade badge, grade panel, discount ladder, buyer comparison, grade guide and empty state.
- Attribution after the sale: the actual buyer grade and the difference from the estimate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot grade badge with a cause | no | no | no | `TurnContext.inventory` drops `grade`/`qualityGrade` when aggregating (`sessions/observation.ts#buildTurnContext`); `HoldingsCard` shows product, quantity and value only. |
| Grade panel with drivers and bands | no | no | no | No component reads `InventoryLotState.storageQuality` or `harvestReport`. |
| Discount ladder ($/bu by grade) | no | no | no | No display of the catalog discount schedule. |
| Buyer comparison on one lot | no | no | no | No buyer matrix in the dashboard. |
| Clean/dry actions | no | partial | no | Drying tools exist as specialist forms (`dry_batch`, etc.); no cleaning action in the guided catalog. |
| Sample a lot | no | partial | no | `sample_lot` (`tools/registry/markets-specialty.ts`) is a generic form. |
| Settlement ticket with grade line | no | partial | no | Sale result envelope only (`PreviewResults`); the engine does apply grade caps. |
| Grade guide | no | partial | no | `get_crop_guide` returns crop guidance as Inbox text (`tools/registry/observability.ts`); `RecordsDialog` is an id list. |

## Gaps

- Per-lot grade is lost in the aggregate inventory projection; the same product with different grades is merged into one row, which also makes contradictory grades impossible to detect or reconcile.
- No component renders a grade, its factors or the discount schedule; `harvestReport` and `storageQuality` are engine-side only.
- The sale preview shows `changedSections` and flat details, not a grade line with per-bushel and total deduction.
- Buyer standards and the discount schedule are catalog data that never reach the client.
- `sample_lot` and drying tools are specialist forms with no explanation of cost versus expected grade change.
- There is no authoritative-grade rule in the UI; two engine views could disagree and the player would never know which one settled.

## Proposed UX

- **Grade badge** on each inventory lot row in Holdings: "Grade 2 · low test weight" with a tooltip-free inline cause.
- **Lot detail** drawer: current grade, each grading factor with value and band, the discount schedule for the crop, and an `Improve` section (clean, dry, route to another buyer, hold) with cost and expected grade.
- **Discount ladder** table: grade 1 to sample grade with $/bu and a worked example on 1,000 bu.
- **Buyer comparison**: buyer, headline bid, grade adjustment, other deductions, net per bushel, net total for the same lot; sorted by net.
- **Sell dialog**: preview gross at the buyer's grade, the grade line ("Grade 2 discount −$0.18/bu = −$720"), moisture, other fees and net.
- **Settlement ticket** in the journal/Inbox with the actual buyer grade and the delta from the estimate.
- **Grade guide** page under a new `MarketDeskDialog` → Guide tab or the Records dialog.
- **Defect state**: if two views disagree, show one grade plus a `Report this` action, never two numbers.

Primary flow: Holdings → lot → grade detail → compare improvement options → buyer comparison → sell preview with grade line → confirm → ticket with actual grade and attribution.

## Data and server needs

- Stop aggregating away lot identity for marketable products: project per-lot `lotId`, `productId`, `unit`, `quantity`, `valueCents`, `grade`, `qualityGrade`, `moisturePct`, `testWeight`, `storageStructureId`.
- Add a grade view per lot: factors, bands, discount schedule rows (from catalog), and estimated discount cents.
- Project buyer standards and channel ids so the comparison table is real.
- Extend `PreviewResult`/sale result with `grade`, `gradeDiscountCentsPerUnit`, `gradeDiscountTotalCents`, `moistureAdjustmentCents`, `netCents`.
- Add cleaning and drying as guided chores when the tools are available; show cost and expected grade from engine data.
- Establish one authoritative grade source in the projection and document it (never send two grade fields under different names).
- Keep the discount schedule and grade helpers server-side.

## Accessibility

- Grades are text and letter, with colour only as a secondary cue.
- The ladder is a real table with headers and a keyboard path.
- Discounts show both per bushel and total for a stated quantity.
- Screen readers announce the ticket line by line.
- Plain-language mode defines test weight, foreign matter and sample grade.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every lot shows a grade and the factors behind it.
- [ ] The discount appears as its own line on the settlement ticket.
- [ ] Buyer comparison uses the same lot and shows every deduction.
- [ ] The same lot never displays two conflicting grades in different panels.
- [ ] Improvement actions show cost, expected grade and break-even before commitment.
- [ ] The same seed produces the same buyer grade and settlement.

## Core dependencies (out of scope)

- How grade is formed on the lot and which grade helper actually reaches settlement.
- The elevator settlement ticket and discount schedule data.
- Buyer standards and the spot sale path.
- Any recalibration of grade discounts.
