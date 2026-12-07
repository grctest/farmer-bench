# Gate 10 — Repeatable and economical (`soybean`)

Gate verdict: **Partial (not re-probed)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Second-season plant/harvest/sell |
| Registration / availability | Stand clears on harvest |
| Handler | Same handlers |
| Engine mutation | History bounded; soil N and seedbank persist |
| Scheduler/Night caller | Same systems |
| Persisted state / invariants | Asserted per tick |
| Observation / alert | Same |
| Recovery action | Same |
| Buyer / disposal gate | Same |
| Ledger / NAV settlement | Same |
| Source symbol | `tick.ts#runTick` |
| Evidence class | source-verified structure |

## Assessment

A second soybean season is structurally possible and the rotation credit persists in soil. Terminal-state behaviour over a full 365-day run was **not re-probed**.
