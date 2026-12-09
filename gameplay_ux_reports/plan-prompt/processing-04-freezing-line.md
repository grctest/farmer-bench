# Freezing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-04-freezing-line.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the freezer can be built and fed through the generic processing tools, but there is no throughput gauge, idle-capacity nudge, batch preview or shelf-life clock.

## What the prompt asks for

- Make freezing the throughput champion: 300 kg/day and 97% yield.
- Show the $56,000 capital and 180-day shelf as the trade-off for that speed.
- Keep the $15/kg price market-set and consistent.
- Encourage planning volume, not one-off batches - an idle freezer is wasted capital.
- Make raw quality carry through and spoilage visible.
- Keep every failure specific and recoverable.
- Provide a Shop card, line card with throughput gauge, batch dialog, lot inspector and sale panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop entry for freezing | no | no | no | Shop tabs are seeds, inputs, animals, equipment and people (`shop-dialog.tsx:8-16`); the line is a More-tools specialist |
| Build the line ($56,000) | partial | yes | no | `build_processing_line` via More tools (`action-catalog.ts:624-640`) or Manual; schema form and dry-run |
| Throughput gauge (used/total today) | no | no | no | `valueAddedObservation` counts only (`observe-alerts.ts:2029-2040`); no per-line capacity is projected |
| Idle-capacity nudge | no | no | no | No component reads remaining capacity |
| Batch preview (97% out, gross) | partial | partial | no | `process_value_added_batch` generic form (`schema-form.tsx`); no output kg or value preview |
| Lot inspector and shelf-life clock | partial | partial | no | Aggregated inventory in Holdings (`holdings-card.tsx`); engine alerts only for spoilage |
| Read-only sale price ($15/kg) | partial | partial | no | `sell_product` / `sell_direct` tools; no price board |
| Empty state | no | no | no | No "Freezer empty" state |

## Gaps

- No Shop card, so the volume-line identity is not communicated.
- No utilization gauge or idle-capacity cost nudge, which is the prompt's central management lesson.
- No batch preview showing 97% yield and estimated gross for a large batch.
- No shelf-life clock with amber at 30 days and red at 7, and no spoilage report with kg and value lost.
- No price board or gate explanation.

## Proposed UX

- **Shop → Processing** card: "$56,000. 300 kg/day. Keeps about 97%. 180-day shelf. Sells near $15/kg - the volume line."
- **Build confirm** with capital, included assets and placement.
- **Holdings → Processing** line card with a throughput gauge (used/total today), batches, stock age, days to expiry and an explicit "line is idle - feed it" prompt when unused.
- **Batch dialog**: raw-lot picker, a large kg slider, preview "2,000 kg → 1,940 kg frozen, 180-day shelf, est. $29,100 gross".
- **Lot inspector** and **sale panel** with the read-only price.
- **Utilization strip** across days: "Line used 45% today - idle capacity costs you", with a three-day sparkline.
- **Aging strip** amber at 30 days, red at 7; spoilage reported with kg and value lost.
- Primary flow: build → keep the line busy for three days → inspect → sell.

## Data and server needs

- `ProcessingLineView` with capacity, used today, utilization trend, batches, oldest age and days to spoilage; `FinishedGoodLotView`; `ProcessingQuoteView`.
- Extend `valueAddedObservation` (`observe-alerts.ts:2029-2040`) or add a processing projection that includes per-line processed kg per day.
- Protocol: `ProcessingLineView`, `UtilizationView`, `FinishedGoodLotView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/processing`, `GET /api/sessions/:id/lots/:lotId`.
- Redactions: Records skips `market` (`records.ts:15-29`); serve the price register explicitly. `redactSeeds` (`observation.ts:22-36`) is not relevant.

## Accessibility

- Keyboard path build → batch → sell.
- Utilization and shelf life have text plus bars; the kg control has a numeric field.
- Units are kg, kg/day, $/kg, $ and days; gauges have screen-reader labels and reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, batch and sell frozen goods without the raw payload.
- [ ] 97% yield and 300 kg/day are visible before commitment.
- [ ] Idle capacity is surfaced as an economic nudge.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
