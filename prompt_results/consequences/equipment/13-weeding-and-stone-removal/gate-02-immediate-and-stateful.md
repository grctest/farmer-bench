# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Completed `weed`/`stone_pick` order |
| Handler | `applyFieldOperationCompletion` (`crop-operations.ts:1673-1709,1922-1945`) |
| Engine mutation | `weedSeedbank` write; `sprayDamage` write; `stoneLoad` decrement; trample `yieldPotentialPerAcre * 0.97` |
| Scheduler / Night caller | work-order completion |
| Persisted state | `FieldState` scalars; machine condition |
| Observation | resistance notice; harvest/stone views |
| Recovery action | re-pass, repair |
| Buyer / disposal gate | harvest reads `stoneLoad` |
| Ledger / NAV | NAV via yield/condition |
| Exact source symbol | `mechanicalSeedbankAfter`, `stone_pick` branch |
| Evidence class | source-verified |

The first effect changes persisted seedbank, stone load, stand potential or condition, not a transient counter.
