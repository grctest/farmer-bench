# Stage 9 - When to sell or cull, and price by quality

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `cull_livestock`, `sell_product`, live sale | source-verified | pass |
| Reachable | `cullClassForHerd` sheep branch marks a `lame_ewe` at BCS <= 2, health < 75 or disease (prompt thresholds; handler source-verified to branch by species) | source-verified / prompt note | partial |
| Executed | Sale gate precedes removal | source-verified | pass |
| Effective | Lamb by graded lb, wool by grade; copper withdrawal blocks | source-verified (gate) / not re-probed (price) | partial |
| Observable | `get_cull_quote`; gate countdown | source-verified | pass |
| Settled | `removeHeadAndValue` exactness guard | source-verified | pass |

**Verdict.** Partial.
