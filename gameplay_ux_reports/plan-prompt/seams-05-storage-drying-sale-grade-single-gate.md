# Storage, drying and sale-grade chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Storage is the strongest of the six chains: bin risk, lot passports, moisture and grade are real, and the sale wizard prices the lot's own grade. What is missing is the drying decision surface (fuel, time, bounded reduction, projected grade), a mixing preview, and a single shared grade badge that proves every outlet reads the same lot.

## What the prompt asks for

- A legible postharvest chain: harvest moisture -> bin -> aeration/drying -> persisted grade -> every sale outlet.
- One truth per lot: moisture, temperature, grade and estimated value from the lot, not a buyer's optimistic label.
- Honest bin mixing: a wet lot added to a dry bin spreads moisture, and the blend is previewed before commit.
- Drying charges fuel and time once, with a bounded moisture reduction and a clear cost preview.
- A heating or unsafe lot gated at every outlet with the same message and the same fix.
- Lot value, drying cost and NAV reconciled once.
- Storage hub, lot detail, drying dialog, mixing preview, shared grade badge, itemised settlement ticket and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin cards with fill, crop, moisture, temperature, grade, risk | partial | partial | no | `StorageDesk` structure cards with capacity gauge and `heating / wet holding / sample grade?` badges (`storage-desk.tsx:319-361`) |
| Lot detail with moisture, temp, grade, days held and risk explanation | partial | partial | no | Lot passport rows and flags (`lot-quality.ts:354-452`); risk table for held/heating/wet lots (`storage-desk.tsx:376-447`) |
| Dry a lot with fuel, time, cost and bounded reduction preview | partial | partial | no | `Dry stored grain` chore posts `manage_storage` with `lot_id` and `target_moisture` (`action-catalog.ts:581-588`); generic action-dialog preview only (`action-dialog.tsx:249-270`) |
| Mixing preview (weighted moisture, value effect) | no | no | no | Mixing dockage appears only after the fact as a quality line (`lot-quality.ts:134-141,246-249`) |
| Shared persisted-grade badge across outlets | no | partial | no | Sale lot list prints `entry.grade` per row (`grain-sale-wizard.tsx:109-119`); no "source: stored lot" badge, no cross-outlet comparison |
| Settlement ticket itemises price, discounts and net | partial | partial | no | Sale estimate ticket in the wizard (`grain-sale-wizard.tsx:71-87`); settlement preview labels grade/moisture discounts (`settlement-preview.ts:57-58,321-351`) |
| Heating lot blocked at every outlet with one message | no | partial | no | Bin heating flags in `storage-desk.tsx:349-357`; server-side sale gates return error codes; no shared block card |
| Lien/pledge block shown on the lot | no | partial | no | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` at the spot gate (`markets-tool-sell-spot.ts:218-244`); `SaleableLotView` has no lien field (`protocol.ts:647-677`) |
| NAV reconciliation for stored lots and drying cost | no | no | no | NAV buckets are generic (`finance-plan.ts:441-478`); no lot-value or drying-cost line |

Legend: yes = the mode has a dedicated, legible surface; partial = reachable but generic, incomplete or raw; no = absent.

## Gaps

- The drying surface is the raw `manage_storage` form. There is no `18.2% -> 15.0%`, no fuel litres, no hours, no dollars, and no statement of the maximum points removable in one pass.
- No projected grade after drying exists in the UI; `lotQuality` reads the current grade only (`lot-quality.ts:37-244`).
- Mixing has no preview at all; a player learns about blending from the dockage line after the sale.
- The sale wizard shows a grade per row but no single badge shared by spot, elevator and contract screens, and no `source: stored lot` provenance (`grain-sale-wizard.tsx:109-119`).
- `StorageDesk` flags heating and wet holding (`storage-desk.tsx:193-204,349-357`) but the fix is not attached; the flags do not open aeration or drying.
- A heating lot's outlet block is invisible until the player tries to sell; there is no persistent quarantine sentence on the lot card.
- Warehouse receipts and lien state are not shown on lots, so a pledged lot looks identical to a free one until the sale fails.
- Stored value and drying cost never reconcile against NAV; the storage header sums inventory value (`storage-desk.tsx:263-271`) but that number is not tied to the NAV bucket.

## Proposed UX

- **Storage hub:** bin cards keep the capacity gauge, but each adds a moisture band (`18.2% too wet for corn`, `13.4% stable`), a temperature trend arrow with its last reading, a grade chip and an estimated value. A header shows `Stored value $X · all lots counted once in NAV`.
- **Lot detail** as an expandable passport: quality rows (existing), a `What decay is doing tonight` sentence, and three verbs: `Aerate`, `Dry`, `Sell`. Each is disabled with a reason when impossible.
- **Drying dialog:** current -> target moisture with a slider clamped to the achievable range, `Max one pass: X points`, fuel litres, estimated hours, dollar cost, projected grade, and a warning when the target needs a second pass with its extra cost. Confirm charges once and stamps `Dried day 118, 3.2 points`.
- **Mixing preview:** when moving a lot into an occupied bin, show resident lots, incoming lot, weighted resulting moisture, resulting grade risk, and the value effect. Cancel leaves both lots untouched.
- **Shared grade badge:** one component on every outlet row and on the ticket: `Grade 2 · 14.1% moisture · source: stored lot F-12`, with a tooltip naming the grade basis. If two outlets disagree, a visible `Grade mismatch` bug card replaces the badge, not a silent difference.
- **Sale screen:** before the sale, the lot card shows `At stored grade $X net` and `If dried first, estimated net $Y` so the drying decision is comparable.
- **Heating quarantine card:** `This lot is heating and cannot be sold at any outlet until it is aerated or dried` with both actions inline; the same card appears on spot, elevator and contract screens.
- **Lien lock banner:** `This lot is pledged to the lender for $X. Release the lien before selling.` with the release path.
- **Primary flow:** wet harvest -> lot card warns -> open lot -> dry preview -> confirm -> badge improves everywhere -> sell at two outlets with the same badge -> ticket itemises -> NAV reconciles.

## Data and server needs

- Extend `StorageLotView` (`protocol.ts:838-858`) with `projectedGrade`, `maxMoisturePointsPerPass`, `dryingCostCents`, `dryerFuelL`, `lienStatus` and `pledgedCents`.
- Add a `dryingPreview` engine-backed route or preview tool so the dialog quotes fuel, hours, cost and projected grade before commit; never let the client invent these numbers.
- Expose the shared grade basis (`gradeSource: 'stored-lot'`, `gradeBasis`) once and reuse it on every outlet row and on `SaleableLotView` (`protocol.ts:647-677`).
- Return structured details for `manage_storage` (moisture before/after, points removed, fuel, cost, grade before/after) so the receipt is itemised.
- Add a `lotValue` and `dryingCost` line to the NAV breakdown with a reconciliation residual (`finance-plan.ts:441-478`).
- Project the heating quarantine and lien refusal `{reason, enablingTool}` onto the lot so the UI can block before the attempt rather than after.

## Accessibility

- Moisture, temperature and grade pair numbers with words (`18.2%, too wet`), never a bare colour chip.
- The grade badge is text plus icon plus colour, and its tooltip is also readable text.
- Tickets are tables with captions; totals are bold and tabular.
- Temperature history has a text summary of the trend, not only a sparkline.
- Dialogs trap focus and return it; the settlement receipt is announced politely.
- Reduced motion stops bin-fill and gauge animations; the percentages remain.

## Player mental model and learnability

- **Prerequisites:** the student knows a harvested lot has moisture and a grade, and that buyers discount on both.
- **Likely misconception:** a buyer's optimistic label can improve the lot. The bin is the truth, so the shared badge must say `source: stored lot`.
- **First success:** dry one wet lot, watch the grade badge improve, and sell it at the same badge on two different outlets.
- **Teaching order:** moisture, bin risk, drying, the grade badge, then outlet consistency.
- **Safe practice:** the drying dialog previews fuel, time, cost and the bounded reduction before anything is charged.

## Usability risks

- **Selling a heating lot at another outlet after a refusal** - prevention: every outlet shows the same message and the same fix; recovery: aerate or dry from the block itself.
- **Mixing a wet lot into a dry bin blind** - prevention: the weighted moisture preview before commit; recovery: cancel and keep both lots untouched.
- **Expecting one drying pass to hit any target** - prevention: the bounded-reduction note with the second-pass cost; recovery: choose an achievable target or dry twice.
- **Trusting an outlet's optimistic price** - prevention: the shared persisted-grade badge and the ticket basis; recovery: a visible bug card if two outlets disagree.
- **Drying a lot twice in one pass** - prevention: the lot shows `Dried day X` and the action refuses a repeat; recovery: the receipt shows the first charge.

## Emotional experience and pacing

- **Before:** urgency after a wet harvest.
- **During:** careful management with mild tension while bin temperature is watched.
- **After:** relief at a good grade; honesty, not shame, at a discount.
- **Peak and ending:** the improved-grade ticket is the peak; the NAV reconciliation is the ending. Remove the feeling of being cheated by one outlet.

## Juice and feedback moments

- **Drying run** (level 2): the moisture gauge falls to the target and the fuel cost posts, both ending on the settled values; reduced motion: instant values; sound: a dryer hum, opt-in.
- **Grade badge update** (level 2): the badge flips once and everywhere at the same time; reduced motion: instant text change; sound: none.
- **Heating alert** (level 1): the bin card turns amber with the quarantine sentence; reduced motion: same; sound: none.
- **Settlement** (level 3): the ticket lines itemise down to the net; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Is one shared grade badge enough to convince a student that outlets agree?
- How much decay per night is fair before storage feels punishing?
- Should mixing be a tutorial step, or discovered only when it goes wrong?

## Acceptance criteria

- [ ] A student can dry a wet lot and sell it at the improved grade without reading JSON or a tool name.
- [ ] Every sale outlet shows the same persisted grade and moisture.
- [ ] A heating lot is blocked at every outlet with the same reason and fix.
- [ ] Drying previews fuel, time and cost, and charges once.
- [ ] Mixing previews the blended moisture before committing.
- [ ] A sample or low-grade lot cannot be relabelled to a better price.
- [ ] The settlement ticket itemises how the net price was reached.
- [ ] Lot value, drying cost and NAV reconcile and survive the year boundary.

## Core dependencies (out of scope)

- Moisture movement, drying limits, decay cadence, grade rules, discounts, bin capacity and NAV valuation are engine-owned; the UI reads and displays them.
- Harvest moisture comes from the harvest system; dryer fuel from inventory; buyer prices from the market.
- Warehouse receipts and lien state are shared with the lender system; the UI shows a blocked sale and its release path.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - The drying surface is the raw `manage_storage` form. There is no `18.2% -> 15.0%`, no fuel litres, no hours, no dollars, and no statement of the maximum points removable in one pass. - still open
  - No projected grade after drying exists in the UI; `lotQuality` reads the current grade only (`lot-quality.ts:37-244`). - still open
  - Mixing has no preview at all; a player learns about blending from the dockage line after the sale. - still open
  - The sale wizard shows a grade per row but no single badge shared by spot, elevator and contract screens, and no `source: stored lot` provenance (`grain-sale-wizard.tsx:109-119`). - still open
  - `StorageDesk` flags heating and wet holding (`storage-desk.tsx:193-204,349-357`) but the fix is not attached; the flags do not open aeration or drying. - still open
  - A heating lot's outlet block is invisible until the player tries to sell; there is no persistent quarantine sentence on the lot card. - still open
  - Warehouse receipts and lien state are not shown on lots, so a pledged lot looks identical to a free one until the sale fails. - still open
  - Stored value and drying cost never reconcile against NAV; the storage header sums inventory value (`storage-desk.tsx:263-271`) but that number is not tied to the NAV bucket. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
