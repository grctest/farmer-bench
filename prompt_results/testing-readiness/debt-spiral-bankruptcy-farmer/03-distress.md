# 03 — Distress charges and overdraft accrual

**Docs:** `lat.md/finance.md#Obligations, tax, and bankruptcy`. **Source:** `engine/credit.ts:400` (`OVERDRAFT_DISTRESS_DAYS`), `:525-543` (`applyOverdraftDistress`), `engine/labor-system.ts:258,265`, `engine/finance/lending-night.ts:165`. Evidence `S`.

## Attempts

| Lever | Observed gate | Class |
| --- | --- | --- |
| Persistent overdraft | `applyOverdraftDistress` fires after `OVERDRAFT_DISTRESS_DAYS` consecutive `negativeCashDays` (`credit.ts:541`) | guarded |
| Term vs emergency interest | `emergencyMicroLoanInterestCents` distinct from `accrueInterest`/`accrueTermLoanInterest` (`finance.ts`) | guarded |
| Distress labour surcharge | `labor-system.ts:258,265` adds charges for negative cash / insolvency | guarded |

## Verdict

**HELD.** Distress is a function of consecutive state counters, not caller claims. Counter reset on a solvent day is documented in `05-night-settlement.md` / `07-recovery.md`. No fix recommended.
