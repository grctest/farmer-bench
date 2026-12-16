# Findings and fixes - parts-on-paper repair farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `src/farmbench/engine/shop.ts#openRepairJob` refuses when `onHandParts < 1`, yet still computes `partsInStock = onHandParts(...) > 0` and writes `partsStatus: partsInStock ? 'in_stock' : 'ordered'` - the `ordered` arm is unreachable. `completeRepairJob` (`shop.ts:402`) never checks parts, so the doc claim that completion refuses until parts are on hand is only true indirectly (parts are consumed at open). | Delete the dead `partsInStock` branch (or re-check the job's `partId` at completion and return `INSUFFICIENT_INVENTORY`), and adjust `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` to say the parts gate is at open. |
| F2 | Low | The recorded machinery resale basis and the realistic quote disagree (documented in `lat.md/scoring.md#NAV and outcomes#Single-authority valuation adjustments`): `withRecomputedResale` rewrites `resaleValueCents` to `realisticResaleValueCents` (hours/age + used-sale haircut), while the opening fleet was recorded un-haircut. The first repair of a machine can therefore *lower* NAV by more than the condition gain adds, which looks like a bug to an agent even though it is intentional. | Add a one-line disclosure in the repair result data (`navBasis: 'realistic-resale'`) and a unit test pinning the one-time drop; long term, record all machinery at the realistic basis from opening. |
| F3 | Info | `completeRepairJob` returns `costCents: 0` although the tool response reads like a cost field; agents may think the repair was free. | Return the job's `quoteCents` as `costCents` with `alreadyPaid: true`, or rename to `additionalCostCents`. |

## What held

- A repair cannot open without an on-hand part, and the part and cash are consumed once at open.
- Completion is gated by the ready date and cannot re-pay.
- The quote is anchored to the full-condition value and the condition gain is capped, so repair cannot compound NAV.
- Deferred upkeep accrues time-weighted debt with a <=30% asset haircut, and the due window gates preventive claims.
