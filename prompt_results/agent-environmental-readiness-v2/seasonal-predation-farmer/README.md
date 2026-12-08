# Seasonal-predation farmer — environmental readiness audit

Narrow-lens audit of FarmBench agentic readiness for a predation-management operator: an AI agent playing a full 365-day season through the public tool surface, reading the calendar and seasonal predator bands, guarding against fox raids and wildlife introductions, keeping barn hygiene and night shelter in place, and tracking disease-driven losses. Breeding/genetics, ration and marketing are out of scope.

Fixed-seed persona (`--seed 1`), public tools only, no live model provider.

## Verdict

**Pass with caveats -> Pass with caveats.** Seasonal predation is live and consequential: `predationRisk` is a seeded, seasonal, control- and hygiene-adjusted probability that feeds a real nightly kill/injury pass with movement records, the `manage_predation` tool exposes risk, controls, guardians, disposal and paid hygiene rounds, and the `fox_raid` event flag is wired into nightly poultry losses. The gaps are that the agent sees two divergent risk projections (a modelled nightly risk and a past-event band), realised losses are recorded but not attributed in observation, the Night predation pass is owned by the labor system rather than the herd system, and the event cap lets a large herd become effectively immune after 24 events.

Enhancement pass: the observation risk band was re-verified as fixed (it now uses the modelled nightly risk); the residual past-event band is only in `manage_livestock` herd status. Dispositions: 4 confirmed, 1 corrected, 0 invalidated, 4 new (see findings-and-fixes.md). Runtime was not re-probed.

## Index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-seasonal-risk.md](stage-2-seasonal-risk.md)
- [stage-3-introductions.md](stage-3-introductions.md)
- [stage-4-housing-hygiene.md](stage-4-housing-hygiene.md)
- [stage-5-nightly-losses.md](stage-5-nightly-losses.md)
- [stage-6-observation.md](stage-6-observation.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 7 |
