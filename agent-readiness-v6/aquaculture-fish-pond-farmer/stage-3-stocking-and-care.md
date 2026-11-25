# Stage 3 — Stocking and care

Stage verdict: Fully supported by source — positive integer fingerlings, per-acre cap, cost, one-time stocking, health/care records, and cash recovery are wired.

## Scope

`stock_fish_pond` and `manage_fish_pond`; fingerling/cost gates, one-time stocking, care records, water state, and recovery from insufficient cash or an invalid pond.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`stock_fish_pond`, `manage_fish_pond`) | source-verified |
| Provider schema / fallback / aliases | `fingerlings`, `pondId`, care action aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | stock handler calls `stockFishPond` and names `borrow_operating_line` on insufficient cash; care handler calls `careForFishPond` | source-verified |
| Engine mutation | `src/farmbench/engine/animal-enterprises.ts#stockFishPond`, `#careForFishPond` | source-verified |
| Scheduler / Night caller | health/water state consumed by `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` | source-verified |
| Persisted state / invariants | `MAX_FINGERLINGS_PER_ACRE = 500`; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | source-verified |
| Observation | `fishPondStatus` reports stocked fingerlings and health | source-verified |
| Ledger / NAV / scoring | stocking/care costs post cash; fingerling lot value accrues to fish inventory at harvest | source-verified |

## Positive path

`stockFishPond` requires safe-integer fingerlings >= 1, enforces `pond.acres * 500` cap, charges fingerling+feed cost, and stamps `stockedYearIndex/stockedDay`; subsequent stocking returns `ALREADY_STOCKED`. `careForFishPond` records health/water care.

## Negative / guard path

`UNKNOWN_ID`, `INVALID_QUANTITY`, `FINGERLING_CAP_EXCEEDED` (with `build_fish_pond` enabling tool), and `INSUFFICIENT_FUNDS` (with `borrow_operating_line`) all return before mutation.

## Source citations

- `src/farmbench/engine/animal-enterprises.ts#stockFishPond`, `#careForFishPond`, `#MAX_FINGERLINGS_PER_ACRE`
- `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`

## Findings

No stage-specific finding.
