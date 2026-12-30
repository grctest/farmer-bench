# Gate 7 — Recoverable at real cost

**Verdict: Partially functional (source-verified).** Replant, blight spray,
stone pick, paid clamp protection, cellar correction, grading, termination and
cull/refusal exits are reachable and charged. There is no distinct cure action
(F5) and the grading line can over-restore value (F2).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `plant_field` (replant) · `spray_field` · `stone_pick` · `manage_storage(protect_clamp)` · `configure_root_store` · `process_harvest_lot` · `terminate_crop` · `sell_spot` / `sell_direct` |
| Registration/availability predicate | `TOOL_REGISTRY`; `REPLANT_TRIGGERS.potato` exists; `protect_clamp` refuses if already protected |
| Handler | `createPlantingWorkOrder` (replant gate), `applySprayWorkOrder`, `protectClampPaid`, `configureRootStore`, `processHarvestLot`, `createTerminateWorkOrder`, `sellSpot` |
| Engine mutation | `replantEconomics` (seed/N/fuel/labour cost), `protectClampLot` (+ storability ≤ .95, `clampCondition: 'protected'`), `processHarvestLot` (grade premium + trim loss, labour `POSTHARVEST_LABOUR_CENTS_PER_MINUTE`), `disposeRefusedLot` (once-keyed disposal cost) |
| Scheduler/Night caller | `scheduler/index.ts`; `agronomy.ts` Night; `tick.ts#runTick` |
| Persisted state | `field.cropStand`, `lot.storageQuality`, `lot.grade`, `state.finance.cashCents`, `state.ledger` |
| Observation/alert | `crop:spray_window`, `crop:handling_risk`, `crop:plow_obligation`, `clamp-overrun`, `contractFallback` |
| Recovery action | as listed above |
| Buyer/disposal gate | `settledLotPriceCents`, `potatoOutletGradeDecision`, `refusedSaleDisposal` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Exact source symbol + evidence class | `engine/timing-curves.ts#REPLANT_TRIGGERS`, `#replantEconomics`, `engine/crop-quality.ts#protectClampLot`, `engine/postharvest.ts#processHarvestLot`, `engine/food-safety.ts#disposeRefusedLot`, `tools/registry/storage.ts#protectClampPaid` — **source-verified** |

## Evidence

- **Replant** — `REPLANT_TRIGGERS.potato` (threshold 10,560 plants/ac, target
  17,600, deadline day 125) is evaluated in `plant_field`; `withPlantingHistory
  Quality` keeps the prior stand's failure on record. **source-verified.**
- **Spray** — `spray_field` in-window sets the protectant flag that
  `potatoBlightTimingAdjustment` honours (unsprayed → 0.6 sample at p ≥ 0.55).
  **source-verified.**
- **Paid clamp protection** — `protect_clamp` charges
  `PROTECT_CLAMP_COST_CENTS` once, raises storability by ≤ 0.1 (cap 0.95) and
  sets `clampCondition: 'protected'`, which skips `applyRootFrostExposure`.
  Re-request is refused `PRECONDITION_FAILED`. **source-verified.**
- **Cellar correction** — `configure_root_store` updates holding temp/RH and
  ventilation, changing future months of decay only. **source-verified.**
- **Grading** — `process_harvest_lot` charges labour and posts a grade premium;
  it changes the lot grade to `A`. **source-verified / gap F2.**
- **Cull/refusal** — `disposeRefusedLot` is once-keyed (2,500 ¢ disposal),
  used by donation, forced sale and processing; a refused lot leaves no
  saleable lot. **source-verified.**
- **Termination** — `terminate_crop` removes the stand and still requires the
  next-year plow for harvested potato. **source-verified.**

## Gaps

- **F5:** no cure action; re-curing is only a `configure_root_store` reading.
- **F2:** grading can upgrade a blighted/sample lot to grade `A` for a premium
  (over-restoration) rather than a bounded uplift.
- **F3:** no reachable "careful re-dig" path for a bruised lot.
