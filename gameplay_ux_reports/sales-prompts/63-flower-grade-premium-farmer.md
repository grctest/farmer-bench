# Flower grades and buyer standing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/63-flower-grade-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already stamps a persisted florist grade on every flower lot, prices it through the same haircut table as grain, blends a buyer-standing multiplier into the quote, and has a per-buyer comparison helper; but the dashboard shows the grade as one plain string, never shows the ladder or the flower dimensions behind it, never renders the buyer comparison in the market desk, and has no standing history, suspension block or cull-buyer routing.

## What the prompt asks for

- A tangible grade ladder (A, B, C, cull) with the haircut at each rung and the reasons behind the current grade.
- Buyer standing as a visible relationship: a trust score that scales price and moves with delivery behaviour.
- Teaching that the grade is earned at harvest and cannot be relabelled at the sale screen.
- A "what would improve this grade" hint over stem length, bloom count, turgor, damage and vase life.
- The combined grade x standing breakdown inspectable before and after the sale.
- Guided Farm: a Flower Quality card, a Grade Inspector per bunch lot, standing badges on the Market board.
- Manual: Holdings > Bunch lot > Grade tab, and Markets > Buyers for standing detail.
- AI cockpit: the grade read, the standing input and the final settled price.
- A read-only grade field with a tooltip, a suspended-buyer block with an alternative buyer, and cull-only routing for cull lots.
- Warnings for a low/suspended buyer, an unfulfilled-order standing drop, and cull lots.
- Empty state, keyboard path, letter+label+shape grade encoding, numeric dimension bars, a table-readable price ladder and reduced-motion behaviour.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot grade visible with haircut | partial | partial | no | Grade and haircut columns in `market-depth.tsx:118-148`; grade discount line in `lot-quality.ts:55-61`; ladder haircuts in `grade-discounts.ts:59-63` |
| Grade ladder with reasons | no | partial | no | Only a flat quality detail list `market-depth.tsx:169-197`; no A/B/C/cull ladder anywhere |
| Flower dimension scores (stem, blooms, turgor, damage, vase life) | no | no | no | Computed in `flower-quality.ts:103-129` but never projected: `SaleableLotView` `protocol.ts:647-677` and `StorageLotView` `protocol.ts:843-865` carry no flower fields |
| Buyer standing score, band and multiplier | partial | partial | partial | `BuyerBoard` rows `market-depth.tsx:272-281`; wire shape `protocol.ts:711-716`; multiplier line `lot-quality.ts:63-73` |
| Compare buyers for one lot | no | no | no | `buyerComparison` exists `lot-quality.ts:321-336`, but `BuyerBoard` is called without a lot `market-desk.tsx:700-703` while it needs one `market-depth.tsx:252-264` |
| Standing history and band changes | no | no | no | `CounterpartyStandingView` is a snapshot only `protocol.ts:711-716`; engine standing `buyer-standing.ts:104-147` |
| Grade read-only at sale with provenance | partial | partial | no | Grade is lot state `flower-quality.ts:240-260`; no sell tool takes a grade, but no copy explains it in the sale form `grain-sale-wizard.tsx:55-88` |
| Suspended buyer blocks the sale | no | no | no | Band text only `market-depth.tsx:272-281`; blacklist is engine-side `buyer-standing.ts:57-75,133-147` |
| Cull buyer routing | partial | no | no | Cull grade `direct-channels.ts:50-60`; rendered only as a generic slice `market-desk.tsx:725` |
| Journal line with multipliers | partial | partial | no | Settlement ticket `market-depth.tsx:397-457`; journal entries `journal-panel.tsx` |
| Grade read, standing input, final price for the model | no | no | no | `sell_` maps to `market` `decision-trace.ts:77`; no quality view in the AI transcript |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The grade is a bare string. `SaleableLots` prints `lot.grade ?? 'ungraded'` (`market-depth.tsx:118-131`) and the quality detail prints the discount and its reason (`lot-quality.ts:55-61`), but there is no ladder, no rung highlight, no per-rung haircut and no plain-language cause ("heat at flowering", "frost damage").
- The flower dimensions are computed and then dropped. `evaluateFlowerQuality` produces grade, turgor, stem length, bloom count, damage and vase life (`flower-quality.ts:103-129`), yet neither the saleable-lot nor the storage-lot wire view carries them (`protocol.ts:647-677,843-865`), so the "why" is unrenderable today.
- The inspection panel is grain-shaped. `inspectionGauges` only builds wet-holding, moisture, test weight, mycotoxin and dockage gauges (`lot-quality.ts:259-320`); a flower lot opens an empty inspection section (`market-depth.tsx:217-249`).
- The buyer comparison is dead in the market desk. `market-desk.tsx:700-703` renders `<BuyerBoard standing elevator />` with no lot, and the comparison block returns `[]` without one (`market-depth.tsx:261-264`), so the one screen that could compare buyers never does.
- Standing is a snapshot with no memory. There is a score, band and multiplier (`protocol.ts:711-716`) but no last-five outcomes, no sparkline and no delta, so a player cannot see why the band moved.
- Suspension is only a word in a badge. A blacklisted buyer still renders as an ordinary row (`market-depth.tsx:272-281`); nothing blocks the sale button or offers an alternative buyer.
- The cull buyer is invisible. Culls arrive as an untyped slice rendered as a key count (`market-desk.tsx:725`; `EngineSlice` `market-depth.tsx:614-638`).
- The sale wizard calls every lot "grain". The title is hard-coded `Sell grain` (`grain-sale-wizard.tsx:57`) and the lot list shows grade without explaining it (`grain-sale-wizard.tsx:109-120`).
- The Flower enterprise panel is buried in the Money desk (`finance-desk.tsx:727-771`), not on the farmstead map as a Quality card.
- No glossary entry covers florist grades; the glossary has generic Grade and Cull only (`glossary.ts:121-127,179-185`).

