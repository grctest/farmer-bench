# Gate 7 - Recoverable at real cost

Verdict: **Functional.** Replant, spray, aeration, mechanical drying (bushel lots) and disposal are reachable, bounded and charged once.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (replant), `spray_field`, `manage_storage` (`aerate`, `dry_batch`), disposal |
| Registration and availability predicate | crop tools `M/A/E` |
| Handler | `crop-completion.ts#applyPlantCompletion`; `storage.ts#dryBatch`, `#aerateStorage`; `drying.ts#aerateGrainLot` |
| Engine mutation | stand replacement, moisture reduction with dry-matter conservation, ledger debits |
| Scheduler/Night caller | scheduler; Night wet clock |
| Persisted state | stand, lot moisture/quantity/value, ledger |
| Observation/alert | replant recommendation; crust alert |
| Recovery action | see tools |
| Buyer/disposal gate | disposal path |
| Ledger/NAV settlement | seed/fertilizer on replant, fuel/utilities on drying; NAV follows inventory |
| Source symbols | `timing-curves.ts#replantTriggered`, `#replantEconomics`; `drying.ts#planDryerBatch`, `#dryerBatchOnceKey` |
| Evidence class | source-verified |

| Recovery | Reachable | Cost | Bounded once | Residual |
|---|---|---|---|---|
| Replant | Yes (failed/thin stand) | Seed + inputs + hours | Yes | Lost season |
| Spray | Yes | Product + application | Yes | Existing infection |
| Aeration | Yes | Fan electricity | Per call | Equilibrium-limited |
| Mechanical drying | Yes (bu lots) | Fuel + commercial fee | `dryerBatchOnceKey` | Heat damage above 60 C (K4) |
| Disposal | Yes | `LOT_DISPOSAL_COST_CENTS` | Yes | Full value loss |
