# Stage 1 — Orientation (value-added + direct marketing)

**Verdict:** Fully functional. The agent can see raw/finished lots, line ids, daily capacity, shelf-life status, obligations and profit levers.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Value-added status | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | source-verified | pass |
| Postharvest status | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified | pass |
| Observation / profit levers / obligations | `engine/observe.ts#buildObservation`; `registry/profit-levers.ts`; `registry/observability.ts` | source-verified | pass |
| Spoilage counts | `engine/observe-alerts.ts#valueAddedObservation` | source-verified | pass |

## Complete trace

- **Exposed / reachable:** one entry per read; no enabling capital; phase-open.
- **Executed:** handlers project persisted `extendedSystems.valueAdded`/`postharvest` and inventory.
- **Effective:** `valueAddedObservation` reports line/batch/spoilage counts from persisted state; finished-good prices come from `finishedGoodPriceCentsPerKg`.
- **Observable/recoverable:** capacity alerts name `enablingTool:'process_harvest_lot'`; rejections non-destructive. Post-expiry spoilage notice has no enabling tool (F10-03).
- **Settled/durable / repeatable:** read-only; idempotent through the horizon.
- No open finding in this stage (F10-03 carried to stage 5).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
