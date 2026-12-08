# Verification - collateral/lien/rating/solvency

## Fixed setup

- Seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed**.

## Verified in source

- `credit.ts#pledgedCollateralValueCents` (:835), `#applyCreditRatingEvent`
  (:511), `#applyOverdraftDistress` (:579), `#lenderStandingTermFactor` (:777),
  `#creditRatingFromApplications` (:457), `#creditDecision` (:259).
- `lender.ts#lienSaleGuard` (:815), `#hasWarehouseReceipt` (:161),
  `#deriveCollateralFunds` (:746), `#resolveCollateralValueCents` (:709),
  `#lenderStandingBand` (:1167), `#operatingLineLimit` (:378).
- `finance.ts#borrowOperatingLine` (:273); `finance-credit.ts` pledge/release/
  payoff/request_credit handlers.
- `finance/lending-night.ts#covenantsNight` (:162-207).

## Could not verify

- Runtime effect of a rating downgrade on a subsequent draw (source shows the
  draw path never reads the rating).
- Whether every sale alias calls `lienSaleGuard` (rg call-site list only).
- CLN-01: the current distress path is year-marked and once-only, so no
  compounding is visible in source; a runtime confirmation was not performed.

## Queries used (rg patterns)

- `export function (pledgedCollateralValueCents|applyCreditRatingEvent|applyOverdraftDistress|lenderStandingTermFactor)`
- `export function (lienSaleGuard|hasWarehouseReceipt|borrowingBaseCents|eligibleCollateralCents|recordCollateralPledge|recordLienRelease)`
- `deriveCollateralFunds|pledgedCollateralValueCents|pledgedCollateralHeadroomCents`
- `lienSaleGuard\(`, `applyCreditRatingEvent|applyOverdraftDistress`,
  `lenderStandingTermFactor|hasWarehouseReceipt\(`,
  `operatingLineLimit\(|lenderStandingBand|LENDER_BAND_TERMS`,
  `recordLoanDefaultConsequences|applyCreditRatingEvent`,
  `OVERDRAFT_DISTRESS|distress_fee`

## Evidence-class summary

- source-verified: all stage facts and findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: the prompt's resolved-item notes and the CLN-01 caveat were
  treated as historical and re-checked against current source.

## Enhancement pass

Re-read the whole report set, the prompt
`prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`, the named
`lat.md` finance/scoring design docs, and the synthesis
verification/conflict/overlooked/root-cause documents, then re-derived every
finding from current source.

### Re-verified (source-verified)

- `src/farmbench/engine/finance.ts:273-304` (`borrowOperatingLine`: headroom only,
  no rating), `:605-644` (term-loan service draw), `:271` lat ref.
- `src/farmbench/engine/lender.ts:308-350` (`borrowingBaseFromState`,
  `collateralAdvanceCents`), `:352-403` (`LENDER_BAND_TERMS`,
  `operatingLineLimit`), `:416-435` (`lenderLineLimitCents`,
  `lenderLineSpreadPts`), `:690-792` (payoff/release), `:807-867`
  (`lienSaleGuard`, `fishLienSaleGuard`, `pledgedSaleAllowed`), `:1163-1179`
  (`lenderStandingBand`).
- `src/farmbench/engine/credit.ts:440-550` (rating constants, helper, default
  consequences), `:579-649` (`applyOverdraftDistress`), `:652-669`
  (`creditProductAvailable`), `:777-780` (`lenderStandingTermFactor`),
  `:826-884` (`collateralValueKey`, `COLLATERAL_ADVANCE_PCT`,
  `pledgedCollateralValueCents`, `pledgedCollateralHeadroomCents`).
- `src/farmbench/tools/registry/finance.ts:325-431` (`borrow_operating_line`
  handler), `:1320-1364` (lender status readout, D->C coercion `:1342`).
- `src/farmbench/tools/registry/finance-credit.ts:640-690` (package filing and
  band-priced limit), `:790-857` (pledge handler).
- `src/farmbench/engine/finance/lending-night.ts:88-115` (interest and
  auto-draw), `:161-207` (`covenantsNight`).
- `src/farmbench/engine/finance/insurance-night.ts:268-377` (insurance
  settlement has no disaster offset - shared with the grazing report).

### Queries used

- `operatingLineLimit\(|lenderStandingBand\(` (call sites: finance.ts readout and
  finance-credit.ts package filing).
- `borrowOperatingLine\(|borrow_operating_line` (handler plus two engine/Night
  callers).
- `pledgedCollateralValueCents\(|pledgedCollateralHeadroomCents\(` (all current
  callers pass derived funds).
- `lenderLineLimitCents|borrowingBaseFromState` (persisted limit and base).
- `lienSaleGuard\(` (19 call sites, matching the stage-2 list).

### Could not re-verify

- Runtime draw behaviour after a downgrade, and whether every sale alias is
  guarded: runtime not re-probed; call-site coverage is grep-based.
- Distress compounding: source shows a year marker; runtime not re-probed.

### Evidence-class summary (enhancement)

| Class | Count of material claims |
| --- | --- |
| source-verified | all 5 findings (4 original + 1 new) and stage facts |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Dispositions: CLS-01 confirmed, CLS-02 confirmed, CLS-03 confirmed, CLS-04
confirmed, NEW-01 new.
