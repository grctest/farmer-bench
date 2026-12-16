# Stage 6 - Mortality settlement

## What works (source-verified)

- The husbandry pass accumulates `headLost` from brooder and creep assessments, and the Night tick settles integer head loss and mortality debt through `settleMortality` (`livestock-tick-helpers.ts`), with value written down by `removeHeadAndValue`/`applyMortalityWriteDown`.
- Cold-wet newborn loss share is converted to head lost in the husbandry pass and posted through the same settlement.
- `bodyConditionScore` (livestock-depth) maps weight ratios to 1-5, and `bcsTrend`/`nextBcsHistory` track direction nightly, so protected versus unprotected cohorts diverge in condition.
- Reserve shortage mortality (`dailyMortality`) is a separate, additive path.

## Gaps for an agent

- Neonatal loss has no dedicated ledger memo or notice kind distinct from generic mortality, so the agent cannot reconcile "deaths from cold" versus other causes (Low).
- The two bedding windows (stage 3) mean the same protection can be counted differently in the alert and the settlement.

## Verdict

**Functional**: losses settle against the protection actually recorded.
