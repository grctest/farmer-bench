# Stage 1 - Orientation

Goal: see calving dates, lactation stage, care-due reasons, feed cover, manure standing and the next enabling tool.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_herd_status`, `get_herd_health_status` (94.3), `get_advanced_reproduction_status`, `manage_forage action=status`, `get_profit_levers`, `get_observation` | committed-artifact (orders), source-verified (herd reads) |
| Reachable | pass | observe/foundation tools are phase `'*'`; no herd required for the read | source-verified |
| Executed | pass | herd detail view assembled by `observe-views.ts#herdDetailView` from `HerdObservation` fields | committed-artifact |
| Effective | pass | calving due, breeding state, withdrawal, welfare band, capacity and poultry batches are persisted state, not caller labels | committed-artifact |
| Observable / recoverable | pass | `manureReadinessObservation` merges MMP/storage/application records with enabling tools (resolved item) | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage status`, `get_observation`, `get_profit_levers`.
- Owner symbols: `src/farmbench/engine/observe.ts#HerdObservation`, `src/farmbench/engine/observe-views.ts#herdDetailView`, `#herdWithdrawalClocks`.
- Mutation: none. Ledger/NAV: none.

## Findings

None.
