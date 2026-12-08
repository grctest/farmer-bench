# Tipping-bucket rain gauge (installed sensor) readiness audit

Entity: `rain_gauge` catalog row → one purchased, field-bound `SensorState` whose published 0.72
noise band should sharpen scouting and carry a NAV-safe residual.

**Overall verdict: Partially functional.**

- Technical support: **Partially functional.** Acquisition, field binding, honest published band,
  pest/weed/stand scouting reach and single NAV posting all work. The gauge is also aliased to the
  `soil_moisture` sensor kind, so it silently reduces irrigation-advice noise; expiry is not durable;
  multi-unit purchase stacks; and the advertised 80-acre coverage is unused.
- Economic result: **Not demonstrated.** 18,000¢ posts once, but NAV carries the gauge at a 0.5
  forced-liquidation haircut (`scoring.ts:811`), i.e. 9,000¢ immediately. Scouting-quality payoff is
  unmeasured; no committed artifact proves gauge profitability.

Fixed evidence setup: seed **42**, current ruleset, opening scenario **"standard diversified farm"**,
horizon **365 days**. Runtime behaviour is **not re-probed**.

Stage documents:

- [stage-01-catalog-identity-acquisition.md](stage-01-catalog-identity-acquisition.md)
- [stage-02-install-binding.md](stage-02-install-binding.md)
- [stage-03-honest-error-band.md](stage-03-honest-error-band.md)
- [stage-04-decision-reach.md](stage-04-decision-reach.md)
- [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 4 Medium · 2 Low**.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

Counts: confirmed 6 · corrected 0 · invalidated 0 · new 0 (RG-10..RG-15 re-derived from current
source). RG-11/RG-12/RG-14 share root causes with WST-13/WST-14/WST-15 and MT-02/MT-06/MT-04 - fix
once in the shared sensor owner.
