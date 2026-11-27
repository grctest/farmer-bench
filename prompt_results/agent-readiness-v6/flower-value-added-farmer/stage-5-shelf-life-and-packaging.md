# Stage 5 — Shelf life and packaging (flower value-added)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `advanceProcessingNight` through the owner-only Night pass, `SHELF_LIFE_SPOILAGE_SHARE`, `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, and `get_value_added_status`; verify dated shelf life, one-time expiry haircut, and that packaging has a live state effect rather than a label.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/value-added-processing.ts:80` (`get_value_added_status`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` | source-verified | Status reads registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:732` | source-verified | Expiry haircut owner-only Night pass. |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE:208` (=0.6), `GRADED_LOT_ID_SUFFIX:225`; `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:136` (=7) | source-verified | One-time haircut; dated graded life. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`; `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:732` | source-verified | Runs on owner-only farms. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863`, `#assertHistoryAndGradedLots:1910` | source-verified | Bounded batches/dates. |
| Observation | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1412`, `#postharvestAlerts:1448` | source-verified | Expiry alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Cash-neutral write-down posted once. |

## Positive path

Shelf life is real and one-time: `advanceProcessingNight:732` applies the `SHELF_LIFE_SPOILAGE_SHARE:208` haircut once to expired lots and posts a matching cash-neutral inventory/loss write-down; `gradedLotSaleGate:257` blocks spoiled lots at sale; `postharvest.ts#advancePostharvestNight:532` does the same for graded crop lots with a seven-day window. The owner-only night pass reaches both (`runNightDomainPasses:678`).

## Negative / guard path

There is no packaging state anywhere in current source: no packaging field on a finished-good lot, no packaging tool, and no shelf-life extension tied to packaging — `SHELF_LIFE_SPOILAGE_SHARE:208` and `PROCESSING_LINES` shelf-life days are fixed per kind. With no flower finished good (Stage 4), no bouquet/wreath/dried expiry can be simulated. Packaging is, at best, a caller label with no live state effect.

## Findings

- **FV-03 (Critical):** add a packaging state field and shelf-life extension at `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:732` and `#PROCESSING_LINES:38`; see [findings-and-fixes.md](findings-and-fixes.md).
- **FV-05 (High):** no flower lineage/expiry path to observe.
