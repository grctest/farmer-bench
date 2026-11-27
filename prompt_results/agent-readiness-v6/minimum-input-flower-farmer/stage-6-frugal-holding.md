# Stage 6 — Frugal holding (minimum-input flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_storage_status`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, and `advancePostharvestNight`; shelf life without a dedicated cooler, one-time spoilage, and no hidden cooler prerequisite blocking sale.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`get_storage_status`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` | source-verified | Reads registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Ages graded lots once. |
| Engine mutation | `src/farmbench/engine/postharvest.ts:537-598` (expired filter, one-time `gradedSpoiled` stamp, cash-neutral write-down) | source-verified | One-time spoilage enforced. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Night pass runs, incl. owner-only. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Dated graded stamps bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts:1448` | source-verified | Shelf-life alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate:257` | source-verified | Spoiled lots blocked at sale; write-down posted once. |
| Shelf life | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136` (=7) | source-verified | Single generic 7-day window; no lean/no-cooler variant. |

## Positive path

Shelf life and one-time spoilage are real and non-double-counting: `advancePostharvestNight:532` skips lots already `gradedSpoiled`, applies the haircut once, and posts a cash-neutral inventory/loss write-down (`postharvest.ts:537-598`); `gradedLotSaleGate:257` blocks `EXPIRED_PRODUCT` at the outlet. There is no hidden cooler prerequisite in the graded-lot sale gate itself — a graded lot can exist without a dedicated cooler line once processed.

## Negative / guard path

There is no lean/no-cooler flower variant: a single seven-day window (`POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136`) applies to all graded lots, and processing still requires a capital line (Stage 5). No flower lot can reach holding (Stage 4), so the generic shelf-life seam cannot express a cheap, shorter-lived stem lot. The "no paid cooler" strategy is not modeled for flowers.

## Findings

- **MF-04 (Critical):** no lean/no-cooler flower holding state; add a shelf-life variant keyed to flower grade at `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136` and `#advancePostharvestNight:532`.
