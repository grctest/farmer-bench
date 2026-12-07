# Gate 7 — Recoverable at real cost

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Recovery | Reach | Bounded / once-only | Evidence |
|---|---|---|---|
| Prune | Dormant window | Once per year | `pruneBlock:446` |
| Thin | Days 100–160 | Once per year | `thinFruit:497` |
| Harvest | Bearing only | Once per year (`ALREADY_HARVESTED`) | `:873` |
| Sell | Lien-clear | Once per lot | `:1058` |
| Repair/wear | Nightly structure wear | Salvage at resale basis | `removeBlock:1213` |
| Remove | Any time | One exit posting | `:1236` |

Pruning clears persisted frost injury (a real paid recovery, `:456`). No action
restores lost yield history or biennial state for free. **Verdict: pass (source-verified).**
