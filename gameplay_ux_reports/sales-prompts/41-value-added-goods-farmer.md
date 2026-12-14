# Value-added goods - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/41-value-added-goods-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine runs real lines, yields, labour costs, shelf life and spoilage, and a Processing desk plus a guided batch wizard already exist, but the finished-goods shelf, freshness clock, raw-versus-processed comparison and spoilage state are not rendered anywhere.

## What the prompt asks for

- A legible chain: raw lot in, line and recipe, yield, finished lot out.
- Finished-good price before committing, and the shelf-life clock after.
- Spoilage as a fair consequence: an expired lot is rejected with an explanation, never silently discounted or sold.
- A raw-versus-processed comparison that includes time, labour and spoilage risk.
- Batch planning: do not make more than can be sold.
- A finished-goods shelf with freshness, value at risk and sell/discard actions, sortable by expiry.
- A visual expiry state with a cause note and a disposal action.
- Storage upgrades that extend shelf life at a capital cost.
- Market listings for finished goods with demand notes and volume limits.
- An empty state: "No processing line yet. Build a creamery or cannery to turn raw goods into finished products."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice lines, batches and shelf | partial | partial | no | `ProcessingDesk` (`processing-desk.tsx:134`) lists records; the bounded `valueAdded` desk slice (`protocol.ts:949`) is never read by it |
| Recipe card with yield, cost, price, shelf life | partial | partial | no | `processing-batch-wizard.tsx:74-95` previews lot facts; `PROCESSING_LINES` (`value-added-processing.ts:56`) is not shown |
| Start a batch with an eligible raw lot | partial | partial | no | Wizard picks from `processingInputs` (`processing-plan.ts:77`); eligibility is not filtered by line input |
| Batch-size trade-off preview | partial | partial | no | Quantity input (`processing-batch-wizard.tsx:157-189`) with max, but no revenue-versus-spoilage lines |
| Sell a finished lot | partial | partial | no | `sell_direct` (`action-catalog.ts:565-572`) and `sell_product`; finished-good gate runs server-side (`value-added-processing.ts:533`) |
| Freshness and days remaining | no | no | no | `get_value_added_status` computes `shelfLifeRemainingDays` (`src/farmbench/tools/registry/value-added-processing.ts:183-192`) but nothing renders it |
| Expiry alert | partial | partial | no | `valueAddedAlerts` (`observe-alerts.ts:2114`) feeds generic alerts with days-to-expiry text |
| Expired lot rejected with disposal action | partial | partial | no | `EXPIRED_PRODUCT` block (`value-added-processing.ts:533-555`); `dispose_expired_finished_good` is a specialist form |
| Raw-versus-processed comparison | no | no | no | No projection or screen |
| Storage upgrade to extend shelf life | no | no | no | No cold-storage upgrade exists |
| Empty state | no | no | no | The desk shows an empty record list, not a teaching state |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, alert text or record row; no = nothing in the dashboard.

## Gaps

- The Processing desk is a record browser, not a processing surface: `processing-desk.tsx:139-167` filters records by regex and offers quick actions; it never shows line capacity, today's processed kg, recipe cards or a shelf.
- The engine already publishes everything a shelf needs - `shelfLifeDays`, `spoiled`, `processedKg`, `packagingState` (`value-added-processing.ts:486-520`) and per-lot `shelfLifeRemainingDays` from `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:183-192`) - but `valueAddedObservation` reduces it to four counts (`observe-alerts.ts:2189-2203`), and the desk ignores even that slice.
- Spoilage is only an alert sentence. `advanceProcessingNight` writes down 60% of the lot (`SHELF_LIFE_SPOILAGE_SHARE`, `value-added-processing.ts:295`, `:1029-1140`) and `valueAddedAlerts` says "expires in N day(s)" (`observe-alerts.ts:2140-2180`), but no card greys out, no value-at-risk total exists and no cause note explains what happened.
- The batch wizard has no economic preview: `processingPlan` (`processing-plan.ts:112-189`) lists input, product, quantity and value, but not expected output, labour and energy cost, expected revenue or shelf life - all of which `processValueAddedBatch` computes (`value-added-processing.ts:847-857`).
- No raw-versus-processed comparison: the wizard never shows what the raw lot is worth if sold today beside the processed net.
- No line management: `build_processing_line` (`value-added-processing.ts:89`) and `get_value_added_status` (`:170`) are specialist tools with no line header, capacity meter or condition readout.
- The finished-good price register is invisible: `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:207`) exists, and the `EXPIRED_PRODUCT` gate protects the sale, but the player sees the price only on the sale form.
- `suggestions.ts:97-341` never suggests a ready batch, an expiring lot or a free line; alerts only surface expiry indirectly.

