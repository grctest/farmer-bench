# Findings and fixes - value-added-direct-marketing-farmer

All findings are **source-verified** against current source (no runtime probe
authorized).

## Summary

Critical 0 - High 1 - Medium 0 - Low 0

| ID | Rank | Title |
|---|---|---|
| VA-04 | High | Selling a processing/postharvest line's structure leaves the line and its capacity live |

## VA-04 (High): selling a processing/postharvest line's structure leaves the line and its capacity live

- **Evidence:** source-verified.
  `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` and
  `src/farmbench/engine/postharvest.ts#buildPostharvestLine` record each line both in
  `extendedSystems.valueAdded.lines` / `extendedSystems.postharvest.lines` and as a
  `structures` row with the same id. `src/farmbench/tools/registry/structures.ts#sell_structure`
  removes the structure, un-files herd/machine references and calls
  `clearProtectedStructureSeams`, but never removes the value-added or postharvest
  line. `structureInUse` (`structures.ts:56`) does not treat those lines as
  occupancy, so the sale is allowed. `processValueAddedBatch` and
  `processHarvestLot` read only the line lists, not `structures`.
- **Where:** `src/farmbench/tools/registry/structures.ts#structureInUse`,
  `sell_structure` invoke; `value-added-processing.ts#processValueAddedBatch`;
  `postharvest.ts#processHarvestLot`; `value-added-processing.ts#buildProcessingLine`;
  `postharvest.ts#buildPostharvestLine`.
- **Why:** the agent recovers nearly all of the line's capital (resale basis scaled by
  condition, minus 3% auction and transport) while keeping the full daily capacity,
  so processing profit can be earned without owning the line - an economically
  exploitable accounting hole that also misreports NAV.
- **Fix:** in `structureInUse`, return `inUse: true` with
  `enablingTool: 'decommission_processing_line'` when the id matches a value-added or
  postharvest line (or, if the sale is meant to be allowed, remove the matching line
  and refuse while any batch or processed-kg counter is active); add an invariant that
  every value-added/postharvest line id has a matching structure. Mirror the
  protected-cultivation cleanup pattern.
- **Positive regression:** selling a cheese-line structure is refused with
  `PRECONDITION_FAILED` and the decommission tool, and after decommissioning (a new,
  priced action) the line no longer appears in `get_value_added_status` and
  `process_value_added_batch` returns `UNKNOWN_ID`.
- **Negative regression:** a structure unrelated to any line still sells normally, and
  a line whose structure exists cannot be sold while a batch output lot is active.

## Prior finding re-checked (resolved)

- **F10-01 resolved in current source:** `finishedGoodSaleGate`
  (`value-added-processing.ts:533`) returns `EXPIRED_PRODUCT` for a spoiled batch or a
  lot past its batch shelf life, and it is called by every finished-good outlet:
  `markets-specialty.ts:970`, `market-channels.ts:874`, `markets.ts:228`,
  `market-system.ts:1613`, `community.ts:451`. The published return type is
  `FinishedGoodSaleBlockWithSpoilage` (`value-added-processing.ts:41`). The prompt's
  "still open" note is stale.
- `record_isolation` has a live writer in `markets-specialty.ts`.
- `advanceProcessingNight` posts a cash-neutral `losses`/`inventory` write-down.
- No `DUPLICATE_BATCH` code exists in current source; active-batch cap and the
  monotonic `VAL-BATCH` sequence provide uniqueness.
