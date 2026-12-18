# Gate 7 — Recoverable at real cost (corn_early)

Verdict: **Partial** (source-derived; runtime not re-probed).

Run identity: seed 1, ruleset standard, observability full, livestock detail herd,
perturbation baseline, difficulty standard, stance pragmatist, 365-day horizon.

## Trace tuple

| Required field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`replant:true`), `spray_field`, `manage_storage` (`dry_batch`, `aerate`, `move`, `prep_bin`, `bait`), donation/forced-sale outlets exposing `disposeRefusedLot`, `borrow_operating_line` for cash. |
| Registration and availability predicate | `registry.ts#availableToolsForState`; all `M/A/E` except reads. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder` (`REPLANT_REQUIRED` branch, lines 855–885), `crop-operations.ts#applySprayWorkOrder`, `storage.ts` storage actions, `community.ts`/`market-channels.ts` disposal wrappers. |
| Engine mutation | New stand replaces the failed/recommended one; spray records and resistance; `dryGrainLot` rewrites lot moisture/value and resets the loss share; aeration persists equilibrium metadata; `disposeRefusedLot` removes the lot and posts the cost. |
| Scheduler/Night caller | `runScheduler`; `market-system.ts` Night shrink. |
| Persisted state | Stand, spray orders, lot moisture/value/`storageQuality`, ledger. |
| Observation/alert | Failed stand (`CROP_FAILED` on harvest), replant alert, silo-heating notice, wet-limit notice. |
| Recovery action | See table below. |
| Buyer/disposal gate | Refused lot pays zero at every outlet; only the posted disposal path clears it. |
| Ledger/NAV settlement | Seed expense again, spray cost, drying fuel/fee, aeration, disposal cost (`LOT_DISPOSAL_COST_CENTS` 2,500); NAV moves with the lot write-down. |
| Exact source symbol | `replantEconomics`, `replantAssumptionsFor`, `dryGrainLot`, `aerateGrainLot`, `disposeRefusedLot`, `dryerBatchOnceKey`, `commitZone`. |
| Evidence class | source-verified. |

## Recovery options

| Option | Reachable? | Bounded once-only? | Residual damage |
|---|---|---|---|
| Replant after a failed stand | Yes. Whole-field returns `REPLANT_REQUIRED` with `replantEconomics` (feasible, recovered yield, net benefit, recommendation). Zoned path plants with `replant:true` but returns no economics. | Zone commit bit; a second plant needs another failure | Prior stand history, compaction, seed cost sunk |
| Fungicide / insecticide | Yes, `spray_field` | One spray record per order; resistance accrues per pass | Resistance, PHI, cost |
| Drying | Yes, `manage_storage dry_batch` | Dryer batch once keys (`dryerBatchOnceKey`, `dryerBatchFeeOnceKey`) | Heat damage, fuel, grade already aged |
| Aeration | Yes, `manage_storage aerate` | Bounded airflow hours per call | Only lowers moisture toward equilibrium; cannot restore grade |
| Isolate a wet lot | Yes, `manage_storage move` (`CO_STORAGE_ISOLATION_COST_CENTS` 500) | Move clears stale co-storage stamps | Mate damage already booked |
| Bin prep / bait | Yes | Prep multiplier; pests stamped | Prior shrink |
| Disposal | Yes, donation/forced-sale wrappers call `disposeRefusedLot` | Once per lot id | Zero payable; disposal cost only |
| Terminate a failed stand | Yes, `terminate_crop` (`terminationAllowedForStand`) | Clears stand once | No yield, residue remains |

No recovery mints value: each posts a real debit and leaves residual damage. The
gate is Partial only because the zoned replant path lacks the economics quote and
because the hybrid has no replant trigger to tell the agent a replant is worth
it (F6). Evidence: source-verified.