## Proposed UX

- **Processing desk header.** One line per owned line: name, `today 84 of 180 kg`, condition chip, and a `Run batch` button. Lines collapse to a row; only the selected line expands, so six lines never become six panels.
- **Recipe cards** inside a line: product icon, input chip (`milk`), yield (`4.5% -> 8 kg per 180 kg`), labour and energy per kg, finished price, shelf life, and a one-line `what this needs`. A `Compare with selling raw` link toggles a two-row mini table (raw net now versus processed net at the register price) with the time and spoilage risk stated.
- **Batch sheet** (from `Run batch`): raw-lot picker filtered to the line's accepted inputs, a batch-size slider with live yield and cost lines (raw value, labour, energy, packaging), expected revenue, a shelf-life line and a warning when the batch exceeds likely demand. Confirm is `Open processing form`; the preview is labelled `estimate` because the engine settles yield.
- **Finished-goods shelf.** Lot cards sorted by `Expires soonest`: product art, quantity with unit, made-on day, a freshness bar with a text state (`fresh` / `use soon` / `expires tomorrow` / `expired`), current value, and `Sell` / `Discard`. A summary line above the shelf reads `3 lots expire this week, $420 at risk`.
- **Expired state.** The card greys, the state reads `EXPIRED - cannot be sold`, a cause note (`held 12 days past a 45-day shelf life`) sits below, and the actions become `Discard` / `Compost`.
- **Empty state.** `No processing line yet. Build a creamery or cannery to turn raw goods into finished products.` with a `See lines` button that opens the build form.
- Primary flow: Processing -> line -> recipe -> batch sheet -> preview -> confirm -> batch result -> shelf -> sell or discard.

## Data and server needs

