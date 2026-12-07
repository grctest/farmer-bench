# Stage 1 — Orientation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`.

## Evidence matrix

| Concern | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Obligation wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified | Payable items derive from state. |
| Lease rent | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | source-verified | Rent posts at Night. |
| Finance wiring | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night systems registered. |
| Insurance status | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`get_non_crop_insurance`, order 32, phase `*`) | source-verified | Read-only, caller hints clamped. |
| Prevented-planting event ids | `src/farmbench/engine/insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS` | source-verified | Event linkage is id-based. |

## Trace

- Tool/schema: orientation tools are read-only; none accept authoritative
  economics from the caller.
- Registration/availability: present in `TOOL_REGISTRY` via their registry modules.
- Engine mutation: none (read paths).
- Scheduler/Night caller: `leaseRentNight`/`upcomingObligationItems` run from the
  finance system.
- Persisted state: `finance` and `scheduled` are the source of the payable wall.
- Observation: `src/farmbench/engine/observe.ts#buildObservation` aggregates
  obligations and alerts.
- Ledger/NAV: read-only projection.

## Verdict

**Fully functional (source-supported).** The orientation surface exposes real
state-derived deadlines and enabling tools. Runtime not re-probed.
