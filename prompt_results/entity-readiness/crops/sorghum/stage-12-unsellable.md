# Stage 12 — Unsellable and failed output

**Result: fully functional.** Gates E/R/X/F/O/S/P pass (source-verified).

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Severe-moisture rejection with drying enabling tool | `elevator.ts#assertLotSaleable` → `LotSaleGate` (`enablingTool 'manage_storage'`, `action 'dry_batch'`); callers refuse with `ELEVATOR_REJECTED` | source-verified |
| Sample grade on mycotoxin/sprout suspicion | `drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`; `crop-quality.ts#cropQualityRefusal`, `#grainGradeAfterStorageDays` | source-verified |
| Contract fallback factor 0.8 when no buyer signed | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8`, `#contractFallbackPriceCents`, `#contractSaleMode`; `specialty-contracts.ts#failedLotPriceCents` (40¢ discount) | source-verified |
| Contract settlement mode | `specialty-contracts.ts#contractSettlementCents`, `#specialtyProgrammeAcceptsCrop`; `crop-completion-harvest.ts:1476-1480` stamps `contractSettlementMode` on grain lots | source-verified |
| Residue-test / traceability holds | `food-safety.ts#LOT_DISPOSAL_COST_CENTS`, `#ignoredLotOutletArgs`, `#refusedLotDisposal`; `market-sale-paths.ts#refusedSaleDisposal` | source-verified |
| No cash mint on refusal; no double sale | `market-sale-paths.ts#settledLotPriceCents` returns `priceCentsPerUnit: 0` + `disposal` on refusal; `withPersistedRefusalReason`; `lot.incomePostedStamp` + dispatcher `idempotencyKey` | source-verified |
| Invariants survive | `state/invariants.ts#assertStateInvariants`, `assertLedgerBalanced`, lot/batch/struture bounds | source-verified |
| Drought/frost-killed stand produces no phantom lot | `crop-kill-gates.ts#evaluateCropKillGates` → `agronomy.ts:1922-1935` sets `stage: 'failed'`, `dailyQuality: 0`, `cumulativeQuality ≤0.02`; `harvestToInventory` refuses zero-price/cover crops; `terminate_crop` clears failed stands | source-verified |

## Full trace

- **Public tools.** `sell_spot`, `settle_elevator`, `sell_direct`,
  `settle_specialty_contract`, `dry_batch`, `manage_storage`, `dispose_*` (feed /
  manure / refused lot), `file_specialty_document`, `sample_lot`, `terminate_crop`,
  `get_food_safety_status`, `refuse_task`-adjacent compliance tools.
- **Registration/availability.** Single entries; refusal paths keep state unchanged
  and return a specific code (`CROP_QUALITY_REFUSED`, `ELEVATOR_REJECTED`,
  `NO_CONTRACT`, `UNSELLABLE_CROP`, `NON_BUSHEL_LOT`), each with `enablingTool`.
- **Handlers.** `market-sale-paths.ts#saleRefusalFor`, `#refusedSaleDisposal`,
  `#contractSaleRefusal`; `food-safety.ts#refusedLotDisposal`.
- **Engine mutation.** A refused lot pays zero and retains its id; the only way to
  clear it is a posted disposal (feed/manure/salvage) or a qualifying dry/aerate
  batch. A failed stand is terminated, not minted into inventory.
- **Scheduler/Night caller.** `market-system.ts#createMarketSystem` Night limit
  orders and forward settlement re-check the same refusal/gate helpers.
- **Persisted state/invariants.** `lot.refusalReason`, `.incomePostedStamp`,
  `.donRiskPct`, `.grade`; `assertLedgerBalanced`; `assertDryingBatchState`.
- **Observation/alert.** `inspect_lot` and `get_food_safety_status` surface holds,
  refusal reasons and the enabling tool; deadlines show contract due days.
- **Ledger/NAV.** Refused sale posts no cash; disposal posts a bounded cost;
  remaining lots stay in `scoring.ts` inventory bucket at persisted book value.

## Conclusion

The fallback chain (grade haircut → 0.8× contract fallback → drying/reconditioning →
feed/manure disposal → hard zero stop) is present and source-verified for sorghum,
with one caveat restated from stage 10: the `ip_sorghum` crop-scope gap (SG-02) could
allow a cross-crop premium claim if the florist-only scope gate were reused.
