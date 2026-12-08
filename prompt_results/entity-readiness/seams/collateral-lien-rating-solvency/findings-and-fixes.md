# Findings - collateral/lien/rating/solvency

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365
days. Runtime not re-probed.

## CLS-01 - Operating-line draw ignores credit rating

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/finance.ts:273-289` (`borrowOperatingLine`);
  `src/farmbench/engine/lender.ts:378` (`operatingLineLimit`)
- Why it matters: after a default rating event a farm can still draw to the
  full operating line plus pledged headroom. The prompt's requirement that "a
  downgrade cannot be ignored by a later draw" holds for `request_credit` but
  not for the operating-line outlet.
- Fix: read `creditRatingFromApplications(state.programsState?.applications ?? [])`
  in `borrowOperatingLine` (or pass the band into `operatingLineLimit`) and
  scale the allowed ceiling / rate by the rating, reusing `LENDER_BAND_TERMS`.
- Re-verified: `finance.ts:273-289` checks only `debt + amount` against
  `operatingLineCents + pledgedCollateralHeadroomCents(deriveCollateralFunds(state))`;
  no rating read (source-verified).
- Fix note: the draw handler does check a persisted line limit and blocks only
  *consent* for rating D (`tools/registry/finance.ts:350-354`, `:387-397`), so
  the fix must also cover the handler path and not only the engine helper.
  `LENDER_BAND_TERMS` is at `lender.ts:360-370`.
- Positive regression: B-rated farm draws within its limit.
- Negative regression: after a `defaulted_loan` event to C/D, a draw beyond the
  reduced ceiling is refused with a specific code and enabling tool.

## CLS-02 - `lenderStandingBand` treats C and D the same as B

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/engine/lender.ts:1167-1178`
- Why it matters: the band drives `operatingLineLimit` (`lender.ts:391-398`),
  but only breaches and package completeness move it; rating C or D still
  yields `STABLE` (limit 1.0, spread 0). A severe downgrade has no term effect
  on the operating line.
- Fix: map C to `WATCH` (or `RESTRICTED`) and D to `RESTRICTED`, or add a
  rating haircut to `LENDER_BAND_TERMS`.
- Re-verified: `lender.ts:1175-1178` returns `RESTRICTED` only for breaches,
  `WATCH` only for an incomplete package, then `STRONG` for A/B and `STABLE`
  for C/D; `LENDER_BAND_TERMS` gives WATCH and STABLE identical terms
  (`lender.ts:360-370`) (source-verified).
- Fix note: mapping C to `WATCH` alone changes no terms - `WATCH` is
  `{limitPct: 1, spreadPts: 0}`. Also remove the `rating === 'D' ? 'C' : rating`
  coercion in the `get_lender_status` readout (`tools/registry/finance.ts:1342`)
  or the readout will still hide D.
- Positive regression: A-rated farm keeps STRONG terms.
- Negative regression: D-rated farm gets the RESTRICTED limit and spread.

## CLS-03 - Overdraft distress duplicates the rating authority inline

- Severity: **Low**
- Evidence class: source-verified
- Location: `src/farmbench/engine/credit.ts:624-631`
- Why it matters: `applyOverdraftDistress` rewrites the `credit_rating:` marker
  itself instead of calling `applyCreditRatingEvent`, so a change to the rating
  policy can drift between the two paths.
- Fix: replace the inline marker construction with
  `applyCreditRatingEvent(state, 'overdraft')` and then append the fee marker.
- Re-verified: inline filter/append at `credit.ts:624-631`; the shared helper is
  `applyCreditRatingEvent` (`credit.ts:511-532`) (source-verified).
- Positive regression: an overdraft event produces the same rating as the shared
  helper.
- Negative regression: a second distress night in the same year changes neither
  the rating nor the fee again.

## CLS-04 - `pledgedCollateralValueCents` trusts raw funds when called without applications

- Severity: **Low**
- Evidence class: source-verified
- Location: `src/farmbench/engine/credit.ts:835-862` (`applications === undefined`
  branch at `:856`)
- Why it matters: with no applications argument the function sums every
  `collateral_value:` fund entry that is not released, without requiring an
  active pledge marker. Engine callers currently pass derived funds, but the
  default is not fail-closed against stale or caller-supplied fund keys.
- Fix: always require the applications list and intersect with the active
  `collateral_pledge:` markers (drop the `applications === undefined` shortcut).
- Re-verified: `credit.ts:856` (`applications === undefined || pledged.has(...)`);
  current callers pass `deriveCollateralFunds(state)` (`finance.ts:281-283`,
  `finance-credit.ts:814-821`) (source-verified).
- Positive regression: a pledged, unreleased asset is counted.
- Negative regression: a `collateral_value:` key with no pledge marker counts
  zero.

## New findings (enhancement pass)

## NEW-01 - Persisted lender line limit discards pledged-collateral headroom

- Severity: **Medium**
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/finance.ts:350-384` (`borrow_operating_line`);
  `src/farmbench/engine/lender.ts:378-403` (`operatingLineLimit`), `:416-424`
  (`lenderLineLimitCents`), `:308-310` (`borrowingBaseFromState`)
- Why it matters: the handler first rejects when `debt + amount > limitCents` (`:350-354`), and only afterwards checks `debt + amount <= operatingLineCents + collateralHeadroomCents` (`:366-384`). The persisted limit was produced by `operatingLineLimit(state.finance.operatingLineCents, borrowingBase, ...)`, which is `min(tierCap, borrowingBase) * bandPct` <= `operatingLineCents`. Once a package is filed, the first check always binds, so pledge headroom can never raise the draw ceiling - contrary to stage 4's "pledged collateral raises the operating-line ceiling at draw time".
- Exact fix: add the collateral headroom to the persisted-limit check (or check the persisted limit against `limitCents + headroom`), and include pledged collateral in `borrowingBaseFromState` if the filed limit is meant to be the single authority. Keep one ceiling, not two.
- Regression scenarios:
  - Positive: persisted limit 1,000,000 c, pledged collateral headroom 120,000 c -> a 1,050,000 c draw is allowed.
  - Negative: no pledge -> a 1,050,000 c draw returns `LOAN_LIMIT_EXCEEDED`.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
| --- | --- | --- | --- |
| CLS-01 | Medium | Confirmed | Medium |
| CLS-02 | Medium | Confirmed | Medium |
| CLS-03 | Low | Confirmed | Low |
| CLS-04 | Low | Confirmed | Low |
| NEW-01 | - | New | Medium |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 1 new.
