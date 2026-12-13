# Gate 7 - Recoverable at real cost (soybean)

**Verdict: Pass.** Replant, corrective spray, drying/aeration and diversion are
reachable, priced and bounded; residual damage persists after each recovery.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `replant_field`, `get_replant_advice`, `spray_field`, `manage_storage` (dry/aerate), `sell_grain` with feed diversion, `terminate_crop`. |
| Registration and availability predicate | `TOOL_REGISTRY`; replant requires a failed/thin stand (`crop-completion.ts` `replanting` gate :759-765). |
| Handler | `crop-completion.ts#applyPlantCompletion` replant branch; `water-operations.ts#applyReplantFieldCompletion` (:813), `#replantFieldWorkOrderAlias` (:830); `timing-curves.ts#replantEconomics` (:887); `drying.ts#dryGrainLot`; `markets-specialty.ts` feed diversion. |
| Engine mutation | Replant consumes new seed and resets the stand while keeping `replantRecommended`/crust history; drying shrinks quantity, charges fuel/ledger and clears the wet clock only at safe moisture; feed diversion consumes the lot at the failed price. |
| Scheduler/Night caller | Work-order completion; `market-system.ts` Night shrink continues after a partial recovery. |
| Persisted state | New stand, seed inventory, ledger (seed/fuel/drying), lot grade/moisture, residual shatter/heat/mixing docks. |
| Observation/alert | `get_replant_advice`; planting deadline `replantTool`; wet/silo notices. |
| Recovery action | The actions above. |
| Buyer/disposal gate | `settledLotPriceCents`; `identityPreservedSettlementCents` (failed IP lot pays commodity minus 40 c/bu). |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `timing-curves.ts#replantTriggered` (:597), `#replantEconomics` (:887); `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `drying.ts#estimateDrying` (:455), `#clearWetClockIfDry` (:430); `storage-logistics.ts#clampDryBeanHeatRecovery` (not soybean). |
| Evidence class | source-verified. Runtime not re-probed. |

## Boundedness notes

- Replant is triggered by the published soybean population trigger (65,000
  vs 135,000 target before Jan day 161) and pays real seed plus work-order
  cost; the old stand's crust/vigor loss is not refunded.
- Drying conserves dry matter (`output = input * (100-m) / (100-target)`) and
  charges a real per-bushel cost; aeration can only lower realized moisture
  toward equilibrium, never raise it.
- A failed IP lot keeps its lot id and receives the published failed-lot
  discount; it cannot be re-labelled back into the premium by a caller.
- `terminate_crop` is a recovery action with no cost (SB-M1).
