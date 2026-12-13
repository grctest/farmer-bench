# Yield monitor (`yield_monitor`) readiness audit

Entity: the `yield_monitor` row in `SENSOR_CATALOG` becomes one purchased, field-bound monitor whose
published 0.6 noise band should sharpen per-pass yield observations and strip-trial reads without
leaking hidden yield truth or minting value.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional.** Acquisition, real-field binding, duplicate guard,
  NAV-safe residual and strip-trial precision are live and source-verified. However, no per-pass
  yield observation exists anywhere: harvest code never reads sensors, so the monitor's only live
  reach is the generic `field_sensor` kind used by scouting and strip-trial plot noise. The
  moisture-focus authority disagreement, the quantity bypass, the lifetime capacity cap and the
  bundled-catalog price/scope divergence also apply.
- Economic result: **Not demonstrated.** 42,000¢ posts once and NAV carries the monitor at cost
  (book-neutral), but the forced-liquidation basis halves it (`FORCED_LIQUIDATION_HAIRCUTS.sensors =
  0.5`, `scoring.ts:1097`), a −21,000¢ forced-NAV hit, and the precision payoff is unmeasured.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario
(`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is
**not re-probed**; every claim is source-verified unless labelled otherwise.

Stage documents:

- [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md)
- [stage-02-install-binding.md](stage-02-install-binding.md)
- [stage-03-honest-observation.md](stage-03-honest-observation.md)
- [stage-04-decision-reach.md](stage-04-decision-reach.md)
- [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 1 High · 4 Medium · 5 Low** (YM-01..YM-10).
