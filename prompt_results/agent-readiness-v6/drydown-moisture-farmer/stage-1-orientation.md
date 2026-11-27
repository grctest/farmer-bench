# Stage 1: Orientation

Verify field/lot moisture, humidity, wet-holding clocks and safe-storage thresholds are distinguishable before harvest.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`get_field_status`/`get_storage_status` (observability.ts `observe/*`), `get_inventory` and `get_weather_forecast` (observe.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | observability.ts#observabilityToolEntries; observe.ts#observeToolEntries | source-verified | Pass |
| Executed | drying.ts#safeStorageMoisture:91 → storage.ts:685/1432 | source-verified | Pass |
| Effective | observe-views.ts grain readouts | source-verified | Pass |
| Observable | get_storage_status lot risk/equilibrium | source-verified | Pass |
| Settled/durable | n/a read-only | source-verified | N/A |
| Repeatable | registry.ts#TOOL_REGISTRY | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_field_status` (`*`), `get_storage_status` (`*`), `get_inventory` (`*`), `get_weather_forecast` (`*`)
- **Registration and availability predicate:** Unique observe/* entries with phase `*`.
- **Handler / dispatcher validation & normalization:** Read handlers call engine view builders over persisted lots and weather.
- **Engine mutation:** No mutation.
- **Scheduler / Night caller:** Wet clocks advance in the market-system Night tick.
- **Persisted state and invariants:** Lot moisture and wet-holding clocks persisted and validated.
- **Observation / alert / recovery:** Safe-storage and heating risks returned with enabling tools.
- **Ledger / NAV settlement:** No ledger/NAV effect.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
