# Stage 1 — Orientation — flower value-added farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations` | `tools/registry/value-added-processing.ts#valueAddedToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` | single registrations | source-verified |
| Reachable | raw/finished lots, line ids, capacity, shelf life | `engine/value-added-processing.ts#PROCESSING_LINES`, `advanceProcessingNight` | line ids/capacity/shelf life in state | source-verified |
| Reachable | prices | `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | in-code provisional register, no catalog rows (VA-06) | source-verified / committed-artifact |

## Trace

- **Exposed / reachable:** status tools disclose lots, lines, capacity and shelf life.
- **Executed:** dispatcher gating source-verified only.
- **Effective:** prices are state-derived but not catalog-backed.
- **Observable:** no flower finished-good lineage view (VA-05).
- **Settled / repeatable:** n/a to a read stage.

## Gaps

- AUD-01 (High) stale premise; VA-05/VA-06 (Medium) lineage/price authority gaps.

## Verdict rationale

Orientation works generically; flower-specific lineage and catalog price authority are missing.
