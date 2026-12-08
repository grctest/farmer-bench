# Vole vertebrate pressure - FarmBench entity audit

Audit of the single `vole` vertebrate pressure end to end: seeded seasonal curve,
economic threshold floor, the live `wildlifeFieldFactor` damage path, the controls
that suppress it, observation/alerts and the economics of control.

Fixed evidence setup: seed `42`, ruleset `realism_v1` (grid on, the only ruleset),
opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour
is **not re-probed** (no authorized dispatcher probe; no `bun test`).

## Verdict

**Overall: Partially functional -> Partially functional (re-confirmed in the enhancement pass).**

- **Technical support: Supported with defects.** The entity is registered, seeded,
  seasonal, gated by an economic floor, feeds the persisted crop-quality/yield path,
  is suppressed by a real control record, is observable through status/alerts/night
  complaints, persists across tick/phase/year, and is bounded by invariants. Two
  material defects remain in the observation/payback surface and one schema gap.
- **Economic result: Not established, and the source math is pessimistic about the
  gate's honesty.** No dispatcher probe was authorized, so no fixed-seed year was
  reconciled at runtime. Source-derived arithmetic shows the payback gate saturates
  its preventable-loss term at `MAX_WILDLIFE_DAMAGE_SHARE`, so it overstates the
  benefit relative to the per-tick quality loss the damage path actually applies.
  See `findings-and-fixes.md#WLD-VOLE-03`.

## Documents

- [stage-1-identity-and-profile.md](stage-1-identity-and-profile.md) - profile, constants, caps
- [stage-2-seeded-seasonal-pressure.md](stage-2-seeded-seasonal-pressure.md) - seeded curve and determinism
- [stage-3-economic-threshold-floor.md](stage-3-economic-threshold-floor.md) - threshold authority and gating
- [stage-4-live-damage-path.md](stage-4-live-damage-path.md) - factor to persisted yield
- [stage-5-control-installation.md](stage-5-control-installation.md) - cost, caps, habituation, suppression
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) - sightings, status, alerts
- [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) - rejections and recovery
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) - settlement, durability, repeatability
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with fixes and regression scenarios
- [verification.md](verification.md) - what was verified, what was not, queries and evidence classes

## Finding counts

Critical 0 - High 1 - Medium 2 - Low 6 (9 total).

Enhancement pass: 8 confirmed, 1 corrected (WLD-VOLE-03 scope extended to every species), 0
invalidated, 1 new (NEW-01). Enhanced total: Critical 0 - High 1 - Medium 2 - Low 7 (10 total).
No runtime probe was authorized; every disposition is source-verified.
