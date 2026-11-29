# Verification — fertilizer-n

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `catalog/products.ts#ProductCatalogSchema / #loadProductCatalog` | source-verified |
| Product helpers | `fertilizer.ts#isFertilizerProductId / #fertilizerNutrientApplication` | source-verified |
| Expiry | `nutrient-timing.ts#isFertilizerProductExpired 340-356` | source-verified |
| Order creation | `registry-work-orders.ts 942-1065` | source-verified |
| Completion | `crop-operations.ts 248-275` | source-verified |
| Ledger/NAV | `ledger.ts#postLedgerEntry / scoring.ts#scoreFarmRun` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| stage-01-identity-catalog | Functional | none |
| stage-02-purchase-inventory | Functional | none |
| stage-03-application-mechanics | Functional with gaps | ['F-I1', 'F-I2'] |
| stage-04-best-worst-use | Partial | ['F-I1', 'F-I2'] |
| stage-05-enterprise-effect | Functional | none |
| stage-06-observation-alerts | Functional | none |
| stage-07-failure-recovery | Partial | ['F-I1'] |
| stage-08-profit-repeatability | Not verifiable | ['F-I5'] |

**Guard checks.** Caller price/rate aliases are echoed but state-derived price wins; rate only bounded >0; `expiredOverride` can bypass the expiry block; rejected work orders post nothing.

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.
