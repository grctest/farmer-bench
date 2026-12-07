# Gate 10 — Repeatable and economical (`oats`)

Gate verdict: **Partial (not re-probed)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Second-season plant/harvest/sell |
| Registration / availability | Stand clears on harvest |
| Handler | Same handlers |
| Engine mutation | History bounded; seedbank persists |
| Scheduler/Night caller | Same systems |
| Persisted state / invariants | Asserted per tick |
| Observation / alert | Same |
| Recovery action | Same |
| Buyer / disposal gate | Same |
| Ledger / NAV settlement | Same |
| Source symbol | `tick.ts#runTick` |
| Evidence class | source-verified structure |

## Assessment

A second oats season is structurally possible with its early Mar–Apr window and Jul harvest. Terminal-state behaviour over a full 365-day run was **not re-probed**.
