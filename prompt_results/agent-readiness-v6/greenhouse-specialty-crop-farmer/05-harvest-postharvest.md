# Stage 5 - Harvest and postharvest

Does a harvested lot move through a real capital line into a positive-quantity graded
lot with grade-table pricing, dated storage life, and no caller price authority?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - harvest | `harvest_field` work order through the scheduler; crop completion mints inventory lots (`src/farmbench/engine/crop-completion-harvest.ts`) | source-verified | pass |
| Exposed - line | `build_postharvest_line` (`POSTHARVEST_LINES`) and `process_harvest_lot` registered from `src/farmbench/engine/postharvest.ts` through the tools registry | source-verified | pass |
| Exposed - status | `get_postharvest_status` (`crop-animal-expansion.ts:136`) | source-verified | pass |
| Reachable - line | `UNKNOWN_PRODUCT`, `ALREADY_INSTALLED` (one owned line per kind), `RECORD_CAP_EXCEEDED` (8 lines), `INSUFFICIENT_FUNDS` before any posting | source-verified | pass |
| Reachable - lot | `UNKNOWN_ID` for a missing line/lot, `INVALID_QUANTITY` for a non-positive lot, `ALREADY_GRADED` for a lot with graded/processed lineage, `PRECONDITION_FAILED` with `settle_crop_share` for a crop-share-reserved lot | source-verified | pass |
| Reachable - capacity | per-line daily capacity from retained `processedKg` day keys (`POSTHARVEST_PROCESSING_WINDOW_DAYS` 7, `POSTHARVEST_MAX_RETAINED_DAY_KEYS` 3); over-capacity calls return `CAPACITY_EXCEEDED` | source-verified | pass |
| Reachable - cash | labour + energy cost must be covered (`INSUFFICIENT_FUNDS` before mutation) | source-verified | pass |
| Executed - line | `buildPostharvestLine` posts `equipment`/`cash` capital, appends a `structures` record (`kg/day`, resale value) and `extendedSystems.postharvest.lines` | source-verified | pass |
| Executed - process | consumes units from the source lot (partial intake keeps the raw lot with remaining value), mints `id = <lot>-GRADED` with a collision-safe suffix loop, trims the profile loss, stamps `gradedAtYearIndex`/`gradedAtDay`/`gradedShelfLifeDays` (7) and `sourceLotId` | source-verified | pass |
| Executed - ledger | `labor` + `utilities` debit / `cash` credit; value premium posts `inventory` debit / `other_income` credit | source-verified | pass |
| Effective - grade | `postharvestProduceGrade(lot, profile.grade)` caps by persisted storage loss, bruise and chilling; flower lots keep their persisted florist grade; a caller grade label cannot upgrade | source-verified | pass |
| Effective - price | sale pricing uses `settledLotPriceCents` with the lot grade; caller price marks are rejected or echoed as ignored | source-verified | pass |
| Settled / durable | `advancePostharvestNight` ages dated lots past shelf life and posts a cash-neutral inventory/loss write-down once (`gradedSpoiled`); graded lots persist across ticks | source-verified | pass |
| Observable | `get_postharvest_status`, process result (`lotId`, premium, cost), sale readouts | source-verified | pass |
| Repeatable | after a lot is graded it cannot be re-graded (`ALREADY_GRADED`), but a new harvest lot can run through the same line on the same day within remaining capacity | source-verified | pass |

## Trace

- Public tools: `harvest_field`, `build_postharvest_line kind=...`,
  `process_harvest_lot lotId lineId`, `get_postharvest_status`.
- Registration: `src/farmbench/engine/postharvest.ts` entries in the tool registry;
  `crop-animal-expansion.ts:136`.
- Handler: `buildPostharvestLine`, `processHarvestLot` (`postharvest.ts`).
- Engine mutation: inventory lots, `extendedSystems.postharvest.lines/processedKg`,
  `structures`, ledger.
- Scheduler/Night: harvest work orders; `advancePostharvestNight` in
  `runNightDomainPasses` (`labor-system.ts`).
- Invariants: processed-day key cap and lot bounds checked by state invariants.
- Ledger/NAV: line capital in structures; graded premium in `other_income`.

## Notes

- The graded premium is booked to `other_income` while the lot value rises, so NAV
  and income stay balanced.
- The shelf-life write-down is cash-neutral and happens once per lot.
