# Value-added goods - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/41-value-added-goods-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the strongest of this batch on the processing spine. The server publishes a full value-added board — lines, batches, finished lots, catalogue with labour and energy per kg, spoiled-batch counts (`src/_elysia/app/src/protocol.ts:3006-3084`) — the client renders an aging clock and shelf state (`processing-desk.tsx:159-175`, `:555-673`), and the batch wizard previews yield, cost and revenue as an estimate (`processing-batch-wizard.tsx:89-99`, `:242-272`). Gaps remain: no named recipes, no player-controlled batch-size stepper (the tool consumes the whole lot — `:148`), no visible "sell raw instead" comparison, and no in-dialog receipt for starting a batch or selling a finished lot.

## What the prompt asks for

- Make the processing chain legible: raw lot in, line and recipe, yield, finished lot out.
- Show the finished-good price before committing and the shelf-life clock after.
- Make spoilage a real, fair consequence: an expired lot is rejected, not silently discounted.
- Let the player compare selling raw versus processing, including time, labour and spoilage risk.
- Teach batch planning: do not make more than you can sell.
- Provide a processing line, batch dialog, finished-goods shelf, spoilage state and market listings.
- Preview yield, cost, expected revenue, shelf life and the sell-raw alternative.
- End batch start and sale in an in-dialog receipt whose price matches the shelf.
- Give AI mode a processing view with batch, recipe, shelf-life and sale calls.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processing line with capacity, condition and recipe cards | partial | partial | no | `protocol.ts:3006-3019`; `processing-desk.tsx:310-367`; catalogue `:3058-3070` |
| Batch wizard with line and lot pickers | partial | partial | no | `processing-batch-wizard.tsx:158-214`, `:191-202` |
| Yield, cost and revenue preview | partial | partial | no | `batchPreview` `:89-99`; estimate state `:242-265`; note `:272` |
| Named recipes (cheese, butter, canned, cured) | no | no | no | Lines are `kind`/`label` only `protocol.ts:3007-3017`; no recipe list |
| Player-set batch size with yield updating | no | no | no | Tool consumes the lot `processing-batch-wizard.tsx:148`; quantity derived `:73-82` |
| Sell-raw comparison beside the batch | no | no | no | No comparison in `:242-272` |
| Finished-goods shelf with freshness and price | yes | partial | no | `processing-desk.tsx:555-673`; `protocol.ts:3043-3055` |
| Aging clock and days-to-expiry | yes | yes | no | `processing-desk.tsx:159-175`; `protocol.ts:3034` |
| Spoilage state with cause and disposal | partial | partial | no | Expired card `processing-desk.tsx:641-673`; `Sell for salvage` / `Dispose` `:673`; spoiled count `:359-362` |
| Shelf price equals sale ticket price | no | no | no | `registerPriceCentsPerKg` published `protocol.ts:3051`; no reconciliation guard in UI |
| In-dialog receipt for batch and sale | no | no | no | Generic receipt `action-dialog.tsx:969-1129`; wizard ends at form `processing-batch-wizard.tsx:272` |
| Empty states for no line / no raw lot | yes | yes | no | `processing-batch-wizard.tsx:184`, `:200-202` |
| AI processing view | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no shelf-life payload |

## Gaps

