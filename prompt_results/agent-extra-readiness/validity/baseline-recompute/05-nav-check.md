# Stage 5 - NAV check

## Is the recomputed NAV compared to the supplied NAV?

**Yes.** The same comparison at baselines.ts:266 covers `measured.navCents`
against `baseline.navCents`.

## Heuristic NAV

`recomputeHeuristicNavs` (baselines.ts:294-332):

- skips a seed not present in the supplied map (line 321-323) - it is simply not
  copied into `verifiedNav`, so the beatability check later reports "missing
  heuristic" for baselines on that seed;
- fails when the recompute is unavailable (`null` or non-finite);
- compares supplied vs measured with `HEURISTIC_NAV_TOLERANCE_CENTS = 1`
  (baselines.ts:104) and pushes a mismatch string beyond that;
- stores the **measured** value in `verifiedNav`, so the final beatability check
  uses recomputed NAV, not the supplied claim (line 330).

## Verdict

A favorable supplied NAV cannot pass: it must be within one cent of a rerun, and
the rerun's value is what is compared against the baseline. The one-cent
tolerance is a deliberate float-free integer allowance, not slack for
fabrication.
