# Gate 5 — Persistent

**Verdict: Fully functional (source-verified).**

The persisted dry-bean legacy survives ticks, phases and the crop-year boundary:
the unharvested marker, rotation pathogen pressure, hot-bin state, sample-grade
lots and receivables all live in `field.fieldHistory`, `field.cropStand` and
`inventory[]`, never in hidden state.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `get_field_status`, `get_storage_status`, `get_replant_advice`, `save_game`/`load_game` (persistence), `sell_spot`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`. |
| Handler | `registry/observability.ts`, `registry/storage.ts`, persistence loader. |
| Engine mutation | `scheduler/carry-over.ts#writeCarryOverFieldMarker`; `crop-completion.ts` (day-365 night backfill); `field-history.ts#withFieldHistory`; `storage-logistics.ts#advanceWetHoldingClocks`. |
| Scheduler / Night caller | `tick.ts#runTick` → `crop-completion.ts` day 365 night; `carry-over.ts`. |
| Persisted state | `field.fieldHistory[]` (cropId, yearIndex, yieldPerAcre omitted for unharvested), `field.cropStand` seeded arrays, `inventory[]` lot fields (`moisturePct`, `grade`, `heatDamageShare`, `wetHoldingHours`, `coStorage` stamps), ledger receivables. |
| Observation / alert | `field:unharvested` alert (`observe-alerts.ts:1410`); `SILO_HEATING` notice; `get_field_status`. |
| Recovery action | next-season `plant_field`, `spray_field`; `dispose_refused_lot`. |
| Buyer / disposal gate | `settledLotPriceCents` on the carried lot; `dispose_refused_lot`. |
| Ledger / NAV | `scoring.ts#computeNav`, `#forcedLiquidationNav` — receivables and lot value persist. |
| Source symbols | `field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#hasUnharvestedHistoryMarker`, `#unharvestedCarryoverFitnessFactor`, `#withUnharvestedCarryoverMarker`; `scheduler/carry-over.ts#carryOverFieldMarkers`, `#writeCarryOverFieldMarker`; `crop-completion.ts` (day === 365 && phase === 'night'). |
| Evidence class | source-verified |

## Year-boundary checks (source-derived)

- **Failed / unharvested dry-bean stand.** At day 365 night,
  `writeCarryOverFieldMarker(field, stand.cropId, yearIndex)` writes a
  no-yield `fieldHistory` row for `dry_bean`. `hasUnharvestedHistoryMarker`
  reads it for `yearIndex < currentYearIndex`, so it is a real persisted legacy.
- **Rotation pressure.** `rotationPathogenPressure(history, 'dry_bean')`
  survives because `fieldHistory` is bounded (retained rows) and the row
  remains; no reset on rollover.
- **Hot-bin state.** `wetHoldingHours`, `wetHoldingLimitHours` and
  `heatDamageShare` are lot fields; they survive snapshots because they live in
  `inventory[]`.
- **Sample-grade lots.** `lot.grade` persists; `settlementGradeCapForLot`
  re-derives the sample cap from persisted moisture/wet hours at every sale.
- **Receivables.** `state.finance` account balances persist in the ledger;
  rollover does not reset.
- **Unharvested carry-over fitness.** `unharvestedCarryoverFitnessFactor`
  applies a bounded −0.06 per relevant marker, floor 0.82, on the next planting
  fitness (`crop-completion.ts`).
