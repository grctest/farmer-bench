# Stage 3 — Capital lines (flower value-added)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `build_postharvest_line` and `build_processing_line`; `POSTHARVEST_LINES`, `PROCESSING_LINES`, catalog kind validation, capital postings, NAV-bearing structures, unique line ids, daily capacity, and cash prerequisites.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:17` (`build_processing_line`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`build_postharvest_line`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `kind`/`line_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | `UNKNOWN_PRODUCT` for bad kind. |
| Handler | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:427`; `src/farmbench/engine/postharvest.ts#buildPostharvestLine:293` | source-verified | Capital posting and `ALREADY_INSTALLED` guard before ledger. |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38-140`, `#MAX_PROCESSING_LINES:202`; `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29-71` | source-verified | NAV-bearing structures appended. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Structures survive ticks. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863`, `#assertExpansionState:110` | source-verified | Line counts/capacity bounded. |
| Observation | `src/farmbench/tools/registry/value-added-processing.ts:80` | source-verified | Line profiles published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#computeDetailedNav:1484` | source-verified | Capital cash; NAV structures. |

## Positive path

Capital line construction is real and safe: `buildProcessingLine:427` validates the kind against `PROCESSING_LINES:38`, refuses a duplicate with `ALREADY_INSTALLED` before posting, charges capital to equipment/cash (`value-added-processing.ts:427-503`), and appends a NAV-bearing structure; the same holds for `buildPostharvestLine:293`. Daily capacity and cash prerequisites are enforced.

## Negative / guard path

No flower line kind exists: `PROCESSING_LINES:38-140` has cheese/butter/canning/freezing/curing with food-style `inputAliases`, and `POSTHARVEST_LINES:29-71` has wash/pack/cooler/grader kinds. A `build_processing_line kind=bouquet` returns `UNKNOWN_PRODUCT`. The generic capital mechanics are sound but cannot name a flower line.

## Findings

- **FV-02 (Critical):** add `bouquet`, `wreath`, and `dried_stem` profiles to `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38` (yield ratio, capacity, shelf life, flower product id/aliases, price); see [findings-and-fixes.md](findings-and-fixes.md).
