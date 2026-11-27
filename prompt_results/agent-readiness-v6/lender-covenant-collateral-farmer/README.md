# Lender-covenant and collateral farmer — agent readiness v6 (current-source re-audit)

**Overall verdict: Partially functional** — technical support partial; persona economics **not verifiable** from source.

## Run context recorded for all evidence

No dispatcher run, `bun test`, check chain, CLI command, script, or live model provider was executed. No `seed`, `rulesetId`, or opening-scenario id was recorded because no probe was run; horizon is the nominal 365-day `standard` season. Claims are **source-verified**, **committed-artifact**, or **historical**; nothing is **runtime-probed**.

## Technical support (source-verified)

The lender loop is live. `get_lender_status`/`get_credit_status` read `engine/lender.ts#covenantInputsFromState`, `#covenantResults`, `#covenantRemedy`, `#lenderPackageStatus` and `#borrowingBaseFromState`; caller rating/product/amount are accepted only under `whatIf:true` and otherwise echoed in `ignoredArgs` (`tools/registry/finance.ts:936-989`). The Night check runs `checkLenderCovenants` via `finance/lending-night.ts#covenantsNight` (called by `finance-system.ts`), with fees/rate step-ups/defaults applied once. Collateral pledges resolve value through `resolveCollateralValueCents` (real machine/structure/lot) before `recordCollateralPledge`; `recordLienRelease` is wired in `finance-credit.ts:791`; `lienSaleGuard` covers markets, machinery, logistics, market-channels and other outlets. `rolloverOperatingLine`, `interestAccrualNight` and `settleDueCreditDisbursements` are called by the Night lending pass. `request_credit product=government_guaranteed` uses `guaranteePricingCents` (`finance-credit.ts:320`) and posts the guarantee fee once with a persisted marker, so the guarantee is a live credit mechanism, not a quote-only calculator. Support is partial because two advertised collateral classes are hardcoded to zero and pledge notice ids can collide after a release.

## Economic viability (not verifiable from source)

No fixed-seed persona run; the published reference is a **committed-artifact** for the scripted driver only. Credit availability, waiver fees and NAV effects are source mechanisms, not measured returns.

## Severity counts

Critical 0 · High 0 · Medium 3 · Low 1

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (technical) |
| 2 | Covenant tests | [stage-2-covenant-tests.md](stage-2-covenant-tests.md) | Fully functional (technical) |
| 3 | Collateral | [stage-3-collateral.md](stage-3-collateral.md) | Partially functional |
| 4 | Review windows | [stage-4-review-windows.md](stage-4-review-windows.md) | Fully functional (technical) |
| 5 | Guarantees | [stage-5-guarantees.md](stage-5-guarantees.md) | Fully functional (technical) |
| 6 | Distress interaction | [stage-6-distress-interaction.md](stage-6-distress-interaction.md) | Fully functional (technical) |
| 7 | Credit access | [stage-7-credit-access.md](stage-7-credit-access.md) | Not verifiable |

## Top open issues

- **M-43-1:** `eligibleCollateralFromState` (`lender.ts:141-169`) hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0`, so two advertised collateral classes never enter the borrowing base.
- **M-43-2:** the pledge notice id uses `applications.length` (`finance-credit.ts:721`), which shrinks on lien release, allowing an id collision on a pledge→release→re-pledge day.
- **M-43-3:** `whatIf` isolation is correct for `get_credit_status`, but `get_lender_status` guarantee previews are advisory only and do not show the posted fee in the same response.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
