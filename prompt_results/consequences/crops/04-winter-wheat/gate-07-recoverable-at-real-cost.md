# Gate 7 - Recoverable at real cost (winter wheat)

**Verdict: Pass with a caveat.** Spray, drying/aeration and diversion are priced and bounded; replanting a winter wheat stand and terminating it are the weak points.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `replant_field`, `spray_field`, `manage_storage`, `sell_grain`, `terminate_crop`. |
| Registration and availability predicate | `TOOL_REGISTRY`; replant requires a failed/thin stand (`crop-completion.ts` :759-765). |
| Handler | `crop-completion.ts#applyPlantCompletion` replant branch; `timing-curves.ts#replantEconomics` (:887); `drying.ts#dryGrainLot`; `markets-specialty.ts`/`market-sale-paths.ts` feed diversion. |
| Engine mutation | Seed consumed, stand reset; drying conserves dry matter and charges fuel; diversion consumes the lot at the failed price. |
| Scheduler/Night caller | Work-order completion; Night shrink. |
| Persisted state | New stand, seed inventory, ledger, lot grade/moisture. |
| Observation/alert | `get_replant_advice`, horizon notice, wet/silo notices. |
| Recovery action | The actions above. |
| Buyer/disposal gate | `settledLotPriceCents`; failed-lot price. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `timing-curves.ts#replantTriggered` (:597) (no winter wheat trigger row), `#replantEconomics`; `crop-completion-harvest.ts` drying and diversion; `crop-completion.ts` terminate (:1721-1732). |
| Evidence class | source-verified. Runtime not re-probed. |

## Caveat

`REPLANT_TRIGGERS` has no `winter_wheat` row, so `hasReplantTriggerForCrop`
is false (`crop-zones.ts` :1905, `observability.ts` :2773 are guarded) and no
thin-stand replant recommendation is produced; `get_replant_advice` cannot
price a wheat replant. Termination is free and
leaves no record, so an abandoned wheat season has a zero-cost exit with no
residual damage (unlike a real failed crop). Spray and drying remain bounded
paid recoveries with residual grade/shrink.