## Proposed UX

- **Flower Quality card** on the farmstead map: today's bunch lots grouped by grade with a small ladder strip (`A 3 · B 5 · C 1 · cull 0`), the average grade, and a standing-change chip (`Maple Florist +2`). One click opens the Grade Inspector; it never expands into a wall of lots.
- **Grade Inspector** sheet, opened from a lot row or the card: the four rungs as a vertical ladder with the current rung filled, each rung showing its haircut (`A 0% · B 8% · C 22% · cull 65%`) and a one-line reason; below it five dimension bars (stem length cm, blooms, turgor %, damage %, vase days) with numeric values and a text summary; a footer `Grade is set at harvest from this lot - it cannot be changed at sale.` with the persisted source.
- **Improve hints**: each dimension row carries one concrete hint (`Stem length 42 cm - cool within 2 h of cutting`, `Damage 18% - hail at flowering`), ordered by the largest haircut contribution.
- **Price ladder card** in the sale wizard under the lot: a four-column table `Base | Grade | Standing | Net`, updating live as the buyer changes, with the multiplier as `x0.92` and the net in money. It is an estimate and says so.
- **Buyer strip**: one row per buyer with band, score, multiplier and estimated net for the selected lot; suspended buyers are sorted last, greyed, and their Sell button is replaced by `Blocked - view standing`.
- **Buyer standing widget** (Buyers section): score out of 100, band name, multiplier, a sparkline of the last closes and the last five delivery outcomes with their deltas and links to the causing sale.
- **Lot grade chip**: `A` in a leaf-shaped badge with letter plus full label (`A - premium`), reused in the sale wizard, storage and journal so the same grade always looks the same.
- **Primary flow**: Quality card > lot > Grade Inspector > compare buyers > Sell > price ladder preview > settlement ticket > standing update.
- **Empty state**: `No graded flower lots yet. Harvest your stand to see quality.` with a `What grades mean` link, and a separate `No buyers for cull lots - the cull buyer appears after your first cull lot.` state.

## Data and server needs

- Add the flower-quality snapshot to `SaleableLotView` and `StorageLotView` (`protocol.ts:647-677,843-865`): grade, turgor, stem length, bloom count, damage and remaining vase days, read from the persisted lot (`flower-quality.ts:240-260`).
- Project the grade ladder and haircuts as a typed view (`flower-contract.ts:33-39`; `grade-discounts.ts:59-63`) so the UI never hard-codes numbers.
- Persist and project per-buyer delivery outcomes (day, lot, delta, resulting score) so the last-five list and sparkline have real data (`buyer-standing.ts:104-147`); do not derive it in the client.
- Pass the selected lot into `BuyerBoard` (`market-desk.tsx:700-703`) or move the comparison into the `SaleableLots` row so it is actually reachable.
- Project the cull channel and cull buyer as a typed record instead of an `unknown` slice (`protocol.ts:813`; `market-desk.tsx:725`).
- Add a standing/suspension flag to the buyer projection and an enabling-tool path for the block dialog.

## Accessibility

- Keyboard path: Quality card > lot row > Grade Inspector > buyer radio row > Sell > ladder > confirm; Escape returns focus to the lot row.
- The ladder rung is text plus icon plus shape, never color alone; the current rung is announced as `Grade B, 8 percent haircut`.
- Dimension bars are `role="meter"` with `aria-valuenow`, unit and a text summary; the price ladder is a real table with headers and is announced row by row.
- Standing deltas are spoken as words (`up 2 points`) as well as signed numbers; the sparkline has a text alternative.
- Reduced motion removes the ladder fill and count-up and shows the final net and multipliers together.

## Player mental model and learnability

- **Prerequisites:** the student knows a bunch lot has a grade and that a buyer's price differs from the base market price.
- **Likely misconception:** the grade can be improved at the sale screen. It is earned at harvest, so the sale form shows the grade as read-only with `comes from the lot` and a link to the inspector.
- **First success:** inspect an A-grade lot, compare two buyers' standing-adjusted quotes and sell at the better one.
- **Teaching order:** read the ladder, inspect the dimensions, compare buyers, sell, then watch standing move.
- **Safe practice:** the first sale is one lot against two buyers, with no suspension and no standing loss possible.