- Type the `valueAdded` desk slice (`protocol.ts:949`) instead of `unknown`: lines (id, kind, label, capacityKgPerDay, usedTodayKg, condition), batches (id, output lot, kind, produced day, shelf life, days remaining, spoiled), finished lots (product, quantity, unit, value, sale price, expected revenue) - the engine already returns all of it in `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:170-280`).
- Project the per-line accepted input ids and the `PROCESSING_LINES` profile fields (yield, labour minutes, energy, shelf life, register price) so the recipe card is catalog-driven, not hard-coded.
- Return a structured batch receipt (`costCents`, `processedKg`, `outputKg`, `outputValueCents`, `remainingCapacityKg`) into `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) so the ticket and the shelf reconcile.
- Expose the `EXPIRED_PRODUCT` / `TRACEABILITY_INCOMPLETE` / `WITHDRAWAL_ACTIVE` gate result on the lot card before the sell action (`value-added-processing.ts:533-575`).
- Redaction: keep the spoilage share and cost formulas server-side; show the applied values and the days remaining.

## Accessibility

- Freshness is a text label plus a bar (`fresh`, `use soon`, `expires tomorrow`, `expired`), never colour alone; the bar has an accessible name with the days remaining.
- Quantities carry units (`kg`, `L`, `bunches`) and prices show per-unit and total in tabular figures.
- The shelf can be sorted and filtered by expiry from the keyboard, with a text summary (`3 lots expire this week, $420 at risk`).
- Keyboard path: Processing -> line -> recipe -> batch sheet -> preview -> confirm -> shelf -> sell/discard, with focus trapped in the batch sheet.
- Reduced motion turns off the product pop-in and the freshness bar transition; the values are unchanged.

## Player mental model and learnability

- **Prerequisites:** the student has raw goods (milk, meat, produce), storage space and a market.
- **Likely misconception:** processing always pays more. It adds time, labour and spoilage risk, and an expired lot is worth nothing.
- **First success:** run one butter batch, collect it to the shelf, and sell it in date with the shelf price matching the ticket.
- **Teaching order:** one recipe -> the batch preview -> the shelf and freshness -> selling in date -> expiry and disposal -> raw-versus-processed comparison.
- **Safe practice:** the first batch is small and guided; the batch can always be sized down; `Sell raw instead` sits beside every batch preview.

## Usability risks

- **Making a batch bigger than demand** - prevention: the preview warns `Shelf life is 45 days - you have 18 days of demand` and shows value at risk; recovery: shrink the batch before confirming.
- **Trying to sell an expired lot** - prevention: the card is greyed with `EXPIRED - cannot be sold` and the Sell button is disabled with a reason; recovery: `Discard` or `Compost` with the cause note.
- **Forgetting a lot on the shelf** - prevention: default sort is `expires soonest` and the summary totals value at risk; recovery: sell at the register price or discard.
- **Trust risk - shelf price differs from the sale ticket** - prevention: the shelf shows the engine register price and the ticket reconciles to it; a mismatch is shown as a mismatch, never hidden.

## Emotional experience and pacing

- **Before:** craft pride - turning raw goods into something finished.
- **During:** planning tension between batch size, time and demand.
- **After:** satisfaction on an in-date sale; a fair lesson when something spoils.
- **Peak and ending:** the finished lot appearing on the shelf is the peak; the sale ticket is the ending. Remove waste without teaching: a spoiled lot always explains why.

## Juice and feedback moments

- **Batch completes** (level 2): the finished lot settles onto the shelf with its freshness bar; reduced motion: instant card; sound: none.
- **Sale posted** (level 3, milestone): the shelf card clears and cash posts at the register price; reduced motion: static receipt; sound: a canning pop, opt-in.
- **Expiry warning** (level 1): the freshness bar turns amber with a text label; reduced motion: label only; sound: none.
- **Spoiled lot** (level 2): the card greys with the cause note and never mints cash; reduced motion: static state; sound: none.

## Open questions

- Do students plan batch size to demand, or overshoot once before learning?
- Is the shelf or the market the better place to teach finished-good pricing?
- Does a spoiled lot teach more when kept in shelf history than when removed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The recipe card shows yield, cost, expected price and shelf life before a batch starts.
- [ ] The finished lot shows a live freshness state and days remaining.
- [ ] Selling an in-date lot posts the register price; an expired lot is rejected with an explanation and a disposal action.
- [ ] The player can compare `sell raw` versus `process and sell` before committing.
- [ ] Batch-size trade-offs (more product versus spoilage risk) are visible in the preview.
- [ ] The sale ticket reconciles to the price shown on the shelf.
- [ ] A spoiled lot stays visible and never mints cash.

## Core dependencies (out of scope)

- Exact processing yields, line costs, finished-good prices and shelf-life bands are catalog and engine values; the UI displays them.
- Cold-chain and storage-temperature modelling are engine rules; the UI shows the resulting shelf life.
- Buyer demand curves and finished-good market depth come from the market engine.
- Recipe unlocks, line upgrades and storage capital projects depend on the building/catalog system.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The Processing desk is a record browser, not a processing surface: `processing-desk.tsx:139-167` filters records by regex and offers quick actions; it never shows line capacity, today's processed kg, recipe cards or a shelf.
  - The engine already publishes everything a shelf needs - `shelfLifeDays`, `spoiled`, `processedKg`, `packagingState` (`value-added-processing.ts:486-520`) and per-lot `shelfLifeRemainingDays` from `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:183-192`) - but `valueAddedObservation` reduces it to four counts (`observe-alerts.ts:2189-2203`), and the desk ignores even that slice.
  - Spoilage is only an alert sentence. `advanceProcessingNight` writes down 60% of the lot (`SHELF_LIFE_SPOILAGE_SHARE`, `value-added-processing.ts:295`, `:1029-1140`) and `valueAddedAlerts` says "expires in N day(s)" (`observe-alerts.ts:2140-2180`), but no card greys out, no value-at-risk total exists and no cause note explains what happened.
  - The batch wizard has no economic preview: `processingPlan` (`processing-plan.ts:112-189`) lists input, product, quantity and value, but not expected output, labour and energy cost, expected revenue or shelf life - all of which `processValueAddedBatch` computes (`value-added-processing.ts:847-857`).
  - No raw-versus-processed comparison: the wizard never shows what the raw lot is worth if sold today beside the processed net.
  - No line management: `build_processing_line` (`value-added-processing.ts:89`) and `get_value_added_status` (`:170`) are specialist tools with no line header, capacity meter or condition readout.
  - The finished-good price register is invisible: `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:207`) exists, and the `EXPIRED_PRODUCT` gate protects the sale, but the player sees the price only on the sale form.
  - `suggestions.ts:97-341` never suggests a ready batch, an expiring lot or a free line; alerts only surface expiry indirectly.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
