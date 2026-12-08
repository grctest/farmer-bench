# 50 - The machine-age-condition farmer

## Entity
Agent that logs engine hours, repairs a used machine, rechecks full-condition
value and age depreciation, and sells it to see whether repair spend is
recovered in NAV.

## Overall verdict: **Fully functional**
- **Technical support: Fully functional.** Age, condition, hours and repair all
  reach NAV and sale quotes through live callers.
- **Economic result: Functional.** Repairs do compound NAV because the
  machinery bucket uses condition-scaled `resaleValueCents`, not purchase cost.
  Recovery is haircut-scaled (25% haircut plus hours/age wear), so a repair
  priced on the full basis is only partially recovered in holding NAV.

## Stage index
- [stage-1-2-orientation-age.md](stage-1-2-orientation-age.md) - orientation and age proxy
- [stage-3-4-depreciation-condition.md](stage-3-4-depreciation-condition.md) - depreciation and condition baseline
- [stage-5-6-repair-nav.md](stage-5-6-repair-nav.md) - repair effect and NAV aggregation
- [stage-7-8-sale-evidence.md](stage-7-8-sale-evidence.md) - sale settlement and evidence
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## key conclusion on the suspected seam
The prompt's suspected seam ("`collectRawSums` uses purchase cost, so repairs
never compound NAV") is **false** in current source: `scoring.ts:574-577` sums
`machine.resaleValueCents`, which `withRecomputedResale` rewrites on every
condition change (`machinery.ts:541-554`).

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days;
runtime **not re-probed**.

## Enhancement pass
Verdict unchanged: **Fully functional** -> **Fully functional**. Re-verified: 3 confirmed (AC-0 no-defect, AC-3, AC-4), 2 corrected (AC-1 scope: the `asOf` omission spans almost every condition write and NAV reads the stamped value rather than recomputing; AC-2 stale line numbers), 0 invalidated, 0 new. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
