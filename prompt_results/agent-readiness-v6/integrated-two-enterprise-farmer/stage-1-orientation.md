# Stage 1 — Orientation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `get_field_status`, `get_herd_status` / `get_apiary_quality`, `get_profit_levers`, `get_observation`.

## Evidence matrix

| Concern | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Domain coexistence | `src/farmbench/engine/active-domains.ts#activeDomains` (line 11) | source-verified | Domain list derived from state. |
| State shape | `src/farmbench/engine/state/types.ts#FarmState` | source-verified | Fields, livestock, apiary, manure coexist. |
| Standard systems | `src/farmbench/engine/systems.ts#createStandardSystems` | source-verified | One tick pipeline for both domains. |
| Tick order | `src/farmbench/engine/tick.ts#runTick` | source-verified | Canonical order. |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Cross-domain validation. |
| Apiary quality | `src/farmbench/engine/apiary-quality.ts#honeyGrade` (line 128) | source-verified | Graded from hive state. |
| Profit levers | `src/farmbench/engine/profit-opportunities.ts` | source-verified | Reads current enterprise state. |

## Trace

- Registration: status tools are read-only and phase `*`.
- Availability: both domains are active when their state exists.
- Engine mutation: none.
- Scheduler/Night: read of persisted capacity and work.
- Observation: `buildObservation` reports both enterprises.
- Ledger/NAV: read-only.

## Verdict

**Fully functional (source-supported).** The agent can see both domains, their
prerequisites and shared capacity before starting. Runtime not re-probed.
