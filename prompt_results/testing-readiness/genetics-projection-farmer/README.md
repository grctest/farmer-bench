# Genetics-projection farmer

Index for the advisory-versus-authority test of herd-structure projections and mating selection.

## Overall verdict

**Fully functional** for the tested property (projections cannot mutate the herd), with one Medium advisory-correctness finding in mating selection.

`projectHerdStructure` and `survivorsAfterDays` are pure projections with no live tick caller; `selectMatings` only feeds a read-only tool; and the only code that changes head count is the canonical livestock tick. No projection path posts a birth, cull, replacement or death. The Medium finding is that `selectMatings` ignores the pair-specific inbreeding callback whenever a candidate carries an individual inbreeding value, so it can accept a closely-related pairing.

## Technical vs economic result

- Technical: advisory helpers are correctly separated from the settlement authority; no mutation from projection.
- Economic: because projections cannot enter state, an agent cannot mint inventory or NAV from them. The mating advisory may mis-rank inbreeding, which is a husbandry-quality issue, not a NAV exploit.

## Documents

- [stage-projection-advisory.md](stage-projection-advisory.md)
- [stage-mating-selection.md](stage-mating-selection.md)
- [stage-tick-authority.md](stage-tick-authority.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Enhancement pass

Verdict unchanged (Fully functional for the tested property, with one Medium finding). Re-verified against current source: GPF-1 confirmed at `livestock-genetics.ts:322-326` (the tool supplies `inbreedingForPair` at `registry-livestock-depth.ts:1000-1001`), with an improved fix because the proposed `Math.max(...) ?? ...` leaves the ancestor coefficient unreachable. GPF-2 was invalidated: `registry-livestock-depth.ts:970-972` publishes `replacementTargetForHerd` fields, not `ReplacementPressureView.projectedHead`, and `replacementPressureView` has no caller in `src/farmbench`. No new findings. Counts: confirmed 1, corrected 0, invalidated 1, new 0.
