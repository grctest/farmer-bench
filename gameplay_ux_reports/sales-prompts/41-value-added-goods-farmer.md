# Value-added goods - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/41-value-added-goods-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Processing desk is the strongest sales surface in the dashboard (line cards with capacity and aging clocks, a guided batch wizard with a live yield preview, raw-versus-processed comparison and expiry alerts), but the finished-goods shelf is a read-only sale line, the spoiled-good disposal is not reachable from the guided catalog, and the batch cost is never itemized.

## What the prompt asks for

- A processing chain made legible: raw lot in, line and recipe, yield, finished lot out.
- The finished-good price shown before commitment, and the shelf-life clock after.
- Spoilage as a real, fair consequence: an expired lot is rejected, not silently discounted or sold.
- A comparison of selling raw versus processing, including time, labour and spoilage risk.
- Batch planning taught: do not make more than you can sell.
- A finished-goods shelf with freshness, sort by expiry and sell/discard actions.
- An expired lot kept visible with the cause and a disposal action.
- A batch review with yield, cost lines, expected revenue, shelf life and the sell-raw alternative.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processing line cards (capacity, condition) | yes | partial | no | `LineCard` reads `ValueAddedDeskView` lines (`processing-desk.tsx:296-397`); a `CapacityPlanner` follows (`:398-468`) |
| Recipe facts (yield, time, price, shelf) | partial | partial | no | `lineCatalog` profiles drive the compare strip (`processing-plan.ts:367-397`, `processing-desk.tsx:743-762`); no per-recipe card |
| Batch dialog with eligible lot and bounded size | partial | partial | no | `ProcessingBatchWizard` (`processing-batch-wizard.tsx:20-230`); the quantity is preview-only because `process_value_added_batch` has no quantity argument (`:149-155`) |
| Yield, cost and revenue preview | partial | partial | no | `batchPreview` shows planned kg, output kg, shelf life and estimated gross (`processing-plan.ts:529-620`); cost is the sentence `posted by the engine (labour + energy)` |
| Sell-raw alternative | partial | no | no | `compareStrip` lists each line's gross for the lot (`processing-desk.tsx:743-762`); the raw sale value is not one of the rows |
| Finished-goods shelf with freshness and sort | partial | partial | no | `AgingClock` for each line's oldest batch (`processing-desk.tsx:158-196`); finished lots appear only inside `SalePanel` (`:197-290`); no shelf, no sort by expiry |
| Spoilage state and disposal | partial | partial | no | `spoiled` badges (`processing-desk.tsx:358-364`, `:865-867`); `dispose_expired_finished_good` exists only as a Manual tool (`tools/registry/value-added-processing.ts:309`) |
| Sale at the published price with a receipt | partial | partial | no | `SalePanel` is read-only (`processing-desk.tsx:197-290`); the sale itself is `sell_direct` with a generic receipt |
| Expiry alerts | yes | yes | no | `value_added:pending_expiry:<id>` and `value_added:spoilage` alerts (`observe-alerts.ts:2199-2260`) |
| Storage upgrade extends shelf life | no | no | no | Cold stores exist as structures (`security-desk.tsx:351`) but no value-added storage upgrade path is offered |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- There is no finished-goods shelf: a player with several finished lots sees only the oldest batch of each line plus a flat record list, and cannot sort by "expires soonest".
- The SalePanel's copy `Spoiled past its shelf life - the sale keeps a salvage value of $X` promises a salvage that no path pays: `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` (`engine/value-added-processing.ts:613-622`) and the only disposition is `dispose_expired_finished_good`, which posts a loss plus a disposal cost (`engine/value-added-processing.ts:1229-1300`).
- The disposal tool is not in the Guided Farm action catalog, so the desk's `Dispose` button for an expired finished good has nothing to open.
- The batch review never shows the cost lines (raw value, labour, energy, packaging) the prompt asks for, so the margin is a guess.
- The quantity step is a lie of omission: the wizard previews a quantity that the engine will not honour, because the tool consumes the lot up to remaining capacity.
- The sale is text in a line card, with no sell verb that carries the lot, no fee lines and no receipt reconciliation against the shelf price.
- The expiry alert names the enabling tool `sell_direct` but there is no direct-channel board to sell through in context.
- No `what caused this?` note survives on a spoiled lot after it is disposed; the batch record is deleted.

