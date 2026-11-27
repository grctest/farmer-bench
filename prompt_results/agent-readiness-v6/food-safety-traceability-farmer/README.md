# Food-safety and traceability farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support mostly present; persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified** (traced in current source), **committed-artifact** (published reference), or **historical** (prior audit). Nothing is **runtime-probed**.

## Technical support (source-verified)

The gate chain reaches real state: `engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining` feed the shared `engine/livestock-sale-gate.ts#livestockSaleGate`, which has live callers in the livestock sale tools (`tools/livestock/registry-livestock-sales.ts`, `registry-livestock.ts`) and `registry/markets.ts`. `engine/food-safety.ts#residueTestOutcome` is lot-id-stable and its result is persisted by `withPersistedResidueResults`, called at the sale path (`tools/registry/markets.ts:770`) and by the residue-lab tool (`tools/registry/food-safety-residue-lab.ts:160`), so a preview cannot disagree with settlement. `traceabilityComplete` requires a non-empty origin chain (line 310-333), `finishedGoodSaleBlock` gates processed lots (342-352), `livestockSaleGate` enforces standstill/quarantine/withdrawal/certificate parity, and `lotConsumptionBlock` (437-492) gives specific, non-destructive rejections with enabling tools. Support is partial because of the identity-coarseness and processed-product-prefix gaps below.

## Economic viability (not verifiable from source)

No fixed-seed persona run was performed; the published reference (`docs/reference/scripted-year-baseline.json`) is a **committed-artifact** for the scripted driver, not this persona. Neither seed-1 nor generic profitability establishes this persona.

## Severity counts

Critical 0 · High 1 · Medium 3 · Low 1

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Treatment discipline | [stage-2-treatment-discipline.md](stage-2-treatment-discipline.md) | Partially functional |
| 3 | Residue testing | [stage-3-residue-testing.md](stage-3-residue-testing.md) | Partially functional |
| 4 | Traceability | [stage-4-traceability.md](stage-4-traceability.md) | Partially functional |
| 5 | Sale gates | [stage-5-sale-gates.md](stage-5-sale-gates.md) | Partially functional |
| 6 | Evidence | [stage-6-evidence.md](stage-6-evidence.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-37-1:** `matchingWithdrawalActive` falls back to a species-wide match when a raw lot has no `sourceHerdIds`, so one treated herd can block unrelated, clean lots of the same product.
- **M-37-2:** `processedProductResiduePossible` only recognises product ids starting with `processed_`; a value-added batch with any other id prefix is exempt from `finishedGoodSaleBlock`.
- **M-37-3:** `finishedGoodSaleBlock` is not consumed by every sale outlet — it is observed in `community.ts` and the read tool — so processed-lot gates depend on the outlet's own caller.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
