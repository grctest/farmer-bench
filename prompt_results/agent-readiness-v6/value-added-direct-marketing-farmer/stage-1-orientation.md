# Stage 1 - Orientation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `get_value_added_status` (`tools/registry/value-added-processing.ts:154`); `get_postharvest_status` in `crop-animal-expansion.ts` | source-verified |
| Reachable | Pass | read-only, phase `*` | source-verified |
| Executed | Pass | reads persisted lines/batches/inventory | source-verified |
| Effective | Pass | finished lots report engine price and expected revenue; spoiled lots report `expectedRevenueCents: 0` and `enablingTool` (`value-added-processing.ts:180-189`) | source-verified |
| Observable/recoverable | Pass | `get_observation` and `get_profit_levers` surface post-harvest/value-added opportunities (`profit-opportunities.ts:32-38,99,190`) | source-verified |
| Settled/durable | N/A | read-only | - |
| Repeatable | Pass | pure reads | source-verified |

## Trace

- **Tool/schema:** `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations`.
- **Registration/availability:** `valueAddedToolEntries`, `cropAnimalExpansionToolEntries`.
- **Handler:** `get_value_added_status` returns `lines`, `batches`, `profiles`, and per-lot `finishedLots` with `salePriceCentsPerKg`, `expectedRevenueCents`, `shelfLifeDays` and spoilage enabling tool.
- **Engine mutation:** none.
- **Scheduler/Night:** none.
- **Persisted state/invariants:** `extendedSystems.valueAdded`, `extendedSystems.postharvest`, `inventory`.
- **Observation/alert:** spoiled lots point to `dispose_expired_finished_good` (`value-added-processing.ts:187`); post-harvest capacity alerts in `observe-alerts.ts:2062`.
- **Ledger/NAV:** read-only; NAV owned by `scoreFarmRun`.
- **Source symbols:** `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries`, `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg`.
- **Evidence class:** source-verified.

The agent can see raw/finished lots, line ids, daily capacity, shelf life, spoilage and the engine-controlled finished-good price. Fully functional.
