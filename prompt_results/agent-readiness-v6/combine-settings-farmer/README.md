# Combine-settings farmer audit (V32)

Persona: harvest-loss minimalist whose edge is machine tuning (concave, fan,
speed, header, rock avoidance). Scope: the harvest-execution tech tree over a
365-day season through the public tool surface.

## Fixed evidence setup

- seed: `42`
- rulesetId: current ruleset (repo default; not re-probed)
- opening scenario: `standard diversified farm`
- horizon: `365` days (four-phase clock)
- runtime: **not re-probed** (no dispatcher probe authorized; no bun test/check chain run)

## Verdict

**Overall: Partially functional.**

- Technical support: **Partially functional.** The harvest order path admits
  combine settings, revalidates them at activation and consumes them at
  settlement (source-verified). Rock-trap avoidance has no public tool that
  engages the trap, so that half of the tuning edge is not agent-reachable.
- Economic viability: **Not verifiable.** No fixed-seed 365-day run was probed;
  source arithmetic cannot prove persona profitability.

## Stage index

| Stage | Document | Summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Status/capacity/work-order reads exposed |
| 2 Machine readiness | [stage-2-machine-readiness.md](stage-2-machine-readiness.md) | Service/repair/shop/calibrate/refuel registered |
| 3 Settings | [stage-3-settings.md](stage-3-settings.md) | Settings admitted, bounded, consumed once |
| 4 Header and rocks | [stage-4-header-rocks.md](stage-4-header-rocks.md) | Header scoped; rock trap not settable |
| 5 Timing | [stage-5-timing.md](stage-5-timing.md) | Work windows/frost/moisture/skill |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Loss-adjusted lot, ledger, NAV |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Rewards/punishments; economics unproved |

Findings: [findings-and-fixes.md](findings-and-fixes.md).
Method and limits: [verification.md](verification.md).

## Counts

- Critical 0, High 1, Medium 1, Low 3.

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional**. Re-verified
counts: 4 confirmed / 1 corrected (L2 error-code line `:126` -> `:127`) /
0 invalidated / 0 new. Severity counts unchanged.
