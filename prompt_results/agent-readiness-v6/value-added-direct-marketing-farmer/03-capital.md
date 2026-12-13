# Stage 3 - Capital (postharvest and processing lines)

Do lines post real capital, appear as NAV-bearing structures, expose daily capacity,
and keep unique ids with a cash prerequisite?

**Stage verdict: functional with one High asset/capacity defect** (VA-04).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - processing | `build_processing_line` registered once (`value-added-processing.ts:89`) | source-verified | pass |
| Exposed - postharvest | `build_postharvest_line` registered once (`postharvest.ts#buildPostharvestLine` via the tools registry) | source-verified | pass |
| Reachable - kind | `UNKNOWN_PRODUCT` for an unknown `kind`/`lineKind` (`isProcessingLineId`; `POSTHARVEST_LINES`) | source-verified | pass |
| Reachable - duplicate | one owned line per kind (`ALREADY_INSTALLED`) before any posting | source-verified | pass |
| Reachable - cap | `MAX_PROCESSING_LINES` 6 and `MAX_POSTHARVEST_LINES` 8 (`RECORD_CAP_EXCEEDED`) | source-verified | pass |
| Reachable - cash | `INSUFFICIENT_FUNDS` before mutation; capital is `PROCESSING_LINES[kind].capitalCents` (cheese $90,000, butter $45,000, canning $32,000, freezing $56,000, curing $68,000, bouquet/wreath/dried $12,000-$18,000) | source-verified | pass |
| Executed - ledger | `equipment` debit / `cash` credit, balanced | source-verified | pass |
| Executed - structure | appends a `structures` record with `capacity` in kg/day, `condition: 100`, `resaleValueCents` = capital | source-verified | pass |
| Executed - line id | `VAL-<kind>-<year>-<day>-<lines.length+1>`; `extendedSystems.valueAdded.lines` entry with installed date | source-verified | pass |
| Effective - capacity | `processValueAddedBatch` reads `profile.capacityKgPerDay` and per-line/day counters, independent of the structure record | source-verified | pass |
| Observable | `get_value_added_status` reports each line with capacity, used today, structure resale and auction settlement | source-verified | pass |
| Settled / durable | capital and structure persist; NAV counts the `structures` record in `scoreFarmRun` | source-verified | pass |
| Asset/capacity coupling | `sell_structure` (`src/farmbench/tools/registry/structures.ts:176`) removes the structure but not the matching `valueAdded.lines` or `postharvest.lines`; `structureInUse` does not treat those lines as occupancy | source-verified | **fail - VA-04** |

## VA-04 (High) summary

A processing or postharvest line is a capital asset recorded as a `structures` row,
but `sell_structure` only clears protected-cultivation seams (and un-files herd/machine
references). The `valueAdded.lines`/`postharvest.lines` entry survives, so the agent
can recover most of the line's capital and keep full daily processing capacity. See
`findings-and-fixes.md#VA-04`.

## Trace

- Public tools: `build_processing_line kind`, `build_postharvest_line kind`,
  `sell_structure structureId`.
- Engine: `buildProcessingLine` (`value-added-processing.ts:647`),
  `buildPostharvestLine` (`postharvest.ts:356`), `structureInUse` and the sale branch
  (`structures.ts:56,176-330`).
- Persisted state: `structures[]`, `extendedSystems.valueAdded.lines`,
  `extendedSystems.postharvest.lines`.
- Ledger/NAV: capital to `equipment`; structure NAV in the structures bucket; sale
  credits `structures` and posts gain/loss to `other_income`/`losses`.
- Invariants: `assertValueAddedState` (`invariants-extra.ts:941`) and
  `assertExpansionState` (`invariants-extra.ts:115`, which validates postharvest
  lines) bound line ids and counts but do not require a matching structure.
