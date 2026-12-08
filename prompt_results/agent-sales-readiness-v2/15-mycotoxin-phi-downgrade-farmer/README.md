# 15 - Mycotoxin-phi-downgrade farmer

Audit of the contamination-to-price lens: do PHI breaches, wet holding / mould
risk and residue failures change grade, acceptance and cash?

## Verdict

**Partially functional -> Partially functional (unchanged).**

> **Enhancement pass:** re-verified against current source. Counts:
> confirmed 2, corrected 1, invalidated 1, new 1 (NEW-01 Medium: residue fine
> skipped when cash is short, no payable). Correction to the technical result
> above: a PHI breach **does** persist a `spray_label` violation
> (`crop-completion-harvest.ts:1632-1636`), so F15-1 is invalidated; zoned
> harvest is PHI-blocked rather than unpunished (F15-2 downgraded to Low).
> Runtime magnitudes remain not re-probed.

- **Technical result:** three real mechanisms exist and are wired to price.
  (1) A harvest inside a spray's pre-harvest interval forces the lot to
  `sample` grade (`src/farmbench/engine/crop-completion-harvest.ts:642-666`,
  `:1337`), and `sample` takes a 15% haircut at settlement
  (`src/farmbench/engine/market-sale-paths.ts:562`;
  `src/farmbench/engine/grade-discounts.ts:21`). (2) `mycotoxinRiskIndex` is live
  at sale and caps a suspect lot to `sample` (`src/farmbench/engine/drying.ts:918`,
  `:970`; `markets-tool-sell-spot.ts:571-603`). (3) Residue testing rejects
  livestock/finished-good sales and posts a 30,000-cent fine
  (`src/farmbench/engine/food-safety.ts:198`, `:178`;
  `tools/livestock/registry-livestock-sales.ts:689-739`). Weaknesses: the PHI
  breach itself is only a single grade step (no reservation/violation persisted),
  zoned harvest hardcodes `phiViolated = false`, and the mycotoxin readouts use
  different input contexts.
- **Economic result:** downgrade penalties are real money (15% for sample, plus
  residue fines), not cosmetic. The exact seeded-year magnitude is not
  re-probed.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-phi-breach.md](stage-02-phi-breach.md)
- [stage-03-mycotoxin-risk.md](stage-03-mycotoxin-risk.md)
- [stage-04-grade-downgrade.md](stage-04-grade-downgrade.md)
- [stage-05-traceability.md](stage-05-traceability.md)
- [stage-06-residue-test.md](stage-06-residue-test.md)
- [stage-07-avoidance-payoff.md](stage-07-avoidance-payoff.md)
- [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 42, current ruleset, "standard diversified farm", 365 days, runtime
**not re-probed**.
