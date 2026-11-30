# Gate 03 — Progressive and bounded

Gate 3 requires that decay, carcass deadlines, duty and notice fines and uncovered obligations worsen under published clamps.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Duty bound | Waste duty costs bound each duty charge | `src/farmbench/engine/waste-system.ts#wasteDutyCostCents` |
| Nightly cap | Nightly liability accrual caps per tick | `src/farmbench/engine/waste-system.ts#WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Nightly accrual | Nightly accrual math bounds spill and duty drift | `src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents` |
| Spill fine | Spill penalties bound reportable events | `src/farmbench/engine/waste-system.ts#spillPenaltyCents` |
| Notice fine | Notice-to-comply fines bound ignored notices | `src/farmbench/engine/waste-system.ts#noticeFineCents` |
| Dead-stock clock | Carcass deadline hours bound decay | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours` |
| Coinsurance | Coinsurance penalty bounds underinsured recovery | `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor` |
| Notice window | Claim notice days bound late claims | `src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS` |
| Indemnity cap | Indemnity caps at policy limit | `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` |
| Integer2 | All postings settle in integer cents | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
