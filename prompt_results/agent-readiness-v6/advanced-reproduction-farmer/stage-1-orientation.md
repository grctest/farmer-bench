# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are breedable species, age/condition, open status, pending AI, transfers and next actions visible?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_advanced_reproduction_status`, `get_herd_status` (`foundation.ts:282`), `get_genetics` |
| Registration | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; foundation herd status |
| Handler | status handler reads `herd.advancedReproduction` (protocols, transfers), breeding state, species |
| Engine | `src/farmbench/engine/advanced-reproduction.ts#breedable` (line 128), `#SYNC_PROTOCOLS` (line 52), `#advancedReproductionAlerts` |
| Persisted state | `AdvancedReproductionState` protocols/transfers on the herd seam (`src/farmbench/engine/state/herd-state.ts`), `breeding` |
| Observation/alert | pending/overdue AI alerts via `advancedReproductionAlerts` merged into observation |
| Ledger/NAV | read-only |
| Invariant | `assertLivestock`, `assertExpansionState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
