# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.**

Aeration is a real, reachable, bounded paid recovery that can lower a dry-bean lot's moisture and clear its wet clock without restoring heat damage. Dryer re-drying exists only for bushel lots, always runs at the persisted/default air temperature (60 °C when unset), and never restores the heat-damaged grade. There is no bean reconditioning or re-grading tool, and the crop-lot disposal handle attached to a refusal is informational: only eggs and finished goods have disposal tools.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `manage_storage` actions `aerate`, `dry_batch`/`dry`, `prep_bin`, `bait`, `refuel_dryer`; `donate`; `sell_spot`/`sell_direct`. |
| Registration/availability predicate | `availableToolsForState`; `dry_batch` requires a `bu` lot (`src/farmbench/tools/registry/storage.ts#dryBatch`). |
| Handler | `aerateStorage`, `dryBatch`, `prepBin`, community `donate`. |
| Engine mutation | `src/farmbench/engine/drying.ts#aerateGrainLot`, `#dryGrainLot`, `#clampDryBeanHeatRecovery` (via `src/farmbench/engine/storage-logistics.ts#clampDryBeanHeatRecovery`), `#clearWetClockIfDry`. |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` (subsequent Night shrink). |
| Persisted state | Lot `moisturePct`, `quantity`, `valueCents`, `grade`, `heatDamageShare`, `heatDamageApplied`, `wetHoldingHours`, `aerationEquilibriumTargetPct`; ledger `utilities`/`storage`/`cash`. |
| Observation/alert | `get_storage_status` risk row; `WET_HOLDING_LIMIT`; `SILO_HEATING`. |
| Recovery action | See the table. |
| Buyer/disposal gate | `settledLotPriceCents` after recovery. |
| Ledger/NAV settlement | Fan cost debits `utilities`, dryer fee `storage`, fuel `storage`, each behind the batch/fee once keys (`dryerBatchOnceKey`, `dryerBatchFeeOnceKey`). |
| Evidence class | source-verified. |

## Recovery comparison

| Route | Reachable for dry bean? | Bounded? | Charged once? | Restores full value? |
|---|---|---|---|---|
| Aeration (`aerate`) | Yes, any lot with moisture | max 24 h/call; exchange 0.1/h | Yes, per call (fan cost per hour) | No: moisture approaches equilibrium; grade and heat share stay. |
| Dryer (`dry_batch`) | Only `bu` lots | `planDryerBatch` capacity window | Yes, once keys on the batch | No: `heat_damaged` grade persists with at least a 0.1 residual share (`clampDryBeanHeatRecovery`). |
| Reconditioning / re-grade | **No bean tool** | n/a | n/a | n/a |
| Prep bin / bait | Only stored lots | prep multipliers and 4,000 ¢ bait | Yes | Reduces spoilage, not grade. |
| Donation | Yes for sound lots | daily food-bank cap | Yes | No NAV credit; standing's donated part is neutralized. |
| Crop-lot disposal | **No tool**: `refusedSaleDisposal` returns data, but only eggs/finished goods have disposal actions | n/a | n/a | n/a |
| Replant | Yes on a failed stand (`replant: true`) | one stand | seed and work cost | Resets the stand, not prior-year history. |

## Notes

- The residual dock is deliberate and correct anti-laundering behavior: a re-dried bean lot keeps `heat_damaged` and a bounded share rather than returning to premium value.
- The defect is upstream of recovery: the agent cannot choose a ≤35 °C drying temperature at all (F4), so the "safe re-dry" route the docs describe is unreachable.
