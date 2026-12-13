# Causal-chain matrix — strawberry planting block

Source-verified; runtime not re-probed. Dynamic ids are placeholders.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| P1 baseline: establish, care, harvest year 1 | Full care | Block + structure + capital; bears at age 1 | Age factor 0.917 at bearing; graded lot | History/NAV | Persists | Prune/thin costs | View | US No. 1/2 lot | Balanced ledger | `establishBlock`, `perennialBlockFactor` |
| N1 neglected prune | Skip dormant season | ×0.85, alert | Lower grade/lb | Biennial | Until pruned | 12,000¢/ac | Medium/high | Lower value | One posting | `pruneBlock` |
| N2 neglected/late thin | Never thin or outside 90–150 | Load stays 75 or late refusal | No benefit from skipping | N/A | Load persists | 18,000¢/ac | Thin alert | Unchanged | Once/year | `thinFruit` (ST-01) |
| N3 frost injury | Night below −1 °C | Injury stamped | Factor down up to 0.5 | Grade | Persists | Prune clears | High ≥50% | Lower grade | No ledger at stamp | `winterInjuryStampedField` |
| N4 delayed harvest | Leave fruit | No record; alert | Skipped marker backfilled | History | Gap persists | Harvest when bearing | Alert | No lot | No posting | `backfillSkippedYears` |
| N5 refused grade | Harvest below 0.7 | `sample` lot | Unsellable | None | Grade persists | Dispose 2,500¢ | View | `QUALITY_REFUSED` | `losses` once | `sellPerennialFruitLot` |
| N6 year-boundary | Cross day 365 | Clock only | Second season bears; provisional id persists | Next season | Persists | Normal care | View | Normal | No reset | `advancePhase`, `sellPerennialFruitLot` |
| N7 removal/replant | Remove then replant | Salvage, history row | Successor inherits disease | orchard_replant | Row persists | Capital | Disease alert | New block | `cash`/`equipment` | `orchardReplantSuccessorPressure` |
| P2 prune clears injury | Prune after frost | Injury 0 | Factor recovers | Grade | Cleared | 12,000¢/ac | Alert clears | Better grade | One posting | `pruneBlock` |
| P3 removal | Remove worn block | Cash = resale | Field reusable | History | Removal mark | Partial capital | View | No lot | `equipment` credit | `removeBlock` |
| Cross-entity successor | Establish another crop | Rotation pressure | Successor quality reduced | Successor | Four seasons | Choose non-host | Rotation view | Normal sale | Independent ledger | `ROTATION_PATHOGEN_HOST_GROUPS` |
| Severe/repeated: second season | Harvest again next year | New lot, history appended | Biennial penalty after a good year | History | Bounded 4 | Normal care | View | Normal | Independent posting | `perennialBlockFactor` |
| Bypass: drop haircut / relabel | Attempt to sell unhaircut value or relabel basis | Sale reads `lot.valueCents`; basis guard | None | None | Haircut fields persist | N/A | Sale data discloses haircut | Paid haircut value only | No cash mint | `sellPerennialFruitLot` (ST-05) |
| Bypass: advisory/fake sale | `record_block_yield`; relabel | Advisory filtered | None | None | Bounded | N/A | Flag | No extra cash | Never counts | `recordBlockYield(advisory)` (ST-04) |
