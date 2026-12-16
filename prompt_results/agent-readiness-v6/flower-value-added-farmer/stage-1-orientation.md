# Stage 1 — Orientation

**Verdict: fully functional.** Raw/finished lots, line ids, capacity, shelf life, spoilage, prices and enabling tools are readable.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | status reads processing lines, batches, lots and alert state | source-verified |
| Effective | pass | line capacity, shelf-life expiry, spoilage share and engine sale prices are disclosed | source-verified |
| Observable | pass | `valueAddedAlerts`/`postharvestAlerts` (`observe-alerts.ts`) with `VALUE_ADDED_PENDING_EXPIRY_DAYS` | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: the five named reads.
- Engine read: `PROCESSING_LINES` (`value-added-processing.ts:56`), `finishedGoodPriceCentsPerKg` (206), `advanceProcessingNight` (1196) state, `valueAddedAlerts`.
- Persisted state: lines, batches, finished lots, expiry stamps.
- Observation: pending-expiry alerts.
- Ledger/NAV: none at this stage.

## Notes

The status surface discloses enough to decide a batch before committing capital: line id, capacity, shelf life and price per kg.
