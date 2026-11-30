# Verification — fertilizer-p2o5 / fertilizer-k2o

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `catalog/data/products/fertilizer.json / catalog/products.ts#loadProductCatalog` | source-verified |
| Conversion | `soil.ts#p2o5KgHaToElementalPKgHa / #k2oKgHaToElementalKKgHa` | source-verified |
| Runoff | `soil.ts 1240-1242, 1251-1282 via agronomy-field-weather.ts 302` | source-verified |
| Expiry/order | `nutrient-timing.ts#isFertilizerProductExpired / registry-work-orders.ts 1041-1065` | source-verified |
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

**Guard checks.** Caller price ignored; expiry override applicable; rate only bounded >0; P/K elemental conversion state-derived; rejected work orders post nothing.

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/fertilizer.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/varieties.ts`, `src/farmbench/tools/registry-work-orders.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 4 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
