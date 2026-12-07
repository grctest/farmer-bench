# Stage 1 - Orientation

Can the agent discover sale-ready head, withdrawal/quarantine/standstill clocks, remaining processor capacity, transport welfare and weight-class timing before committing stock?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements`, `manage_markets action=weight` registered |
| Reachable | Pass | reads, no phase lock |
| Executed | Pass | live engine readers |
| Effective | Pass | values derived from persisted state |
| Observable/recoverable | Pass | these are the observation paths |
| Settled/durable | n/a | read-only |
| Repeatable | Pass | paginated, deterministic |

## Trace

- **Tool/schema:** `manage_markets action=weight` accepts species aliases and optional `weightKg`; herd status pages 25 rows, movements page 50.
- **Registration/availability:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `foundation.ts#foundationToolEntries`.
- **Handler:** `weight` branch resolves persisted herd weight (`herd.avgWeightKg`) or caller `weightKg`, then `weightClassAdvice`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** herd weight, movements, processor slot ledger.
- **Observation/alert:** `buildObservation` plus `observe-views.ts`.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` (`:167`); `src/farmbench/tools/registry/market-rhythm.ts` (`:181-269`); `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence class:** source-verified.

## Assessment

Supported. The agent can read gate clocks through herd/movement status and remaining capacity through the processor queue before committing head. Weight advice is distinctly advisory (see stage 5).
