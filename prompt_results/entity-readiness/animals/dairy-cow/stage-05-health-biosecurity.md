# Stage 5 — Health and biosecurity

## Scope

Mastitis hazard 0.004/day at 2x and 0.008/day at 3x; SCC drives price and
rejectability; HPAI gives a 14-day milk hold; treatments and withdrawals gate
sales; a positive antibiotic screen rejects milk.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Mastitis hazard | `livestock-tick.ts#advanceHerdForTick` Night: `draw < (milkings === 3 ? 0.008 : 0.004) * beddingPressureMultiplier`; per-head `livestock-cohorts.ts#advanceDairyCows` rolls the same 0.004/0.008 | source-verified |
| Missed milking | `mastitisRiskFromMissedMilking` adds SCC / clinical case; `missed` derived from `milkingsToday` vs `milkingsPerDay` | source-verified |
| Bedding | `mastitisRiskFromBedding` multiplier (stale >7 d, saturates 14 d, cap 2) | source-verified |
| SCC dynamics | tick decays SCC (×0.75, or holds with mastitis), uplifts 300/case (`mastitisSccUplift`), `MASTITIS_TREATMENT_BASELINE_SCC = 80`; detail tick `perHeadDairyAuthority` uses worst active cow | source-verified |
| SCC → price | `milkSccDiscountFactor` → `milkSettlementMultiplier` → `sccPriceAdjustmentCentsPerCwt` (premium ≤100k, penalty 350–500k, reject ≥750k or positive screen) | source-verified |
| SCC cutoff conflict | collect `sccLimit: 400`; `MILK_SCC_THRESHOLDS.limit = 750`; calibrated 350–500/750 | source-verified |
| HPAI | `DAIRY_ADDED_PATHOGENS = ['high_path_ai']` in `pathogensForHerd`; `applyDairyHpaiMilkHold` sets `milkHoldUntilTick = currentTick + 14*4 = 56`; hold `quarantined: true` and `daysRemaining: 30` | source-verified |
| HPAI gates | `milkHoldStatus` blocks collect (`MILK_HOLD`), product sale (`livestockProductGateBlock`); quarantine blocks cow sale (`herdQuarantined` → `QUARANTINE_BLOCK`); hold persists in absolute ticks | source-verified |
| Antibiotic screen | `manage_livestock action=milk_screen` writes `herd.antibioticScreenPositive` (seeded); collect and sale reject with `ANTIBIOTIC_SCREEN_POSITIVE`; caller flag ignored | source-verified |
| Treatment / withdrawal | `recordTreatment` + `withdrawalTicksRemaining`; `checkLivestockSaleAllowed`; `saleGateForHerd` per-cow; `TREATMENT_PRODUCT_RULES` fixed ticks 48/72/96/120 | source-verified |
| Withdrawal split | `manage_dairy treat_mastitis` = 16 ticks (4 d); `manage_livestock treat mastitis-antibiotic` = 96 ticks (24 d) | source-verified |
| blockReason | `dairy-operations.ts#milkAndBlock` produces OK/WITHDRAWAL/TEMPERATURE/SCC from persisted tick/SCC; `dairyPerCow` exposes per-cow reasons | source-verified |
| Dead calibrated withdrawal helpers | `injectableWithdrawalDays`, `medicatedFeedWithdrawalDays`, `milkDiscardHours` re-export-only | source-verified |

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed / schema | pass — `manage_dairy`, `manage_livestock treat/milk_screen`, `manage_workforce specialty` | source-verified |
| Reachable | pass — vet cost, parlor, `manage_dairy treat_mastitis`; enabling tools named | source-verified |
| Executed | wired — mastitis/SCC advance in tick; holds and withdrawals persist | source-verified |
| Effective | partial — SCC/price works, but three SCC cutoffs disagree (F-03) and mastitis withdrawal has two values (F-02) | source-verified |
| Observable / recoverable | pass — status includes SCC/mastitis/withdrawal/hold, enabling tools | source-verified |
| Settled / durable | pass — holds/withdrawals absolute ticks; SCC persisted | source-verified |
| Repeatable / economical | not probed | — |

## Findings

- **F-02 (High):** mastitis treatment has two withdrawal authorities (4 d vs
  24 d) for the same condition/product.
- **F-03 (High):** SCC cutoffs disagree (400k collect dump vs 750k settlement
  reject vs 350–500k calibrated penalty); the 500–750k reject tier is unreachable.
- **F-04 (Medium):** calibrated withdrawal bands are dead helpers; no
  medicated-feed 5–7 d product rule is live.

**Stage outcome:** source-verified as implemented; three health/compliance
defects open.
