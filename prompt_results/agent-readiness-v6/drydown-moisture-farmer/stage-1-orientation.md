# Stage 1 — Orientation

`get_field_status` (`*`) for predicted harvest moisture/work windows, `get_storage_status` (`*`), `get_inventory` (`*`), `get_weather_forecast` (`*`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `observability.ts:460`, `:228`; `observe.ts:496` |
| Reachable | pass | `phase: '*'`, read-only |
| Executed | pass | `get_storage_status` computes `aerationEquilibriumMoisturePct` (`observability.ts:258`) |
| Effective | pass | field and lot moisture, humidity, wet-holding windows distinguished; `estimate` exposes safe moisture (storage.ts:1740-1767) |
| Observable/recoverable | pass | enabling tools in alerts |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/schema: four read tools.
- Registration/availability: no gating predicate.
- Handler: `observabilityToolEntries` / `observeToolEntries`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads lots, structures, weather.
- Observation/alert: `get_storage_status` lot risk/equilibrium; wet-holding window (`storage.ts:1745-1767`).
- Ledger/NAV: none.
- Source symbols: `get_storage_status` `observability.ts:228`.
- Evidence class: source-verified.

Verdict: **Fully functional** (source-verified).