## Usability risks

- **Trying to relabel a lot at sale** - prevention: the grade is read-only with a tooltip and the inspector shows the harvest hints; recovery: the hints say what would raise the next lot.
- **Selling to a suspended buyer** - prevention: the buyer row is greyed, labeled `Suspended` and its Sell is replaced; recovery: the block offers `View standing` and the next-best buyer's net.
- **Misreading the haircut ladder** - prevention: each rung shows its haircut as a number and a reason; recovery: the price ladder updates live when the buyer changes.
- **Losing standing without a cause** - prevention: the widget lists the last five outcomes with deltas; recovery: each delta links to the delivery that caused it.

## Emotional experience and pacing

- **Before:** curiosity about why a bunch graded as it did.
- **During:** analytical engagement with the dimension bars and the buyer comparison.
- **After:** pride when an A-grade earns a premium; motivation, not shame, at a C.
- **Peak and ending:** the combined grade-and-standing ticket settling is the peak; the journal line with both multipliers is the ending. Remove the feeling that the grade was a black box.

## Juice and feedback moments

- **Grade Inspector open** (level 1): the current rung fills with its haircut and reasons; reduced motion: same; sound: none.
- **Buyer comparison** (level 1): the ladder table updates per buyer as the selection changes; reduced motion: same; sound: none.
- **Sale settled** (level 2): the net counts up as the grade and standing multipliers apply, ending exactly on the settled value; reduced motion: final net with both multipliers shown; sound: coin drop, opt-in.
- **Standing band change** (level 2): the band name and sparkline step up or down with the outcome; reduced motion: instant band; sound: none.

## Open questions

- Is a letter grade enough, or do students need each dimension score explained one by one?
- Should the cull buyer be introduced with the first cull lot or earlier as a warning?
- Does showing the standing multiplier build trust or invite gaming?
- Do students read the ladder haircuts as cumulative or as alternatives to the base price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.
- [ ] Every grade shows its haircut and the reasons behind it.
- [ ] The grade cannot be edited at sale time, and the UI says where it came from.
- [ ] Standing is shown with its band, score and the events that moved it.
- [ ] The combined grade-and-standing price is previewed before settlement.
- [ ] A suspended buyer blocks the sale with an explanation and an alternative.
- [ ] A failed sale leaves the lot, cash and standing unchanged.

## Core dependencies (out of scope)

- The exact grade haircuts, dimension thresholds and standing-to-price formula are engine calibration; the UI only displays them.
- Which grades a buyer accepts and the buyer catalog records are catalog truth.
- Grade derivation from stand health and post-harvest decay is engine truth.
- Standing bounds and the events that move standing are engine rules; the UI explains the outcome.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The grade is a bare string. `SaleableLots` prints `lot.grade ?? 'ungraded'` (`market-depth.tsx:118-131`) and the quality detail prints the discount and its reason (`lot-quality.ts:55-61`), but there is no ladder, no rung highlight, no per-rung haircut and no plain-language cause ("heat at flowering", "frost damage").
  - The flower dimensions are computed and then dropped. `evaluateFlowerQuality` produces grade, turgor, stem length, bloom count, damage and vase life (`flower-quality.ts:103-129`), yet neither the saleable-lot nor the storage-lot wire view carries them (`protocol.ts:647-677,843-865`), so the "why" is unrenderable today.
  - The inspection panel is grain-shaped. `inspectionGauges` only builds wet-holding, moisture, test weight, mycotoxin and dockage gauges (`lot-quality.ts:259-320`); a flower lot opens an empty inspection section (`market-depth.tsx:217-249`).
  - The buyer comparison is dead in the market desk. `market-desk.tsx:700-703` renders `<BuyerBoard standing elevator />` with no lot, and the comparison block returns `[]` without one (`market-depth.tsx:261-264`), so the one screen that could compare buyers never does.
  - Standing is a snapshot with no memory. There is a score, band and multiplier (`protocol.ts:711-716`) but no last-five outcomes, no sparkline and no delta, so a player cannot see why the band moved.
  - Suspension is only a word in a badge. A blacklisted buyer still renders as an ordinary row (`market-depth.tsx:272-281`); nothing blocks the sale button or offers an alternative buyer.
  - The cull buyer is invisible. Culls arrive as an untyped slice rendered as a key count (`market-desk.tsx:725`; `EngineSlice` `market-depth.tsx:614-638`).
  - The sale wizard calls every lot "grain". The title is hard-coded `Sell grain` (`grain-sale-wizard.tsx:57`) and the lot list shows grade without explaining it (`grain-sale-wizard.tsx:109-120`).
  - The Flower enterprise panel is buried in the Money desk (`finance-desk.tsx:727-771`), not on the farmstead map as a Quality card.
  - No glossary entry covers florist grades; the glossary has generic Grade and Cull only (`glossary.ts:121-127,179-185`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
