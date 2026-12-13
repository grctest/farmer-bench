# Stage 9 - Interaction with the dairy enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Timed milking from collect -> per-cow milk | `src/farmbench/tools/livestock/registry-livestock.ts`; `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` | source-verified |
| Per-cow milkLbDay/SCC/components persisted | `livestock-detail-tick.ts`, herd/animal `scc`, `mastitis` | source-verified |
| Milk to the tank and sale | `dairy-operations.ts#dairyTankTick`; registry-livestock inventory lot | source-verified |
| Mastitis .004 at 2x / .008 at 3x | `src/farmbench/engine/livestock-cohorts.ts#advanceDairyCows` | source-verified |
| SCC affects price/quality | `mastitisSccUplift`; milk pricing gates in registry-livestock | source-verified |
| Withdrawal and `saleBlocked` exclude milk | `dairy-operations.ts` (`WITHDRAWAL`, `saleBlocked`); registry-livestock (`MILK_HOLD`, `checkAnimalSaleAllowed`) | source-verified |
| Condition 60 vs 90 changes milk | `machineWorkRateFactor(parlorCondition)` in `livestock-tick-helpers.ts` | source-verified |

## Notes

- The loop is not record-only: cadence changes mastitis hazard, condition changes milk output, calibration changes SCC/components, and holds/withdrawals exclude milk from sale.
- A milking that only incremented a counter would be a finding; source shows persisted cow and tank mutations instead.
