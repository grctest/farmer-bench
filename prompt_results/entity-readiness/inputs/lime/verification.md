# Verification — lime

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `catalog/data/products/soil_amendment.json 5-20 / catalog/products.ts#loadProductCatalog` | source-verified |
| Order guard | `tools/registry-work-order-lime.ts 50-63` | source-verified |
| pH response | `soil.ts#applyLime 668-680 / #phQualityFactor 690-697` | source-verified |
| Completion | `crop-operations.ts 435-438 / 1468+` | source-verified |
| Ledger/NAV | `ledger.ts#postLedgerEntry / scoring.ts#scoreFarmRun` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| stage-01-identity-catalog | Partial (premise drift) | ['F-L0'] |
| stage-02-purchase-inventory | Functional | none |
| stage-03-application-mechanics | Functional | none |
| stage-04-best-worst-use | Functional (rate bounded) | ['F-I5'] |
| stage-05-enterprise-effect | Functional | none |
| stage-06-observation-alerts | Functional | none |
| stage-07-failure-recovery | Functional | none |
| stage-08-profit-repeatability | Not verifiable | ['F-I5'] |

**Guard checks.** Caller price ignored; rate bounded (0,10] t/ac; unit conversion unresolved; surface pass credits only 30%; rejected work orders post nothing.

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.
