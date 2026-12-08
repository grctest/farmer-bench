# Seam audit: collateral -> lien -> rating -> solvency

Entity: a pledged asset that must block every sale, a default rating event that
changes borrowing capacity, and an overdraft distress path that decides
solvency.

- Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
  365 days.
- Runtime behaviour is **not re-probed**.
- Overall verdict: **Partially functional**.
- Technical support result: pledge value is asset-derived, the lien guard is
  called at every sale outlet found, and rating events persist. The rating
  does not tighten the operating-line band and is not consulted by the
  operating-line draw; pledged headroom is also discarded by the persisted
  line-limit check (NEW-01).
- Economic result: default consequences reach term-loan pricing and product
  eligibility, but a downgraded farm can still draw the full operating line.

## Enhancement pass

Re-verified against current source (no runtime probe): verdict unchanged
(Partially functional -> Partially functional). Counts: **4 confirmed, 0 corrected,
0 invalidated, 1 new**. See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Files

- [stage-1-pledge-authority.md](stage-1-pledge-authority.md)
- [stage-2-sale-gate.md](stage-2-sale-gate.md)
- [stage-3-rating-event.md](stage-3-rating-event.md)
- [stage-4-borrowing-base.md](stage-4-borrowing-base.md)
- [stage-5-solvency.md](stage-5-solvency.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding summary

| id | severity | title |
| --- | --- | --- |
| CLS-01 | Medium | Operating-line draw ignores credit rating |
| CLS-02 | Medium | `lenderStandingBand` treats C and D the same as B |
| CLS-03 | Low | Overdraft distress duplicates the rating authority inline |
| CLS-04 | Low | `pledgedCollateralValueCents` trusts raw funds when called without applications |
| NEW-01 | Medium | Persisted lender line limit discards pledged-collateral headroom |

No Critical finding: no cash mint was found in the distress or pledge postings.
