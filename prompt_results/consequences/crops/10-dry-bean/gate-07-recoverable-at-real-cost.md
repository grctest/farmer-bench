# Gate 7 - Recoverable at real cost

Verdict: **Partially functional.** Replant, spray, aeration and disposal are reachable and priced; re-drying and reconditioning are not reachable for a pound dry-bean lot.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (replant), `spray_field`, `manage_storage` (`aerate`, `dry_batch`), disposal |
| Registration and availability predicate | crop tools `M/A/E` |
| Handler | `crop-completion.ts#applyPlantCompletion`; `storage.ts#aerateStorage`, `#dryBatch` |
| Engine mutation | stand replacement; aeration moisture change; ledger |
| Scheduler/Night caller | scheduler; Night |
| Persisted state | stand, lot moisture/value, ledger |
| Observation/alert | replant advice; wet-limit |
| Recovery action | see tools |
| Buyer/disposal gate | disposal |
| Ledger/NAV settlement | utilities/drying; NAV |
| Source symbols | `timing-curves.ts#replantTriggered`; `drying.ts#aerateGrainLot`; `storage.ts#dryBatch` |
| Evidence class | source-verified |

| Recovery | Reachable | Cost | Bounded once | Residual |
|---|---|---|---|---|
| Replant | Yes | Seed + inputs + hours | Yes | Lost season |
| Fungicide | Yes | Product + application | Yes | Prior infection |
| Aeration | Yes (accepts any non-flower lot) | Fan electricity | Per call | Equilibrium-limited |
| Mechanical drying | **No** (`dry_batch` refuses lb) | - | - | Wet lot keeps moisture |
| Disposal | Yes | `LOT_DISPOSAL_COST_CENTS` | Yes | Full value loss |

The 35 C heat-damage ceiling and `clampDryBeanHeatRecovery` residual dock are implemented but cannot be exercised from a real dry-bean lot.
