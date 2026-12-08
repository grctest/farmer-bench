# Waterhemp entity audit

Entity: `waterhemp` weed profile in
`src/farmbench/engine/pests.ts#PEST_PROFILES` (host crops `corn`,
`corn_early`, `soybean`; 10/35 °C, 250 degree-days, 1,800¢/acre control,
0.85 efficacy, 0.3 max loss).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behavior was **not re-probed**
(source-only audit).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict:
**Partially functional -> Partially functional**)

**Enhancement pass:** 5 confirmed, 0 corrected, 0 invalidated, 0 new findings.
All five findings were re-derived from current source; runtime was not
re-probed (fixed setup: seed 42, current ruleset, "standard diversified farm",
365 days). One stage-document claim was corrected: no beneficial release can
target waterhemp.

- **Technical result:** waterhemp is a normal (non-provisional) weed profile.
  Weed pressure, seedbank, resistance, beneficial/wildlife suppression and the
  weed-tool ladder are live production paths. The species-specific loss share is
  weaker than advertised: it acts as a quality floor, and harvest pest-value
  settlement is skipped for a weed when disease pressure is zero.
- **Economic result:** the 1,800¢/acre control cost can be charged through the
  weed completion settlement, but the charge uses whatever profile was settled
  at Night, which may be a disease or insect profile rather than waterhemp.
  Entity profitability cannot be established from one seed and was not
  runtime-probed.

## Files

- [stage-01-identity-and-pressure.md](stage-01-identity-and-pressure.md) - stages 1-2
- [stage-02-advisory-vs-live.md](stage-02-advisory-vs-live.md) - stages 3-4
- [stage-03-economics-and-loss.md](stage-03-economics-and-loss.md) - stages 5-6
- [stage-04-resistance-and-biologicals.md](stage-04-resistance-and-biologicals.md) - stages 7-8
- [stage-05-observation-recovery-repeat.md](stage-05-observation-recovery-repeat.md) - stages 9-11
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
