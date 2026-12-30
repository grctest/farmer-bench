# Stage 5 — Cross-instrument gates

## Scope

Verify `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, covenant checks (`COVENANT_CHECK_DAY = 306`; thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢) and insurance-maintained requirements gate the instrument at every relevant sale or payment outlet.

## Complete trace

| Gate | Implementation | Evidence |
|---|---|---|
| Sale-outlet lien gate | 34 `lienSaleGuard` / `lienSaleStatusForLot` / `fishLienSaleGuard` calls across 21 files (full table in [stage-3](stage-3-pricing-and-settlement-math.md#sale-outlet-call-sites-34-guard-calls-21-files)). Shared `lotSettlementGuard` (`tools/settlement-guard.ts:100`) is used by `community.ts`, `registry-livestock-sales.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `market-channels.ts` and `logistics.ts`. | `source-verified` |
| Lot badge parity | `observe-views.ts` and `observe-views-slices.ts` compute `pledged = isCollateralPledged && !lienReleased` with `payoffReady`/`lienTool` from the same `lender.ts` helpers, so the badge cannot promise a sale the guard refuses. | `source-verified` |
| Covenant definitions | `covenantResults` (`lender.ts:509`) evaluates seven covenants against `COVENANT_THRESHOLDS` (500,000¢ working capital, 0.6 debt-to-NAV, 1.2 current ratio, 200,000¢ capex) plus the boolean markers `no_new_debt`, `insurance_maintained`, `no_collateral_sale_without_consent`. | `source-verified` |
| Covenant evaluation | `covenantInputsFromState` (`lender.ts:1116`) derives cash, ledger receivables/inventory/prepaid, debt + term loans + accrued interest, current assets/liabilities, ledger capex and the two covenant markers; `insuranceMaintained: cropPolicyActiveFor(state, cropId)` is the farm-level test at the Night check. | `source-verified` |
| Covenant enforcement | `checkLenderCovenants` (`lender.ts:1177`) runs from `covenantsNight`; `rolloverOperatingLine` reads the same breach set at day 275. | `source-verified` |
| Insurance-maintained | At the Night check the predicate is `cropPolicyActiveFor(state)` with no crop id; per-crop policy gating is only applied where a sale names a crop (documented in `lat.md/finance.md`). No collateral sale adds a per-crop insurance gate. | `source-verified` |
| Collateral-sale covenant writer | **Missing** — `COVENANT_COLLATERAL_SALE_MARKER` is defined (`covenant-markers.ts:31`) and read (`lender.ts:1165`, `finance.ts:459`) and cleared by `recordLienRelease` (`lender.ts:877`), but no code path ever calls `withCovenantMarker(..., COVENANT_COLLATERAL_SALE_MARKER)`. | `source-verified` |
| Disposal outlets | `dispose_residue_failed_lot`, `dispose_expired_finished_good`, market-channel forced-refusal disposal, postharvest intake and processing all guard; `dispose_contaminated_eggs` does not. | `source-verified` |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Every enumerated sale outlet refuses a pledged sale without release | Pass — 34 sites | `source-verified` |
| Refusal code is `SALE_REQUIRES_LIEN_RELEASE` with a next tool | Pass | `source-verified` |
| Covenant names/thresholds match published constants | Pass | `source-verified` |
| Insurance-maintained covenant evaluated at Night | Pass | `source-verified` |
| `no_collateral_sale_without_consent` can actually breach | **Fail — LIEN-07** (no live writer) | `source-verified` |
| All pledge-consuming disposal paths guard the lien | **Partial — LIEN-12** (`dispose_contaminated_eggs`) | `source-verified` |

## Findings in this stage

- **LIEN-07 (Medium)** — the `no_collateral_sale_without_consent` covenant can never fire because no producer writes `COVENANT_COLLATERAL_SALE_MARKER`. It is read by `covenantInputsFromState` and `borrow_operating_line`, so the gate looks live in readouts while always reporting clean.
- **LIEN-12 (Low)** — `disposeContaminatedEggs` (`engine/food-safety.ts:846`) removes an egg lot and posts a disposal cost without calling `lienSaleStatusForLot`; an egg lot that was receipted and pledged can be destroyed without a release.

