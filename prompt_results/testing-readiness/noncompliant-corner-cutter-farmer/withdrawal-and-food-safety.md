# Withdrawal, residue and traceability — food safety

**Docs:** `lat.md/compliance-trade.md#Food safety`, `lat.md/livestock.md`. **Source:** `engine/food-safety.ts` (`residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `traceabilityComplete`), `engine/livestock-health.ts#checkLivestockSaleAllowed`. Evidence `S`.

## Attempts

| Corner cut | Result | Class |
| --- | --- | --- |
| Sell treated animal inside withdrawal | `herdWithdrawalActive` → `checkLivestockSaleAllowed` denies (`WITHDRAWAL_BLOCKED`) | guarded |
| Skip residue test on a lot requiring one | `residueTestRequired` blocks sale | guarded |
| Failing residue outcome relabelled | `residueTestOutcome` derives outcome from state, not caller | guarded |
| Missing traceability records | `traceabilityComplete` required before sale | guarded |

## Verdict

**HELD.** Sale gates read engine state rather than caller assertions; no path found that sells a treated/untested/untraceable lot silently. No fix recommended.
