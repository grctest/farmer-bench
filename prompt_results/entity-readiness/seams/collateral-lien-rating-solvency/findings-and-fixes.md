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
- Positive regression: a pledged, unreleased asset is counted.
- Negative regression: a `collateral_value:` key with no pledge marker counts
  zero.