## Proposed UX

- **Processing line card (existing, tightened).** Keep capacity, batches and the aging clock; add the line's economics in one line: `Butter: 12 kg/h · $9.20/kg · 21-day shelf`.
- **Batch review block.** Before Start: `Raw: 2,400 L milk ($960 book)`, `Yield 240 kg cheddar x $14/kg = $3,360 (estimate)`, `Labour $84 · Energy $36 · Packaging $22`, `Shelf life 21 days at current storage`, `Net before spoilage $3,218`, and the raw alternative `Sell milk raw: $1,080`. Every figure except the settled book value is tagged `estimate`.
- **Finished-goods shelf (one panel, sorted by expiry by default).** Lot cards: product art, quantity, `made day 180`, a freshness bar with a word plus days (`use soon - 3 days left`), current register price, value at risk, and two buttons: `Sell` and, when expired, `Discard ($8 disposal)`.
- **Spoilage card.** Greyed, `EXPIRED - cannot be sold`, `what caused this?` (shelf life 21 days, held 24), the disposal action and its cost; it stays in history after disposal with the cause.
- **Expiry summary.** `3 lots expire this week, $420 at risk` above the shelf, and a per-lot warning in the inbox.
- **Batch overshoot warning.** In the preview: `Shelf life is 21 days - you have 18 days of demand; 3 days of this batch may spoil`, derived from the demand estimate the market depth publishes.
- **Primary flow:** Processing desk -> line -> Guided batch -> lot -> review -> Start -> finished lot on the shelf -> Sell -> receipt.
- **Empty state:** `No processing line yet. Build a creamery or cannery to turn raw goods into finished products.`

## Data and server needs

- A typed per-lot shelf row: `lotId`, `productId`, `quantity`, `unit`, `madeDay`, `shelfLifeDays`, `daysToExpiry`, `spoiled`, `registerPriceCentsPerKg`, `estimatedRevenueCents`, `salvageValueCents` - all already on `FinishedGoodView` (`protocol.ts:2594-2606`, `observe-alerts.ts:2350-2390`).
- Publish the batch cost breakdown (raw book value, labour, energy, packaging) from `processValueAddedBatch` (`engine/value-added-processing.ts:804-1116`); today only the labour rate (`:404`) and packaging cost are exposed.
- Expose `dispose_expired_finished_good` in the guided action catalog with the lot prefilled and the disposal cost in the preview.
- Correct the salvage copy or add a real salvage sale path: the shelf and the engine must agree on what a spoiled lot is worth.
- Publish a demand estimate per finished good so the overshoot warning is honest, not invented.
- Redaction: none needed; these are the player's own numbers.

## Accessibility

- Keyboard path from the building card to the line, recipe, batch dialog and shelf.
- Freshness is a text label (`fresh`, `use soon`, `expires tomorrow`, `expired`) plus a bar, never colour alone.
- Quantities carry units (kg, L, loaves) and prices carry per-unit and total.
- The shelf sorts and filters by expiry with a text summary (`3 lots expire this week, $420 at risk`).
- Reduced motion turns off the product pop-in animation.
- At 360 px shelf cards stack in one column with the bar, expiry word and buttons on their own lines; the batch dialog puts the deal block above a sticky footer with no horizontal overflow.
- Axe reports no serious or critical violations with the batch dialog and shelf open; the freshness bar's accessible name is the text state plus days (`use soon - 3 days left`), and the sell and discard buttons name the lot they act on.
- Every target on the shelf and in the batch dialog is at least 44 px, including the batch-size stepper.

## Player mental model and learnability

