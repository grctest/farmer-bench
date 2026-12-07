# Stage 1: Orientation

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: read co-op equity, reputation, shared market, options and negotiation state before acting.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `get_coop_equity` | `finance.ts:1809` | source-verified | pass |
| Exposed | `get_reputation` | `community.ts:406` | source-verified | pass |
| Exposed | `get_shared_market` | `foundation.ts:184` | source-verified | pass |
| Exposed | `get_options` | `advanced-systems.ts:189` | source-verified | pass |
| Exposed | `get_negotiation_status` | `advanced-systems.ts:162` | source-verified | pass |
| Exposed | `get_profit_levers` | `profit-levers.ts:21` | source-verified | pass |
| Effective | equity read | `coopEquityValueCents` (`coop.ts:134`) used `finance.ts:1821` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** each read tool is registered once in its domain registry; schemas resolve through `exportToolSchemas` (`registry.ts:844`).
- **Registration/availability:** read-only, phase `*` or the current phase; exposed through `availableToolsForState` (`registry.ts:747`).
- **Handler:** `get_coop_equity` reads equity and capital-call state (`finance.ts:1809-1821`); `get_reputation` reads counterparty standing (`community.ts:406`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none required.
- **Persisted state/invariants:** co-op state under `extendedSystems.coop` (`state/types.ts:254`); positions under `market.positions`.
- **Observation/alert:** positions, capital calls and reputation are directly readable.
- **Ledger/NAV:** `computeDetailedNav` includes `coopEquityValueCents` (`scoring.ts:177`).
- **Source symbol:** `coopEquityValueCents` (`coop.ts:134`).
- **Evidence class:** source-verified.

## Result

All orientation reads are exposed. No defect in the traced scope. Not re-probed at runtime.
