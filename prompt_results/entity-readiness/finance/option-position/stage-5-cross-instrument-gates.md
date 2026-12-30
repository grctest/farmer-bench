# Stage 5 — Cross-instrument gates

**Scope.** Verify `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE`, covenant checks
(`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢), and insurance-maintained
requirements gate the instrument at every relevant sale or payment outlet.

**Outcome:** no option-specific gate is missing. Option positions are not pledge-eligible collateral
and option settlement is not a collateral sale, so `lienSaleGuard` is correctly not applicable;
covenant tests see the option position through NAV (and therefore inherit F-01).

## Evidence matrix

| Area | Source evidence | Applies to options? | Result | Evidence class |
|---|---|---|---|---|
| Lien sale guard | `lender.ts#lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, per-lot query `lienSaleStatusForLot`; consumers: `settlement-guard.ts`, structures, value-added, livestock, diversification | no — guard is lot/asset-id scoped | not applicable; no staleness | source-verified |
| Collateral eligibility | `resolveCollateralValueCents` + `pledge_collateral` handler (`finance-credit.ts`) accept a machine, structure or inventory lot (stored grain needs a warehouse receipt); unknown id → `UNKNOWN_COLLATERAL`; `INELIGIBLE_COLLATERAL` for unreceipted grain | option position is rejected as unknown collateral, so it can never carry a lien | cannot attach a lien → no bypass | source-verified |
| Covenant constants | `lender.ts#COVENANT_THRESHOLDS` = `{minWorkingCapitalCents: 500_000, maxDebtToNav: 0.6, minCurrentRatio: 1.2, capexCapCents: 200_000}`; `COVENANT_CHECK_DAY = 306`; `CURE_WINDOW_DAYS = 7` | farm-level | present; not option-specific | source-verified |
| Covenant evaluation | `lender.ts#checkLenderCovenants` / `#covenantRemedy` called from `lending-night.ts#covenantsNight` | uses `computeNav(next).total` | option mark is inside NAV (`openPositionMarkToMarketCents`) → a wrong mark distorts `debt_to_nav` (F-01) | source-verified |
| Insurance-maintained | `lender.ts` `insurance_maintained` uses `cropPolicyActiveFor(state)` (farm-level); per-crop policy only on a crop-named sale | no option payment names a crop | not applicable | source-verified |
| Sale outlets | spot/elevator/direct/livestock/donation/forced sale all consult the lot guard | option settlement is not a lot sale | no outlet gap | source-verified |
| Option settlement | `advanced-systems.ts#settle_option` and `financial-lifecycle.ts#advanceFinancialLifecycles` | no lien/covenant gate | correct: the exchange pays the contract, not a pledged asset | source-verified |

## Trace

- `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY` and `CURE_WINDOW_DAYS` live in
  `src/farmbench/engine/lender.ts` (lines 100–111). `covenantsNight` (the last finance pass) calls
  `checkLenderCovenants` against `computeNav(next).total`.
- `computeNav` (`scoring.ts#collectRawSums`) adds `openPositionMarkToMarketCents(state, state.clock)`
  into the `margin` bucket; that helper sums `optionMarkValueCents` for every open option
  (`market-system.ts`).
- `lienSaleGuard(applications, lotId)` and `SALE_REQUIRES_LIEN_RELEASE` are keyed by asset id.
  `pledge_collateral` resolves an id to a machine/structure/lot through
  `resolveCollateralValueCents`; an `OPT-…` id returns `null` → `UNKNOWN_COLLATERAL`, so an option
  position can never be pledged and can never need a lien release. Settlement therefore needs no
  lien gate.

## Findings relevant to this stage

- None specific to gating. The High mark defect (F-01) propagates into the `debt_to_nav` covenant
  test because option marks are part of NAV.

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **fully functional** for gating applicability (no missing outlet gate).
