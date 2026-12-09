# Stored quality aging - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/17-stored-quality-aging-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine keeps a storage-quality record on each lot and can spoil or regrade it, and the dashboard shows aggregate inventory value and can sell or dry through generic forms, but there is no bin card, quality trend, nightly attribution or sell-or-hold projector.

## What the prompt asks for

- Stored quality as a living value: grade, moisture, temperature and days held on every bin card.
- Degradation over time as a clear trend, not a surprise at sale.
- The trade between waiting for price and losing quality: hold, dry or sell to protect value.
- Drying as a recovery tool with a cost and limits.
- A sell-now versus hold projector that includes quality loss.
- Nightly changes visible and attributable: what declined, by how much, and why.
- A Storage card on the HUD, bin cards in Holdings, a nightly journal line and a "quality slipping" suggestion.
- A bin detail chart with grade steps, a drying card and a quality history.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin cards with grade/moisture/temperature/days | no | partial | no | `get_storage_status` returns per-lot moisture, holding window, spoilage and heating as Inbox text (`tools/registry/observability.ts`); `HoldingsCard` inventory rows are product, quantity, value, lot count (`components/play/holdings-card.tsx#inventoryRows`); `TurnContext.inventory` aggregates away lot fields. |
| Quality trend and projection | no | no | no | No component reads `storageQuality`. |
| Sell-or-hold projector | no | no | no | No projection exists. |
| Nightly journal line with cause | no | no | no | Journal records only submitted calls (`game/language.ts`). |
| Dry/aerate a bin | no | partial | partial | Drying tools are specialist forms; no guided chore. |
| Sell from a bin | partial | partial | partial | Generic sale chores/forms; no bin context. |
| Quality alert | no | no | no | `AlertList` is read-only. |
| Quality history | no | no | no | No records view. |

## Gaps

- Lot-level grade, moisture, temperature, days held and `storageQuality` never reach the client; the aggregate hides exactly the values the prompt needs.
- There is no bin-level identity (structure, contents, capacity, aeration status), so "open a bin" has no target.
- Nightly spoilage/regrade changes are not posted to the journal or Inbox; the player discovers the loss at sale.
- The sell preview uses aggregate value, not the regraded lot value with an explanation of the difference from the harvest grade.
- Drying has no cost/expected-recovery preview and no break-even line.
- No alert can be created for grade or moisture, and no automation (aerate when hot, sell if grade drops) exists in the UI.
- The "quality slipping" suggestion is absent from `game/suggestions.ts#buildSuggestions`, which only looks at fields, herds, alerts and deadlines.

## Proposed UX

- **Storage overview** in Holdings: bin cards with crop, bushels, grade, moisture, temperature, days held, a risk pill and estimated value.
- **Bin detail** drawer: a quality-over-time chart with grade steps marked, a projection band at 7 and 30 days, a text summary and a data-table toggle, plus actions `Sell`, `Dry`, `Aerate`, `Move`.
- **Sell-or-hold projector**: "Sell today: $X" versus "Hold 30 days: $Y expected (price drift +$A, quality loss −$B, storage −$C)", always labelled an estimate.
- **Drying card**: target moisture, fuel estimate, expected grade recovery, dryer queue and cost, with a break-even line.
- **Nightly journal line**: "Bin 2: moisture +0.2%, grade held, value −$40" with the cause.
- **Risk badge and emergency card** for a hot or wet bin: `Aerate`, `Dry`, `Sell now` side by side with costs.
- **Quality alerts**: a `Set alert` action on the bin card feeding the Deadline tab.
- Empty state: "No stored grain. Harvest fills a bin, or buy storage."

Primary flow: notice a risk pill → open bin → read trend and projection → compare sell versus hold → dry or sell → confirm with cost preview → see the updated bin and the ticket with the regraded value.

## Data and server needs

- Project per-lot storage fields into `TurnContext.inventory`: `lotId`, `grade`, `qualityGrade`, `moisturePct`, `grainTemperatureC`, `daysHeld`, `storageStructureId`, `storageQuality` summary and `estimatedValueCents`.
- Add a bin/structure view with capacity, condition, contents and aeration status.
- Add a time series per bin (bounded) for the trend chart; or a route that returns nightly quality records.
- Extend `PreviewResult` for sales and drying with `regradedValueCents`, `gradeApplied`, `originalGrade`, `dryingCostCents`, `expectedGradeRecovery`.
- Emit nightly quality deltas to the Inbox with cause tags (days held, moisture, temperature).
- Add quality-based suggestions to `game/suggestions.ts` once the projection exists.
- Keep the aging model, drying recovery and bin capacity server-side.

## Accessibility

- The trend chart has a text summary and a data table.
- Grade changes are announced with words ("Grade 2 to Grade 3"), not only colour.
- Moisture and temperature always show units and timestamps.
- Keyboard: bin list → bin detail → action → confirm.
- Reduced motion disables chart animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every bin shows grade, moisture, temperature, days held and estimated value.
- [ ] The nightly quality change appears in the journal with a reason and a value effect.
- [ ] The sell-or-hold projector includes quality loss, not just price drift.
- [ ] Drying shows cost and expected grade recovery before commitment.
- [ ] The settlement uses the regraded value and the ticket shows it.
- [ ] The same seed produces the same nightly quality path and settlement.

## Core dependencies (out of scope)

- The nightly stored-quality aging model and whether it mutates the lot grade that settlement reads.
- Drying recovery of grade and its cost.
- Bin capacity, aeration and temperature models.
- The elevator pricing path that must consume the regraded value.
