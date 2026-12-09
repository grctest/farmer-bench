# Cheese processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-01-cheese-line.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the build, batch, status and disposal tools exist and can be run from More tools or Manual, but there is no Shop processing entry, line card, batch preview, shelf-life clock or sale panel.

## What the prompt asks for

- Make the cheese line a clear capital decision with an honest payback picture.
- Make the batch real: a raw lot goes in, a processed lot comes out and can be inspected.
- Make the 60-day shelf life a visible clock, not a surprise.
- Make the $85/kg sale price feel market-set and trustworthy - the player never types a price.
- Teach that raw quality carries into the finished lot.
- Make a bad batch, a stale lot or a blocked sale recoverable.
- Provide a Shop card, build confirm, line card, batch dialog with a raw-lot picker, lot inspector, sale panel and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop entry for the cheese line | no | no | no | The Shop has only seeds, inputs, animals, equipment and people tabs (`shop-dialog.tsx:8-16`); `build_processing_line` is a specialist tool |
| Build the line ($90,000) | partial | yes | no | `build_processing_line` reachable from More tools (`action-catalog.ts:624-640`, `tool-index-dialog.tsx`) or the Manual tool browser; schema form and dry-run preview |
| Line card (capacity, batches, stock age) | no | no | no | `valueAddedObservation` exposes only counts (`observe-alerts.ts:2029-2040`); no per-line view is projected |
| Batch with raw-lot picker and yield preview | partial | partial | no | `process_value_added_batch` form has generic lot/id fields (`schema-form.tsx`); no in/out kg, yield or value preview |
| Lot inspector (kg, grade, age, shelf life) | partial | partial | no | Inventory aggregates lots in Holdings (`holdings-card.tsx`); no lot detail with shelf-life remaining |
| Shelf-life clock and spoilage warnings | partial | partial | no | Engine alerts exist (`valueAddedAlerts` in `observe-views.ts`), shown as flat alert text; no clock on a card |
| Read-only sale price | partial | partial | no | `sell_product` / `sell_direct` exist as tools; no price board, and the generic sale form does not show the $85/kg register |
| Payback estimate | no | no | no | No component computes or shows payback |
| NAV counted once | partial | partial | no | NAV is a HUD number (`view-model.ts:156-162`); no contribution breakdown |
| Empty state | no | no | no | More tools shows the raw tool, not "No raw milk lots available" |

## Gaps

- The processing line is buried behind raw tool names in More tools; a student would never discover it from the Shop.
- `valueAddedObservation` is counts only - no line kind, capacity, batches in flight, oldest stock age or days to spoilage - so a line card cannot be built without a new projection.
- No batch dialog with valid raw-lot filtering, a kg cap by capacity, or a live in/out/yield/value preview.
- No shelf-life countdown or aging warnings on any surface; spoilage only appears as alert text.
- No price board or read-only sale panel; no payback estimate; no NAV contribution breakdown.
- No empty states for "no raw milk lots" or "no batches yet".

## Proposed UX

- **Shop → Processing tab** with a line card: "Cheese line - $90,000. Turns milk into cheese. 120 kg/day, about 11 kg cheese per 100 kg milk, 60-day shelf life, sells near $85/kg", plus a small "payback at current prices" estimate marked as an estimate.
- **Build confirm**: exact capital, what is included, where it appears in Holdings, and a "this cannot be undone quickly" note.
- **Holdings → Processing** section with one card per line: capacity gauge, batches in progress, oldest stock age, days to spoilage, and a "next best action" sentence.
- **Batch dialog**: raw-lot picker limited to valid lots, a kg slider capped by remaining capacity with a numeric field, and a live preview (in kg → out kg, quality carried, shelf life, estimated gross, and "price is market-set").
- **Lot inspector**: batch id, source lot, made-on day, age, shelf life remaining, kg, grade, value.
- **Sale panel**: read-only $85/kg, buyer list, net proceeds and gate status; a blocked sale explains the lien or gate.
- **Aging warnings** amber at 15 days, red at 5, with kg at risk; spoilage reported as "18 kg of cheese passed its shelf life and lost most of its value."
- Primary flow: Shop → build confirm → Holdings line card → batch preview → run → lot inspector → sell or hold → reconcile the ledger.

## Data and server needs

- `ProcessingLineView` per line: id, kind, label, capacity kg/day, used today, batch count, oldest stock age, days to spoilage and NAV contribution.
- `FinishedGoodLotView` per finished lot: id, product, kg, grade, source lot, made-on day, shelf days remaining, value and sale-gate status.
- `ProcessingQuoteView`: yield ratio, read-only price/kg, estimated output and gross for a prospective batch.
- `valueAddedObservation` (`observe-alerts.ts:2029-2040`) must gain per-line and per-batch detail, or a new projection replaces it.
- Protocol: `ProcessingLineView`, `FinishedGoodLotView`, `ProcessingQuoteView`, `ShelfLifeView`; structured preview sections beyond primitive `details` (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/processing`, `GET /api/sessions/:id/processing/lines/:lineId`, `GET /api/sessions/:id/lots/:lotId`.
- Redactions: Records skips `market` (`records.ts:15-29`) so the price register must be served deliberately; `redactSeeds` (`observation.ts:22-36`) does not affect this data.

## Accessibility

- Keyboard path Shop → build confirm → batch → sell.
- The shelf-life clock has text ("12 days left") plus a bar and is colour-blind safe.
- Units are kg, $/kg, total $ and days; the kg slider has a numeric field and step buttons.
- Reduced motion on the aging animation; capacity and shelf-life gauges have screen-reader labels.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build the line, run a batch and sell cheese without the raw payload.
- [ ] The $90,000 cost and the 11% yield are shown before commitment.
- [ ] The batch preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and enforced at every outlet.
- [ ] Shelf life and spoilage are visible before loss and reported after.
- [ ] Raw-lot quality carries into the finished lot.
- [ ] The line and stock contribute to NAV exactly once.
- [ ] Every failure is specific, non-destructive and recoverable.

## Core dependencies (out of scope)

- Exact line capital, throughput, yield, shelf-life and price tables.
- Spoilage share past shelf life, batch-minting rules and id formats.
- Sale-gate enforcement across outlets, lien checks and NAV computation.
