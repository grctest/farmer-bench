# Gate 10 — Repeatable and economical (`corn`)

Gate verdict: **Partial (not re-probed)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Second season plant/harvest/store/sell |
| Registration / availability | Same tools each year; stand clears on harvest (`crop-completion-harvest.ts:222-239`) |
| Handler | Same handlers |
| Engine mutation | History bounded to four seasons (`field-history.ts:23-35`); seedbank/compaction persistent |
| Scheduler/Night caller | Same systems each year |
| Persisted state / invariants | Invariants asserted per tick |
| Observation / alert | Same |
| Recovery action | Same |
| Buyer / disposal gate | Same |
| Ledger / NAV settlement | Same |
| Source symbol | `run-config.ts`; `tick.ts#runTick` |
| Evidence class | source-verified structure; runtime not re-probed |

## Assessment

Nothing in the source structure prevents a second corn season: harvest clears the stand and the
field can be replanted. Whether a full 365-day run reaches a terminal state without harness faults is
a runtime property and was **not re-probed** under the fixed-seed brief.
