# Stage 6 — Premium cutting and grading (high-input premium flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** repeated `harvest_field` cuts, `build_postharvest_line`, `process_harvest_lot`; premium grade minting, stem-to-bunch units, per-day capacity, cooling energy, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` | source-verified | Harvest/line tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No premium-grade or stem-count key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`; `src/farmbench/engine/postharvest.ts#buildPostharvestLine:293`, `#processHarvestLot:370` | source-verified | Single terminal harvest; line processing. |
| Engine mutation | `src/farmbench/engine/postharvest.ts:390-465` (kg conversion, trim, premium, grade `A`, `*-GRADED` mint); `#POSTHARVEST_LINES:29` | source-verified | Correct generic unit math; generic grade. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Harvest runs; night ages lots. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910`; `src/farmbench/engine/postharvest.ts#pruneProcessedDays:235` | source-verified | Unique lots; bounded day keys. |
| Observation | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts:1448` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Labour/energy cash; grade pricing. |
| Shelf life | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136` (=7) | source-verified | One generic window; no premium stem band. |

## Positive path

Generic harvest→postharvest is real: a line is built with capital (`buildPostharvestLine:293`), `processHarvestLot:370` converts units, enforces capacity, charges labour/energy, applies the trim and value premium, and mints a collision-checked `*-GRADED` lot (`postharvest.ts:390-465`) that the sale path prices from persisted value (`settledLotPriceCents:123`). Older unit/day-key defects are closed in current source (**historical**).

## Negative / guard path

There is no premium flower grade table: `POSTHARVEST_LINES:29-71` stamps grade `A` for every profile (`postharvest.ts:39,50,61`), `kgToLotUnit:197` has no stem/bunch conversion, and `applyHarvestCompletion:1209` has no repeated-cut support. A flower lot cannot be minted (Stage 2), so no premium stem bunch can be graded or cooled. The seven-day graded shelf life is generic, not a premium-stem band.

## Findings

- **HF-04 (Critical):** add premium flower grade bands and stem/bunch conversion at `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29` and `#kgToLotUnit:197`.
- **HF-06 (Critical):** no premium repeated-cut action at `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`.
