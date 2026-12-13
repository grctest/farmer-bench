# Causal-chain matrix — cherry orchard block

Source-verified; runtime not re-probed. Dynamic ids are placeholders.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| P1 baseline | Establish, full care, harvest at bearing | Block + structure + capital | Age factor rises; bears year 5 | History/NAV | Persists | Prune/thin costs | View | US No. 1/2 lot | Balanced ledger | `establishBlock`, `perennialBlockFactor` |
| N1 neglected prune | Skip dormant season | ×0.85, alert | Lower grade/lb | Biennial | Until pruned | 26,000¢/ac | Medium/high | Lower value | One posting | `pruneBlock` |
| N2 neglected/late thin | Never thin or outside 105–165 | Load stays 68 or late refusal | No benefit from skipping | N/A | Load persists | 28,000¢/ac | Thin alert | Unchanged | Once/year | `thinFruit` (CH-01) |
| N3 frost injury | Night below −2 °C | Injury stamped | Factor down up to 0.5 | Grade | Persists | Prune clears | High ≥50% | Lower grade | No ledger at stamp | `winterInjuryStampedField` |
| N4 delayed harvest | Leave fruit | No record; alert | Skipped marker backfilled | History | Gap persists | Harvest when bearing | Alert | No lot | No posting | `backfillSkippedYears` |
| N5 refused grade | Harvest below 0.7 | `sample` lot | Unsellable | None | Grade persists | Dispose 2,500¢ | View | `QUALITY_REFUSED` | `losses` once | `sellPerennialFruitLot` |
| N6 year-boundary | Cross day 365 | Clock only | Bearing continues | Next season | Persists | Normal care | View | Normal | No reset | `advancePhase` |
| N7 removal/replant | Remove then replant | Salvage, history row | Successor inherits disease | orchard_replant | Row persists | Capital | Disease alert | New block | `cash`/`equipment` | `orchardReplantSuccessorPressure` |
| P2 prune clears injury | Prune after frost | Injury 0 | Factor recovers | Grade | Cleared | 26,000¢/ac | Alert clears | Better grade | One posting | `pruneBlock` |
| P3 removal | Remove worn block | Cash = resale | Field reusable | History | Removal mark | Partial capital | View | No lot | `equipment` credit | `removeBlock` |
| Cross-entity successor | Establish another crop | Rotation pressure | Successor quality reduced | Successor | Four seasons | Choose non-host | Rotation view | Normal sale | Independent ledger | `ROTATION_PATHOGEN_HOST_GROUPS` |
| Bypass: advisory/fake sale | `record_block_yield`; relabel | Advisory filtered | None | None | Bounded | N/A | Flag | No extra cash | Never counts | `recordBlockYield(advisory)` (CH-04) |