- There are no named recipes. Lines carry `kind`, `label`, `yieldRatio`, `shelfLifeDays` and `salePriceCentsPerKg` (`protocol.ts:3007-3017`, `:3058-3070`) but no recipe card with inputs, time, labour and a price band.
- Batch size is not player-controlled. `process_value_added_batch` has no quantity argument and consumes the lot (`processing-batch-wizard.tsx:148`); the wizard derives a quantity from lot kg and line capacity (`:73-82`), so a stepper with a live yield preview does not exist.
- No sell-raw alternative is shown. The preview lists line capacity and preview lines (`processing-batch-wizard.tsx:242-265`) with no "sell raw instead" comparison.
- The note `engine settles yield, grade and value when the batch runs` (`processing-batch-wizard.tsx:272`) is honest, but it means the expected price cannot be guaranteed as a settled value; it needs a clear `estimate` tag, which the preview already carries (`:242`).
- Spoilage is visible but the cause is generic (`processing-desk.tsx:641-673`), and `Sell for salvage` (`:673`) risks looking like a discounted sale rather than a rejected lot.
- No shelf-price/ticket reconciliation guard exists; `registerPriceCentsPerKg` is published (`protocol.ts:3051`) but not pinned against the sale.
- No in-dialog receipt: the wizard ends at a form note, and the generic receipt (`action-dialog.tsx:969-1129`) does not carry made-on/expiry dates.

## Proposed UX

- **Processing line card** with capacity, condition, power and recipe cards showing input icons, yield, time, expected price band and shelf life from the published catalogue (`protocol.ts:3058-3070`). No line: `No processing line yet. Build a creamery or cannery...`
- **Batch dialog** reusing the shared preview + receipt: raw-lot picker limited to eligible lots (product, quantity, days left), a batch-size stepper bounded by line capacity and lot quantity with an updating yield preview, a cost breakdown (raw value, labour, energy, packaging) and expected revenue, plus a `Sell raw instead` comparison in the same block.
- **Finished-goods shelf**: lot cards with product art, quantity, made-on date, freshness word + bar, current value and `Sell` / `Discard`; sortable by `expires soonest` with a summary (`3 lots expire this week, $420 at risk`). Expired cards read `EXPIRED - cannot be sold` in text with a `what caused this?` note.
- **Spoilage state**: greyed card kept in history with cause; `Discard` / `Compost` actions, never a silent discount.
- **In-dialog receipts**: starting a batch ends on raw lot consumed, yield made, cost lines and made-on/expiry dates; selling ends on quantity, published unit price, fees and net, with `Make another` / `Done`. The ticket price equals the shelf price or the sale is blocked.
- **Market listings**: published finished-good prices by buyer with demand notes and volume limits; the player never types a price.
- **Manual**: keep the processing and finished-goods forms; render the same preview block and shelf table from published data.
- **AI cockpit**: a processing view — batch, line, shelf-life reasoning and sale — each figure linked to the settled result.

## Data and server needs

- Publish named recipes with inputs, yield, time, labour and price band, and make batch size a real bounded argument so the preview can update with it.
- Publish a once-only batch-start receipt and a sale receipt that pins the published shelf price, with a reconciliation flag when they differ.
- Publish spoilage cause and a kept-in-history expired card with disposal cost.
- Publish buyer demand and volume limits per finished good.
- Redaction: finished-good prices are farm-private contract terms; keep them out of shared leaderboards and compare views.

## Accessibility

- Keyboard path from building card to line, recipe, batch dialog and shelf; dialogs trap focus and Escape returns to the line.
- Freshness is a text label (`fresh`, `use soon`, `expires tomorrow`, `expired`) plus a bar, never colour alone.
- Quantities carry units (kg, L, loaves) and prices carry per-unit and total.
- The shelf sorts by expiry with a text summary.
- Reduced motion turns off product pop-in.
- At 360 px shelf cards stack with freshness bar, expiry word and buttons on their own lines; the batch dialog puts the deal block above a sticky footer with no horizontal overflow; every target is at least 44 px including the stepper.
- Axe reports no serious/critical violations with the batch dialog and shelf open; the freshness bar's name is text state plus days (`use soon - 3 days left`).

## Player mental model and learnability

- **Prerequisites:** the student has raw goods, storage and a market.
- **Likely misconception:** processing always pays more. It adds time, labour and spoilage risk, and an expired lot is worth nothing.
- **First success:** make one butter batch, collect it to the shelf and sell it in date with the price matching the shelf.
- **Teaching order:** one recipe, batch preview, shelf and freshness, in-date sale, expiry and disposal, raw-versus-processed comparison.
- **Safe practice:** a guided first batch with a small line and preview; a batch can be sized down; the sell-raw comparison sits beside every batch.

