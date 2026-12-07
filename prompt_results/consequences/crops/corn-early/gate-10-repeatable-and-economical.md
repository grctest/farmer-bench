# Gate 10 — Repeatable and economical (`corn_early`)

Gate verdict: **Partial (not re-probed)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Second-season plant/harvest/sell |
| Registration / availability | Stand clears on harvest (`crop-completion-harvest.ts:222-239`) |
| Handler | Same handlers |
| Engine mutation | History bounded (4 seasons); seedbank/compaction persist |
| Scheduler/Night caller | Same systems |
| Persisted state / invariants | Asserted per tick |
| Observation / alert | Same |
| Recovery action | Same |
| Buyer / disposal gate | Same |
| Ledger / NAV settlement | Same |
| Source symbol | `tick.ts#runTick` |
| Evidence class | source-verified structure; runtime not probed |

## Assessment

A second hybrid season is structurally possible. Whether the hybrid's earlier harvest window lets a
365-day run terminate cleanly is a runtime property and was **not re-probed**. Support cost (seed,
inputs) is tracked separately from viability through the ledger.
