# Gate 7 - Recoverable at real cost

Verdict: **Partially functional.** Replant, fungicide, netting, aeration and disposal are reachable and priced once; the on-farm dryer refuses pound oilseed lots, so aeration is the only mechanical moisture recovery.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability, herd livestock detail, baseline perturbation, standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (replant), `spray_field`, `install_wildlife_control`, `manage_storage` (`aerate`, `dry_batch`), `dispose` |
| Registration and availability predicate | crop tools `M/A/E`; storage actions on `manage_storage` |
| Handler | `crop-completion.ts#applyPlantCompletion` (replanting requires a failed stand or `replantRecommended`); `storage.ts#aerateStorage`, `#dryBatch`; `drying.ts#aerateGrainLot` |
| Engine mutation | new stand replaces the failed one; lot moisture falls and dry-matter shrink is applied; ledger debits utilities/drying |
| Scheduler/Night caller | scheduler completes the replant order; Night wet clock |
| Persisted state | `cropStand` replaced, lot `moisturePct`/`quantity`/`valueCents`, `ledger.postings` |
| Observation/alert | replant recommendation from `timing-curves.ts#replantEconomics`; crusting/replant alerts |
| Recovery action | see above |
| Buyer/disposal gate | `food-safety.ts` disposal path; refused-lot disposal descriptor |
| Ledger/NAV settlement | `postLedgerEntry` debits seed/fertilizer for a replant, utilities for aeration; NAV follows inventory |
| Source symbols | `timing-curves.ts#replantTriggered`, `#replantEconomics`, `#crustingEmergenceLossFraction`; `storage.ts#dryBatch` (`lot.unit !== 'bu'` -> `NON_GRAIN_LOT`), `#aerateStorage` -> `drying.ts#aerateGrainLot`; `drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL`, `#AERATION_EXCHANGE_RATE_PER_HOUR` |
| Evidence class | source-verified |

## Recovery comparison

| Recovery | Reachable | Cost | Bounded once | Residual damage |
|---|---|---|---|---|
| Replant after failed stand | Yes, with `replant: true` on a plant order for a failed stand | New seed + fertilizer + machine hours | Yes - the failed stand is replaced, not healed | Lost GDD/season, prior costs sunk |
| Protectant fungicide in window | Yes (`spray_field`) | Product + application | Yes per completion | Already-established infection pressure remains |
| Bird netting | Yes (`install_wildlife_control`) | Per-acre control cost | Yes | Prior accrued `birdDamagePct` remains |
| Aeration of damp lot | Yes (`manage_storage aerate`) | Fan electricity (`AERATION_FAN_COST_CENTS_PER_HOUR` x hours) | Exchange rate capped per call | Cannot fully dry a wet lot in one pass; equilibrium-limited |
| Mechanical drying | **No** for pound lots (`dryBatch` unit gate) | - | - | Wet lot keeps moisture |
| Disposal of refused lot | Yes | `LOT_DISPOSAL_COST_CENTS` | Yes | Full value loss |

## Evidence

- `aerateGrainLot` accepts any non-flower lot with a numeric moisture; it conserves dry matter and regrades through `grainGradeAfterDrying`. It is a real paid recovery.
- `dryBatch` rejects `lot.unit !== 'bu'` before any catalog profile lookup, even though the same oilseed handling profile, bushel-equivalent conversion and dryer fuel math are used by `store_grain`, the elevator sale path and Night shrink. Filed as F5.