## Usability risks

- **Making a batch bigger than demand** - prevention: preview warns `Shelf life is 21 days - you have 18 days of demand`; recovery: shrink batch size before confirming.
- **Trying to sell an expired lot** - prevention: card greyed with `EXPIRED - cannot be sold`; recovery: Discard or Compost with a cause note.
- **Forgetting a lot on the shelf** - prevention: sort by `expires soonest` and inbox warning `Butter expires in 3 days`; recovery: sell at published price or improve storage.
- **Expecting the shelf price to differ from the ticket** - prevention: shelf price is the published price; recovery: ticket reconciles, and a mismatch blocks the sale.
- **A batch start disabled with no reason** - prevention: Start is paired with the blocking reason (`Line busy until day 214 - queue it or use another line`); recovery: the reason resolves into an action, not a dead button.
- **The expected price read as settled** - prevention: recipe price band tagged estimate (`processing-batch-wizard.tsx:242`); recovery: sale receipt shows the published price and reconciles.

## Emotional experience and pacing

- **Before:** craft pride in turning raw goods into something finished.
- **During:** planning tension - batch size versus time to sell.
- **After:** satisfaction on an in-date sale; a fair lesson when something spoils.
- **Peak and ending:** the finished lot on the shelf is the peak; the sale ticket is the ending. Remove waste without teaching - a spoiled lot always explains why.

## Juice and feedback moments

- **Batch completes** (level 2): finished lot pops onto the shelf with freshness bar; reduced motion: instant card; sound: none.
- **Sale posted** (level 3): shelf card clears and cash posts at published price; reduced motion: static receipt; sound: canning pop, opt-in.
- **Expiry warning** (level 1): freshness bar turns amber with a text label; reduced motion: label only; sound: none.
- **Spoiled lot** (level 2): card greys with cause note, never a cash mint; reduced motion: static; sound: none.

## Open questions

- Do students plan batch size to demand, or overshoot once before learning?
- Is the shelf or the market the better place to teach pricing?
- Does a spoiled lot teach more when kept in history than when removed?

## Acceptance criteria

- [ ] A student can run a batch from raw lot to finished lot to sale without JSON or a tool name.
- [ ] The recipe card shows yield, cost, expected price and shelf life before a batch starts.
- [ ] The finished lot shows a live freshness state and days remaining.
- [ ] Selling an in-date lot posts the published price; an expired lot is rejected with explanation and disposal.
- [ ] The player can compare sell raw versus process and sell before committing.
- [ ] Batch size trade-offs are visible in the preview.
- [ ] The sale ticket reconciles to the shelf price.
- [ ] A spoiled lot is kept visible in history and never mints cash.
- [ ] No raw tool name, JSON, recipe id or lot id appears; the recipe is named and goods are named by product.
- [ ] Batch size is bounded by line capacity and raw lot, unit-labelled and defaulted, with yield updating.
- [ ] The batch review shows yield, cost lines, expected revenue, shelf life and sell-raw before Start.
- [ ] Batch start and sale each end on an in-dialog receipt; sale price equals shelf price or sale is blocked.
- [ ] Freshness is a word plus days, and an expired lot says `EXPIRED - cannot be sold` before any discard action.
- [ ] A test names the no-spoilage-mint rule: an expired lot cannot produce a cash posting on any path.

## Core dependencies (out of scope)

- Exact processing yields, line costs, finished-good prices and shelf-life bands are catalog and engine values; the UI displays them.
- Cold-chain and storage-temperature modelling, buyer demand curves and market depth come from the engine.
- Recipe unlocks and line upgrades depend on the building/catalog system. A batch-size argument and named recipes must be published before the stepper can exist; until then the UI shows the lot-consuming batch honestly rather than implying a size choice.
