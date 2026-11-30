# Stage 3 — Digestate as inventory (`applyDigestate` input)

**Bottom line: PASS with SM-04.**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_digestate` tool (`diversification.ts:456`); inventory row written by settlement (`diversified-enterprises.ts:1065-1074`). |
| Reachable | PASS | Requires a digester, a known field, no `energyUse` on the field, no same-day application, and a lot with `productId === 'digestate'` and positive quantity (`diversified-enterprises.ts:1097-1135`). |
| Executed | PASS | `consumedValueCents = round(lot.valueCents × appliedKg / lot.quantity)` (`:1140-1143`); `consumeInventoryQuantity` reduces the lot (`:1144-1148`); `fertilizer` debit / `inventory` credit posted (`:1149-1168`). |
| Effective | PASS | Real quantity and value carried in inventory; `DIGESTATE_PRODUCT_ID` is a distinct product id (`:287`), and `applyNutrients` is the consumer (stage 4). |
| Observable | PASS | Response returns `digestateLotId`, `digestateKg`, `consumedValueCents`, `nitrogenKgHa` (`:1191-1199`). |
| Settled | PASS | Value moves from inventory to fertilizer once per application; no second income credit. |
| Repeatable | PASS by source | Per-field/day guard `lastDigestateYearIndex`/`lastDigestateDay` (`:1110-1124`). |

**SM-04.** No registered sale outlet for the digester structure and the power-export lien gate does not enumerate digester ids (`diversification.ts:75-88`); the benign absence is documented in `findings-and-fixes.md`.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **digestate inventory**, the current source is partially functional: `engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG/#applyDigestate`, `engine/waste-system.ts#pollutionRiderPremiumCents`, `engine/market-system.ts#byproductSaleGate`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
