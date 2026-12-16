# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | weed / stone_pick pass |
| Engine mutation | `applyFieldOperationCompletion`: weed lowers `weedSeedbank` via `mechanicalSeedbankAfter` and stamps resistance; stone pick lowers `stoneLoad` by one and adds compaction on wet/frozen ground, tramples young stands. |
| Persisted state | seedbank, stone load, compaction, resistance, implement wear |
| Observation | pass result + alerts |
| Recovery | another pass, treatment |
| Buyer/disposal gate | future harvest dockage |
| Ledger/NAV | pass cost |
| Exact source symbol | `application-constraints.ts#mechanicalSeedbankAfter` |
| Evidence class | source-verified |

**Verdict: PASS.**
