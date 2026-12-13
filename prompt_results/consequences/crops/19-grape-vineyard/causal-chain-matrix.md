# Causal-chain matrix — grape vineyard block

Source-verified; runtime not re-probed. Dynamic ids are placeholders.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| P1 baseline: establish, care, harvest at bearing | Full care from year 0 | Block + structure + capital | Age factor rises; bearing year 3 | History/NAV | Block persists | Prune/thin costs | View | US No. 1/2 lot | Balanced ledger | `establishBlock`, `perennialBlockFactor` |
| N1 neglected prune | Skip dormant season | ×0.85 factor, prune alert | Lower grade/lb | Biennial history | Alert until pruned | Prune 28,000¢/ac | Medium/high alert | Lower value | One care posting | `pruneBlock` |
| N2 neglected/late thin | Never thin or outside 110–170 | Load stays 70 or late refusal | No benefit from skipping (only overload penalised) | N/A | Load persists | 26,000¢/ac in window | Thin alert | Unchanged | Once-per-year | `thinFruit` (GR-01) |
| N3 frost injury | Night below −2 °C | Injury stamped | Factor ×(1 − min(0.5, injury/100)) | Grade | Stamp persists | Dormant prune clears | High at ≥50% | Lower grade | No ledger at stamp | `winterInjuryStampedField` |
| N4 delayed harvest | Leave fruit unharvested | No record; alert after thin window | Next harvest backfills skipped marker | History | Gap persists | Harvest when bearing | Unharvested alert | No lot | No posting | `backfillSkippedYears` |
| N5 refused grade | Harvest below 0.7 | `sample` lot | Unsellable everywhere | None | Grade persists | Dispose 2,500¢ | View | `QUALITY_REFUSED` | `losses` once | `sellPerennialFruitLot` |
| N6 year-boundary carry | Bearing block crosses day 365 | Clock only | Continues bearing, history trimmed | Next season | Persists | Normal care | View | Normal | No reset | `advancePhase` |
| N7 removal/replant | Remove then establish grape | Salvage cash, history row | Successor inherits disease | orchard_replant group | Row persists | Capital | Disease alert | New block | `cash`/`equipment` | `orchardReplantSuccessorPressure` |
| P2 prune clears injury | Prune after frost | Injury 0 | Factor recovers | Grade | Cleared | 28,000¢/ac | Alert clears | Better grade | One posting | `pruneBlock` |
| P3 removal at resale | Remove worn block | Cash = resale | Field reusable | History | Removal mark | Partial capital return | View | No lot | `equipment` credit | `removeBlock` |
| Cross-entity: successor | Establish another crop | Rotation pressure reads orchard_replant | Successor quality reduced | Successor | Four seasons | Choose non-host | Rotation view | Normal successor sale | Independent ledger | `ROTATION_PATHOGEN_HOST_GROUPS` |
| Bypass: advisory/fake sale | `record_block_yield`; relabel lot | Advisory filtered from factor; sale reads persisted lot | None | None | Bounded | N/A | Advisory flag | No extra cash | Advisory never counts | `recordBlockYield(advisory)` (GR-04) |
