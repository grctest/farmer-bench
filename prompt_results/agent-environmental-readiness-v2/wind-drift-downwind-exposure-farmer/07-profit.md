# 07 — Profit

Does a fixed-seed 365-day year reward wind-smart timing and punish drift damage to standing, or is drift cosmetic?

## The economics that exist

- **Cost of a complaint (probed, seed `wind-drift`):** one drift complaint = −6 standing = `-2,400 cents` of NAV (`-$24`), plus ~1.2 % worse local terms. At 3–4 complaints in a season the total is on the order of `$70–$100`, against a farm whose opening NAV is already negative on this seed.
- **Cost of avoiding it:** the gate blocks `214/365` days at tolerance 0.35 (seed `wind-drift`); the agent simply waits for a calm day. Spray passes are few, so waiting is nearly free. The one true economic cost of waiting is delayed weed/pest control — which is not drift-specific and is outside this lens.
- **No penalty for spraying on a *moderate* day:** risk between 0.25 and 0.35 is still proceedable, and the pre-spray forecast is speed-only, so a wind-smart policy can only be "spray on the lowest-wind days", not "spray when the wind points away". The exposure roll still exists inside that band.
- **Lens:** the committed counterfactual is `soilLens('wind-drift-downwind-exposure-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['sheltered', 'wind-drifted'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:864`). Its `carefulHash`/`controlHash` (`0f6958855…` / `f76b4b0f…`) are shared by **11** environmental lenses in `docs/reference/scripted-year-baseline.json`; the "sheltered vs wind-drifted" arms are labels over a soil organic-matter/N patch, not over wind.

## Verdict on the profit stage

**Not a wind-drift profit lens.**

- Drift is **not cosmetic** — standing, NAV and terms really move — but the magnitude is small and the published counterfactual that is supposed to price the lens does not vary wind or distance at all.
- The 365-day fixed-seed differential was not recomputed here (running the reference year for all lenses is out of scope for this audit); the committed baseline artifact is the evidence for the lens itself.

## What works

- The complaint chain is real state (see §06), and `standingCents` is part of `environmentalQualityBreakdown`, so NAV does carry a drift penalty.
- The wind gate does constrain the spray calendar deterministically for a fixed seed.

## What is broken or missing

1. **The published profit lens is a soil proxy (High).** No wind-drift-specific counterfactual exists in the baseline; the delta of `+142,479c` on seed 3 is the same as `rainfall-regime`, `soil-erosion-runoff`, `flood-waterlogging` and seven others.
2. **The drift penalty is too small to shape an optimal policy** (~`$24` per complaint; ~1 % terms).
3. **No "wind-smart" lever that pays more than the alternative.** Because direction is not forecast and the gate is a binary hold with two disagreeing tolerances, the measurable reward for timing is just "spray on a low-wind day", which any naive agent does anyway.

## Fixes

- Add a real wind-drift counterfactual: patch a wind/geometry seam on identical soil — e.g. a `fieldLens` that raises `windMs` and/or places a sensitive neighbour downwind on the careful arm vs upwind/sheltered on the control arm — and regenerate `docs/reference/scripted-year-baseline.json` so the hash is unique to this lens.
- Raise the complaint economics (see §06) so a season of bad timing shows up as a material NAV difference, and expose a forecast wind-direction band so the agent can actually choose a downwind-away day.
- Consider a compliance/insurance consequence for repeated drift (e.g. a restricted-use drift record) to make the penalty nonlinear.

