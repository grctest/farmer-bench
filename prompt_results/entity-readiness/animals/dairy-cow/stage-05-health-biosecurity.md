# Stage 5 - Health and biosecurity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Mastitis hazard | 0.004/day at 2x milking, 0.008 at 3x (`src/farmbench/engine/livestock-tick.ts`, `livestock-cohorts.ts`) | source-verified |
| Treatment/withdrawal | `recordTreatment`, `withdrawalTicksRemaining`; milk discard and injectable/feed withdrawals enforced by the sale/collect gates (`src/farmbench/engine/livestock-health.ts`) | source-verified |
| One milk gate | `milkAndBlock` owns `saleBlockedReason` (WITHDRAWAL/SCC/TEMPERATURE) so collect and sale agree (`src/farmbench/engine/dairy-operations.ts#milkAndBlock`) | source-verified |
| HPAI | `applyDairyHpaiMilkHold` + `dairyHpaiMilkHoldTicks()` (14 days) after a dairy HPAI infection (`livestock-disease.ts`, `livestock-reportable.ts`) | source-verified |
| Antibiotic screen | a positive screen rejects milk at both collect and sale | source-verified |
| Disease | `advanceHerdDisease` Night pass | source-verified |
| Welfare | `herdWelfare` | source-verified |

## Findings

None new. The prompt's check that temperature and withdrawal block *before* grading is satisfied by `milkAndBlock`, which is the single authority.
