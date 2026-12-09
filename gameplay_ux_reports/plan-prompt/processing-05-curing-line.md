# Curing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-05-curing-line.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the curing line is buildable and runnable through generic processing tools, but there is no line card, quality-development view, shelf-life clock or premium-lot guidance.

## What the prompt asks for

- Make curing feel deliberate: small throughput, 72% yield, 90-day shelf life, premium price.
- Show the $68,000 capital honestly against the slow payback.
- Let the player inspect quality development, not just kilograms.
- Keep the $30/kg price market-set and consistent.
- Make a stale or badly timed lot visible and recoverable.
- Encourage choosing curing for the right raw lots (quality over volume).
- Provide a Shop card, build confirm, line card, batch dialog, lot inspector, sale panel and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop entry for curing | no | no | no | Shop tabs are seeds, inputs, animals, equipment and people (`shop-dialog.tsx:8-16`); `build_processing_line` is a More-tools specialist |
| Build the line ($68,000) | partial | yes | no | `build_processing_line` via More tools (`action-catalog.ts:624-640`) or Manual; schema form and dry-run |
| Line card (capacity, batches, age) | no | no | no | `valueAddedObservation` counts only (`observe-alerts.ts:2029-2040`) |
| Quality-development view | no | no | no | No component shows per-lot quality or its change during curing |
| Batch dialog with quality-aware lot picker | partial | partial | no | `process_value_added_batch` generic form (`schema-form.tsx`); raw-lot quality is not shown in the picker |
| Lot inspector and shelf clock | partial | partial | no | Aggregated inventory in Holdings (`holdings-card.tsx`); engine alerts only |
| Read-only $30/kg sale | partial | partial | no | `sell_product` / `sell_direct`; no price board |
| Slow-payback honesty | no | no | no | No payback view anywhere |
| Empty state ("curing rewards quality") | no | no | no | No such state |

## Gaps

- No Shop card or payback caution; the slow, premium identity is invisible.
- No line card; the 90 kg/day rhythm and batch ages are not projected.
- The lot picker cannot distinguish a high-quality raw lot from bulk, which is the prompt's key decision.
- No quality curve or quality carry-through display.
- No shelf-life clock with amber at 20 days and red at 5, and no spoilage report.
- No price board or sale gate.

## Proposed UX

- **Shop → Processing** card: "$68,000. 90 kg/day. Keeps about 72%. 90-day shelf. Sells near $30/kg - a small-batch premium line", with a payback caution.
- **Build confirm** with capital, included assets, placement and the payback caution.
- **Holdings → Processing** line card: capacity, batches, stock age, days to expiry, next action.
- **Batch dialog**: raw-lot picker that shows each lot's quality and flags premium candidates, a kg slider, and preview "500 kg → 360 kg cured, 90-day shelf, est. $10,800 gross".
- **Lot inspector**: source, made-on, age, shelf left, kg, grade, value and a small quality-development line.
- **Sale panel** with the read-only price; **aging strip** amber at 20 days, red at 5.
- **Empty state**: "No suitable raw lots - curing rewards quality."
- Primary flow: build → pick a premium lot → preview → run → inspect quality → sell.

## Data and server needs

- `ProcessingLineView`, `FinishedGoodLotView` with carried quality and a quality-development series, `ProcessingQuoteView` with the 72% yield and read-only price.
- Extend `valueAddedObservation` (`observe-alerts.ts:2029-2040`) or add a processing projection.
- Protocol: `ProcessingLineView`, `QualityCurveView`, `FinishedGoodLotView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/processing`, `GET /api/sessions/:id/lots/:lotId`.
- Redactions: `market` is skipped by Records (`records.ts:15-29`), so the price register must be served explicitly; seed redaction (`observation.ts:22-36`) is not relevant.

## Accessibility

- Keyboard path build → batch → sell.
- Aging is text plus a bar; the kg control has a numeric field.
- Units are kg, kg/day, $/kg, $ and days; reduced motion and screen-reader labels on gauges.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell cured goods without the raw payload.
- [ ] 72% yield, 90 kg/day, 90-day shelf and $30/kg are visible before commitment.
- [ ] The line's slow payback is shown honestly.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Quality development during curing, spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
