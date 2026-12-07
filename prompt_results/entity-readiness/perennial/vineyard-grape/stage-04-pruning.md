# Stage: Dormant pruning and annual work

Verdict: **Partially functional**

Windowed, annual, paid dormant prune whose absence really lowers the harvest factor.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| dormant wrap window 345-60 | `#pruneBlock` (443-445) | Reachable | source-verified |
| once-per-year guard | 446-448 | Executed | source-verified |
| charge acres * 28,000c via labor/cash | 449-455; `#applyBlockWork` (524-557) | Settled | source-verified |
| unpruned block is penalized at harvest | `#perennialBlockFactor` (1286) x0.85, consumed by `#harvestBlock` (887) and `agronomy.ts` (1763) | Effective | source-verified |
| paid prune clears frost injury stamp | 468-471; `#recordBlockWinterInjury` (608-630) | Effective | source-verified |
| Night winter-injury caller | `agronomy.ts` (1315) -> `#winterInjuryStampedField` (672-689) | Executed | source-verified |

Trace: `prune_perennial_block` (order 148, M/A/E) reads fieldId/field_id, gates owner hours, then `pruneBlock` checks the wrap window, the year guard and cash, and `applyBlockWork` persists `lastPruneYearIndex/Day` plus one labor/cash ledger pair. The 0.85 penalty is not merely a notice: it is a multiplicative term inside `perennialBlockFactor`, which is the quality factor used for quantity and grade in `harvestBlock`. Two defects: the year guard keys on calendar `clock.yearIndex`, so a prune on day 355 is forgotten at day 1 of the next year (a second prune is allowed inside the same wrap dormant season and the block is treated as unpruned until re-pruned) (finding M-01); and a paid prune stamps `lastFrostInjuryYearIndex` for the year, which suppresses any later frost re-stamp in the same crop year (finding L-05).
