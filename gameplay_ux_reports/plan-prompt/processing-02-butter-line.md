# Butter processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-02-butter-line.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the butter line can be built, fed and inspected through the generic processing tools in More tools or Manual, but the Shop entry, line card, batch preview, shelf-life clock and read-only sale panel are missing.

## What the prompt asks for

- Make the low yield understandable up front: lots of raw input, little output, high per-kg value.
- Make the $45,000 build and the 45-day shelf life honest parts of the decision.
- Let the player run, inspect and sell real batches.
- Show that raw quality carries into the finished butter.
- Enforce the market price at every outlet; no player-typed price.
- Make spoilage and sale blocks visible and recoverable.
- Provide a Shop card, build confirm, line card, batch dialog, lot inspector, sale panel and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop entry for butter | no | no | no | Shop tabs are seeds, inputs, animals, equipment and people (`shop-dialog.tsx:8-16`); the line is a specialist tool |
| Build the line ($45,000) | partial | yes | no | `build_processing_line` in More tools (`action-catalog.ts:624-640`) or Manual; schema form and dry-run |
| Line card (capacity, stock age, spoilage) | no | no | no | `valueAddedObservation` is counts only (`observe-alerts.ts:2029-2040`) |
| Batch with input/output preview | partial | partial | no | `process_value_added_batch` generic form (`schema-form.tsx`); no 4.5% yield preview or estimated gross |
| Lot inspector (kg, grade, shelf left) | partial | partial | no | Holdings aggregates inventory by product (`holdings-card.tsx`); no per-lot detail |
| Shelf-life clock and aging warnings | partial | partial | no | Engine alerts only, shown as flat text (`valueAddedAlerts`); no 45-day clock |
| Read-only sale price ($95/kg) | partial | partial | no | `sell_product` / `sell_direct` tools; no price board and no gate explanation |
| Six-line cap visible | no | partial | no | The engine caps at six lines (`value-added-processing.ts:288`); the UI only shows the refusal after the fact |
| NAV once | partial | partial | no | NAV in the HUD (`view-model.ts:156-162`); no contribution detail |
| Empty state | no | no | no | No "No cream lots" state |

## Gaps

- No processing tab in the Shop, so the butter line is not discoverable as a business decision.
- No line card or capacity gauge; the per-line kind, remaining capacity and aging stock are not projected.
- The dramatic 4.5% input-to-output ratio is never stated; the batch form gives no output kg or gross.
- No shelf-life countdown with amber at 10 days and red at 3, and no "kg at risk".
- No price board; the $95/kg register and buyer list are invisible.
- No six-line-cap comparison between butter, cheese and the other lines.

## Proposed UX

- **Shop → Processing** card: "$45,000. 180 kg/day. About 4.5 kg butter per 100 kg milk. Sells near $95/kg. Best for small, high-value batches."
- **Build confirm** with capital, included assets, placement and a clear commitment warning.
- **Holdings → Processing** line card: capacity, batches, stock age, days to spoilage and next best action.
- **Batch dialog**: valid raw-lot picker, kg slider capped by capacity, preview "1,000 kg milk → 45 kg butter, shelf 45 days, est. gross $4,275", with the input-to-output ratio stated plainly.
- **Lot inspector** and **sale panel** with $95/kg read-only, buyer list, net proceeds and gate status.
- **Aging strip** on the lot: amber at 10 days, red at 3, with kg at risk.
- **Line comparison** chip on the Shop card: butter versus cheese on the same milk, using the six-line cap.
- Primary flow: Shop → build → pick cream lot → preview → run → inspect → sell or hold → reconcile margin.

## Data and server needs

- `ProcessingLineView` (kind, capacity, used, batches, oldest age, days to spoilage, NAV), `FinishedGoodLotView` (kg, grade, made-on, shelf left, value, gate), `ProcessingQuoteView` (yield, price/kg, estimated output/gross).
- Extend `valueAddedObservation` (`observe-alerts.ts:2029-2040`) or add a dedicated processing projection.
- Protocol: `ProcessingLineView`, `FinishedGoodLotView`, `ProcessingQuoteView`, `ShelfLifeView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/processing`, `GET /api/sessions/:id/lots/:lotId`.
- Redactions: the sale price lives under `market`, which Records skips (`records.ts:15-29`); serve it explicitly. `redactSeeds` (`observation.ts:22-36`) is not relevant here.

## Accessibility

- Keyboard path build → batch → sell.
- Shelf life is text plus a bar and colour-blind safe; the kg slider has a numeric field.
- Units are kg, $/kg, $ and days; gauges have screen-reader labels and reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell butter without the raw payload.
- [ ] The 4.5% yield and 45-day shelf are shown before commitment.
- [ ] The preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and consistent at all outlets.
- [ ] Spoilage is warned before and reported after.
- [ ] Quality carries from the raw lot to the finished lot.
- [ ] NAV counts the line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and id format.
- Sale gates, lien checks and NAV.
