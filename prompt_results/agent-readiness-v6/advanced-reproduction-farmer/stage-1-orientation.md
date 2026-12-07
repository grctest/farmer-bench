# Stage 1 - Orientation

Are breedable species, age/condition, open status, pending AI, transfers and next actions visible through `get_advanced_reproduction_status`, `get_herd_status` and `get_genetics`?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_advanced_reproduction_status` is registered (`src/farmbench/tools/registry/advanced-reproduction.ts:91-111`); herd/genetics reads are in the livestock read group. |
| Reachable | Pass | Read-only, phase `*`. |
| Executed | Pass | Handler returns per-herd protocols/transfers and a pending count (`advanced-reproduction.ts:98-109`). |
| Effective | Pass | `advancedReproductionAlerts` computes pending/overdue count (`src/farmbench/engine/advanced-reproduction.ts:484-526`). |
| Observable/recoverable | Pass | When no advanced records exist, the agent must read `get_herd_status` for breeding state; that is documented as the canonical live read (`src/farmbench/tools/livestock/livestock.ts:134`). |
| Settled/durable | Pass | Reads only. |
| Repeatable | Pass | Pure reads. |

## Trace

- Public tool/action: `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics`.
- Registration/availability: advanced-reproduction entries; livestock read group.
- Handler: status invoke.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `HerdState.advancedReproduction`, `breeding`.
- Observation/alert: `pending` count.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts`.
- Evidence class: source-verified.

## Notes

Breedable species are `dairy_cow`, `beef_cow_calf` (cow) and `sheep` (ewe) (`advanced-reproduction.ts:128-134`). Readiness (age/condition/open) is not echoed by the status tool; the agent learns it from a `BREEDING_NOT_READY` rejection on booking.
