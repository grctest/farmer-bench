# Canning line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-03-canning-line.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the canning line is available through the generic build/process/status tools, but it has no Shop card, line card, batch preview, long-shelf-life warnings or read-only sale panel, so the "approachable first line" story is untold.

## What the prompt asks for

- Make canning the approachable first processing line: modest capital, high yield, long shelf life.
- Show 90% yield and 365-day shelf life as the reasons to choose it.
- Keep the $12/kg price honest and market-set.
- Let the player batch real raw lots and inspect outputs.
- Make raw-quality carry-through visible even though the price is lower.
- Warn that even a 365-day shelf is a clock, not forever.
- Keep failures specific and recoverable.
- Provide a Shop card, build confirm, line card, batch dialog, lot inspector, sale panel and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop entry for canning | no | no | no | Shop tabs are seeds, inputs, animals, equipment and people (`shop-dialog.tsx:8-16`); `build_processing_line` is a More-tools specialist |
| Build the line ($32,000) | partial | yes | no | `build_processing_line` via More tools (`action-catalog.ts:624-640`) or Manual; schema form and dry-run |
| Line card (capacity, stock age) | no | no | no | `valueAddedObservation` counts only (`observe-alerts.ts:2029-2040`) |
| Batch with 90% output preview | partial | partial | no | `process_value_added_batch` generic form (`schema-form.tsx`); no in/out kg or gross preview |
| Lot inspector | partial | partial | no | Aggregated inventory in Holdings (`holdings-card.tsx`) |
| Long shelf-life warnings | partial | partial | no | Engine alerts only; no 365-day clock, amber at 45 days / red at 10 |
| Read-only $12/kg sale | partial | partial | no | `sell_product` / `sell_direct`; no price board |
| Raw-quality carry-through | no | no | no | Quality is not shown per lot in any UI |
| Empty state | no | no | no | No "No raw lots" state |

## Gaps

- The line is not in the Shop, so the recommended-first-line framing never appears.
- No line card or capacity gauge; the one-batch-at-a-time steady rhythm is invisible.
- No batch preview with 90% yield and estimated gross, and no per-lot quality.
- No shelf-life clock at all - the long shelf is presented as infinite because nothing tracks it.
- No price board or sale gate explanation; the "$12/kg, steady, low-waste" identity is not stated.

## Proposed UX

- **Shop → Processing** card: "$32,000. 240 kg/day. Keeps about 90% of the input. Jars last a year. Sells near $12/kg - a steady, low-waste line." Mark it "Recommended first line".
- **Build confirm** with capital, included assets and placement.
- **Holdings → Processing** line card: capacity, batches, stock age, days to expiry and next action.
- **Batch dialog**: raw-lot picker (surplus or low-grade lots flagged as good candidates), kg slider, preview "1,000 kg → 900 kg canned, 365-day shelf, est. $10,800 gross".
- **Lot inspector** with quality carried from the raw lot, and **sale panel** with the read-only price.
- **Aging strip**: gentle amber at 45 days, red at 10, with the honest note that even a year ends.
- **Glut helper** on the harvest result: "Turn this harvest glut into canned goods" link into the batch dialog.
- Primary flow: harvest surplus → Shop/build → batch → store → sell across the year.

## Data and server needs

- `ProcessingLineView`, `FinishedGoodLotView` (including carried quality and shelf remaining), `ProcessingQuoteView` with the 90% yield and read-only price.
- Extend `valueAddedObservation` (`observe-alerts.ts:2029-2040`) or add a processing projection.
- Protocol: `ProcessingLineView`, `FinishedGoodLotView`, `ProcessingQuoteView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/processing`, `GET /api/sessions/:id/lots/:lotId`.
- Redactions: sale prices live under `market`, skipped by Records (`records.ts:15-29`); serve them explicitly. Seed redaction (`observation.ts:22-36`) is not relevant.

## Accessibility

- Keyboard path build → batch → sell.
- Shelf life is text plus a bar; the kg control has a numeric field.
- Units are kg, $/kg, $ and days; reduced motion and screen-reader labels on gauges.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell canned goods without the raw payload.
- [ ] 90% yield and 365-day shelf are visible before commitment.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported even on the long clock.
- [ ] Quality carries into the finished lot.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
