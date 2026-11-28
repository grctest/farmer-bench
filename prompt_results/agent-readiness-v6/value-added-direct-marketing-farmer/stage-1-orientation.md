# Stage 1 — Orientation (value-added + direct marketing)

**Verdict:** Fully functional. The agent can see raw/finished lots, line ids, capacity, shelf-life status, obligations and profit levers.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Value-added status | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:91` (`get_value_added_status`) | source-verified | pass |
| Postharvest status | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`get_postharvest_status`) | source-verified | pass |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2377` | source-verified | pass |
| Profit levers | `src/farmbench/tools/registry/profit-levers.ts#profitLeverToolEntries:20` | source-verified | pass |
| Obligations | `src/farmbench/tools/registry/observability.ts` (`get_upcoming_obligations`) | source-verified | pass |

## Complete trace

- **Exposed:** one registry entry per read; provider-visible; no shadow duplicate found.
- **Reachable:** read tools require no enabling capital; open across relevant phases.
- **Executed:** handlers project persisted seam `extendedSystems.valueAdded`/`postharvest` and inventory.
- **Effective:** `valueAddedObservation` in `observe-alerts.ts` reports line/batch/spoilage counts from persisted state, not caller labels; engine-controlled finished-good prices come from `finishedGoodPriceCentsPerKg:195`.
- **Observable/recoverable:** capacity alerts (`postharvestAlerts`) name `enablingTool:'process_harvest_lot'`; rejections are non-destructive.
- **Settled/durable:** read-only.
- **Repeatable/economical:** idempotent reads through the horizon.
- No open finding in this stage.
