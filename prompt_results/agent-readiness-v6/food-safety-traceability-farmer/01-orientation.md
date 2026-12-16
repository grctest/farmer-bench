# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_food_safety_status`, `get_herd_status`, `get_observation` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) |
| Effective | Pass (source) - withdrawal countdowns, holds, lineage from state |
| Observable/recoverable | Pass - enabling tools |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Food-safety read is a registered read-only tool | `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool` (line 404) | SV |
| Herd status read | `src/farmbench/tools/registry/foundation.ts#herdStatus` | SV |
| Withdrawal remaining is integer ticks | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | SV |
| Observation publishes blockers | `src/farmbench/engine/observe.ts#buildObservation` | SV |
| Residue fine is published | `src/farmbench/engine/food-safety.ts#RESIDUE_TEST_FINE_CENTS` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Mutation: none.
- Night: withdrawal decrement.
- Persisted state: herd treatments, lots.
- Observation: safety status.
- Ledger/NAV: none.
- Rejection: unknown herd/lot.

## Notes

The status is a read of persisted clocks; it does not reveal the seeded buyer-test outcome.
