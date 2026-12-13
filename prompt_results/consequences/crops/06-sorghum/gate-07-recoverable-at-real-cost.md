# Gate 7 - Recoverable at real cost (sorghum)

**Verdict: Pass with caveats.** Spray, irrigation, drying/aeration and diversion are reachable and priced; replant has no sorghum trigger row, and termination is free.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `replant_field`, `get_replant_advice`, `spray_field`, `irrigate_field`, `manage_storage`, `sell_grain`, `terminate_crop`. |
| Registration and availability predicate | `TOOL_REGISTRY`; replant requires a failed/thin stand (`crop-completion.ts` :759-765); sorghum has no `REPLANT_TRIGGERS` row, so callers are guarded by `hasReplantTriggerForCrop` (`crop-zones.ts` :1905, `observability.ts` :2773). |
| Handler | `crop-completion.ts#applyPlantCompletion` replant branch; `timing-curves.ts#replantEconomics` (:887); `drying.ts#dryGrainLot`; `water-rights.ts#resolveIrrigationCallerInputs`. |
| Engine mutation | Seed consumed, stand reset; irrigation depth/cost state-derived; drying conserves dry matter and charges fuel; diversion consumes the lot at the failed price. |
| Scheduler/Night caller | Work-order completion; Night shrink. |
| Persisted state | New stand, seed inventory, water rights usage, ledger, lot grade/moisture. |
| Observation/alert | `get_replant_advice`, Ky diagnostics, wet/silo notices. |
| Recovery action | The actions above. |
| Buyer/disposal gate | `settledLotPriceCents`; failed-lot price. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `timing-curves.ts#REPLANT_TRIGGERS` (no sorghum row), `#replantEconomics` (:887); `drying.ts#estimateDrying` (:455), `#clearWetClockIfDry` (:430); `water-rights.ts#resolveIrrigationCallerInputs`. |
| Evidence class | source-verified. Runtime not re-probed. |

## Caveats

- A thin sorghum stand gets no published replant recommendation because there is
  no trigger row; replant is still possible where the stand is failed, but the
  advice path is empty.
- Termination is free and leaves no record, giving an abandoned season a
  zero-cost exit.
- Irrigation, spray and drying are bounded paid recoveries with residual
  damage.
