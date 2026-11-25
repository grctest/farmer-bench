# Stage 5 — Haul and compost (manure / nutrient plan)

**Stage verdict:** Partially functional.

**Scope:** `manage_manure haul`/`sell`, `pile`, `turn`, `apply`; freight-derived export economics, feedstock drawdown, cured-state requirements and `applyFinishedCompost` routing through `applySoilAmendment`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`, `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Haul/sell keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Validates before mutation. |
| Handler | `src/farmbench/tools/registry/manure-storage.ts` (152–160), `src/farmbench/tools/registry/soil-amendments.ts` (34) | source-verified | Compost → soil amendment route. |
| Engine mutation | `src/farmbench/engine/manure-storage.ts#haulManure` (404–415), `#buildCompostPile`, `#turnCompost`, `#applyFinishedCompost`, `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | source-verified | Facility inventory drawdown; haul lot ids deduplicated. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Curing advances Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` | source-verified | Windrow state bounded. |
| Observation | `src/farmbench/engine/manure-storage.ts#manureAlerts` (639–647) | source-verified | Cured windrow alert. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Flat haul revenue posts. |

## Positive path

`applyFinishedCompost` routes cured compost through `applySoilAmendment` (manure-storage.ts:152–160), feedstock drawdown and cured-state requirements are enforced, and haul lot ids are deduplicated.

## Negative / guard path

`haulManure` still computes export revenue as `Math.round(kg * 1.2)` (manure-storage.ts:404) while freight is charged per km/load (:355–356), so haul economics remain flat and uncalibrated against catalog manure price; `sell_bulk_lot` cannot be substituted for facility inventory without proving a lot exists.

## Findings

- MF-05 (Medium): flat export pricing — [findings-and-fixes.md](findings-and-fixes.md).
