# Stage 5 - Harvest and postharvest

Goal: `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`; daily capacity, labour/energy, trim loss, positive `*-GRADED` lots, grade-table pricing, storage and caller-price rejection.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | harvest tools, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status` in `cropAnimalExpansionToolEntries` | committed-artifact |
| Reachable | pass | line must exist; a repeat kind is refused with `ALREADY_INSTALLED` before the ledger posting | committed-artifact |
| Executed | pass | `processHarvestLot` converts capacity into native lot units without rounding intake upward | committed-artifact |
| Effective | pass | trim loss and grade upgrade within daily capacity; `postharvestProduceGrade` caps grade by persisted storage loss, bruise and chilling | committed-artifact |
| Observable / recoverable | pass | status exposes capacity, dated life and alerts; disposal tool for expired lots | committed-artifact |
| Settled / durable | pass | partial pass mints a collision-checked unique `*-GRADED` id with a seven-day dated life; retained day keys bounded | committed-artifact |

## Trace

- Tools: `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`.
- Owner symbols: `src/farmbench/engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot`, `#advancePostharvestNight`, `#postharvestProduceGrade`, `#pruneProcessedDays`.
- Night caller: `advancePostharvestNight` on the shared owner-only pass.
- Invariants: daily totals, bounded retained keys.
- Ledger/NAV: line capital, labour, energy.

## Findings

None confirmed.
