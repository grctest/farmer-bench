# Stage 2: Priority

`liquidationPriority` orders secured, FSA and unsecured claims from state-derived asset buckets.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `get_insolvency_status` returns `liquidationOrder`. |
| Schema | no args; output includes `liquidationOrder: string[]`. |
| Registration/availability | `finance.ts:1502`, phase `*`. |
| Handler | `terminalSettlementPayout` -> `insolvencyRecovery` -> sorted by `liquidationPriority` (`src/farmbench/engine/fsa.ts:270-272`). |
| Engine mutation | None; ordering is computed from the forced-liquidation breakdown. |
| Scheduler/Night caller | Called from `get_insolvency_status` and from season-attempt settlement. |
| Persisted state/invariants | No new state; consumes `NavBreakdown`. |
| Observation/alert | `liquidationOrder` surfaced in tool output. |
| Ledger/NAV | Derived from forced-liquidation NAV (`scoring.ts:1106+`). |
| Source symbol | `src/farmbench/engine/fsa.ts#liquidationPriority` (214). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: read-only readout.
2. Registration: single entry.
3. Availability: always available.
4. Handler: `terminalSettlementPayout` builds `recoveriesCents` from `NavBreakdown` buckets (`scoring.ts:1447-1467`).
5. Engine mutation: none.
6. Night: not a Night mutator.
7. Invariants: no state added.
8. Observation: order is deterministic (`cash=1, equipment=2, land=3, livestock=4, inventory=5`, unknown `99`).
9. Ledger/NAV: asset buckets come from the forced-liquidation breakdown, not caller input.
10. Evidence: source-verified.

Documented asset-class order is intentional behavior, not a defect (per prompt re-audit guard).

## Verdict

Fully functional in source. Priority is deterministic and state-derived. It is disclosed read-only; the agent cannot reorder it.