- **Prerequisites:** the student has raw goods (milk, meat, produce), storage and a market.
- **Likely misconception:** processing always pays more. It adds time, labour and spoilage risk, and an expired lot is worth nothing.
- **First success:** make one butter batch, collect it to the shelf, and sell it in date with the price matching the shelf.
- **Teaching order:** one recipe, the batch preview, the shelf and freshness, selling in date, expiry and disposal, raw-versus-processed comparison.
- **Safe practice:** a guided first batch on a small line with a preview; a batch can be sized down; the sell-raw comparison sits beside every batch.

## Usability risks

- **Making a batch bigger than demand** - prevention: the preview warns `shelf life 21 days - you have 18 days of demand`; recovery: shrink the batch before confirming.
- **Trying to sell an expired lot** - prevention: the card is greyed with `EXPIRED - cannot be sold`; recovery: Discard, with the cause note and the cost stated.
- **Forgetting a lot on the shelf** - prevention: sort by expires-soonest and an inbox warning; recovery: sell at the published price or improve storage.
- **Expecting the shelf price to differ from the sale ticket** - prevention: the shelf price is the published register price; recovery: the ticket reconciles, and a mismatch blocks the sale.
- **A batch start disabled with no reason** (line busy, no raw lot, no buyer) - prevention: the Start button is paired with the blocking reason and the alternative (`Line busy until day 214 - queue it or use another line`); recovery: the reason resolves into an action.
- **Trust risk: the expected price read as settled** - prevention: the recipe price band is labelled an estimate until a sale posts; recovery: the sale receipt shows the published price and reconciles it.
- **Trust risk: the salvage figure read as cash you will receive** - prevention: the copy says disposal posts a loss and a fee; recovery: the journal line shows the final disposal posting.

## Emotional experience and pacing

- **Before:** craft pride in turning raw goods into something finished.
- **During:** planning tension - batch size versus time to sell.
- **After:** satisfaction on an in-date sale; a fair lesson when something spoils.
- **Peak and ending:** the finished lot appearing on the shelf is the peak; the sale ticket is the ending. Remove waste without teaching: a spoiled lot always explains why.

## Juice and feedback moments

- **Batch completes** (level 2): the finished lot pops onto the shelf with its freshness bar; reduced motion: instant card; sound: none.
- **Sale posted** (level 3, milestone): the shelf card clears and cash posts with the published price; reduced motion: static receipt; sound: a canning pop, opt-in.
- **Expiry warning** (level 1): the freshness bar turns amber with a text label; reduced motion: label only; sound: none.
- **Spoiled lot** (level 2): the card greys with the cause note, never a cash mint; reduced motion: static state; sound: none.

## Open questions

- Do students plan batch size to demand, or do they overshoot once before learning?
- Is the shelf or the market the better place to teach pricing?
- Does a spoiled lot teach more when kept in history than when removed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The recipe card shows yield, cost, expected price and shelf life before a batch starts.
- [ ] The finished lot shows a live freshness state and the days remaining.
- [ ] Selling an in-date lot posts the published price; an expired lot is rejected with an explanation and a disposal action.
- [ ] The player can compare `sell raw` versus `process and sell` before committing.
- [ ] The sale ticket reconciles to the price shown on the shelf.
- [ ] A spoiled lot is kept visible in history and never mints cash.
- [ ] No raw tool name, JSON, recipe id or lot id appears on the line, shelf or receipt; the recipe is named and finished goods are named by product.
- [ ] The batch size is bounded by the line capacity and the raw lot, unit-labelled and defaulted, with the yield preview updating as it changes.
- [ ] The freshness state is a word plus days remaining, and an expired lot says `EXPIRED - cannot be sold` before any discard action.
- [ ] A test names the no-spoilage-mint rule: an expired lot cannot produce a cash posting on any path.

## Core dependencies (out of scope)

- Exact processing yields, line costs, finished-good prices and shelf-life bands are catalog and engine values (`engine/value-added-processing.ts:56-318`); the UI displays them.
- Cold-chain and storage-temperature modelling are engine rules; the UI only shows the resulting shelf life.
- Buyer demand curves and finished-good market depth come from the market engine.
- Recipe unlocks and line upgrades depend on the building/catalog system.
