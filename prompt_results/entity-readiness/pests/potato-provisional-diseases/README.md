# Potato PVY / blackleg (provisional) entity audit

Entity: `potato_pvy` and `potato_blackleg` provisional disease profiles in
`src/farmbench/engine/pests.ts#PEST_PROFILES` (host crop `potato`).

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behavior was **not re-probed**
(source-only audit; no harness, provider or `bun test` was run).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict:
**Partially functional -> Partially functional**)

**Enhancement pass:** 3 confirmed, 1 corrected, 0 invalidated, 0 new findings.
Every finding was re-derived from current source (`pests.ts`, `crop-zones.ts`,
`agronomy.ts`, `crop-completion-harvest.ts`, `field-work-resistance.ts`,
`info-economy.ts`); runtime was not re-probed (fixed setup would be seed 42,
current ruleset, "standard diversified farm", 365 days). The technical result
remains partial and the economic result remains not functional for these two
profiles.

- **Technical result:** the two profiles exist as distinct, typed, bounded
  entries and are exposed through the advisory scouting/forecast surface. There
  is no persisted pressure channel and no harvest settlement for either
  profile: potato settlement is owned by `potato_late_blight`.
- **Economic result:** **Not functional** for these profiles. The published
  3,800/3,200¢ per acre treatment costs are advisory constants only; no live
  path charges them from state, and no PVY/blackleg yield or grade loss is
  booked at any sale outlet.

## Files

- [stage-01-identity-and-pressure.md](stage-01-identity-and-pressure.md) - stages 1-2 (identity, pressure/infection model)
- [stage-02-advisory-vs-live.md](stage-02-advisory-vs-live.md) - stages 3-4 (advisory helpers, live settlement path)
- [stage-03-economics-and-loss.md](stage-03-economics-and-loss.md) - stages 5-6 (threshold/treatment, crop loss)
- [stage-04-resistance-and-biologicals.md](stage-04-resistance-and-biologicals.md) - stages 7-8 (resistance, beneficial/wildlife)
- [stage-05-observation-recovery-repeat.md](stage-05-observation-recovery-repeat.md) - stages 9-11 (observation, failure modes, profit/invariants)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
