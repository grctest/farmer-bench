# Rabbit vertebrate pressure - FarmBench entity audit

Audit of the single `rabbit` vertebrate pressure end to end: seeded seasonal curve,
economic threshold floor, the live `wildlifeFieldFactor` damage path, the controls
that suppress it, observation/alerts and the economics of control.

Fixed evidence setup: seed `42`, ruleset `realism_v1` (grid on, the only ruleset),
opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is
**not re-probed** (no authorized dispatcher probe; no `bun test`).

## Verdict

**Overall: Partially functional.**

- **Technical support: Supported with defects.** The entity is registered, seeded,
  seasonal within a hard 0-90 vulnerable window, gated by an economic floor, feeds the
  persisted crop-quality/yield path, is suppressed by a real control record, is
  observable through status/alerts/night complaints, persists across tick/phase/year,
  and is bounded by invariants. Material defects remain in the observation/payback
  surface, the required-argument schema, and the rabbit-only control economics.
- **Economic result: Not established, and source arithmetic shows the payback gate
  overstates benefit while the only rabbit control is short-lived.** No dispatcher
  probe was authorized, so no fixed-seed year was reconciled at runtime. The
  preventable-loss term saturates at `MAX_WILDLIFE_DAMAGE_SHARE`, and the sole
  rabbit-targeting control is a 30-day repellent with fast habituation against a
  90-day exposure window. See `findings-and-fixes.md#WLD-RABBIT-03` and
  `#WLD-RABBIT-08`.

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

Critical 0 - High 1 -> 2 - Medium 3 -> 3 - Low 5 (9 original, 10 after enhancement).

## Enhancement pass

Re-verified against current source (no runtime re-probe). Overall verdict: **Partially functional -> Partially functional** (unchanged). Technical support: Supported with defects (unchanged); economic result: Not established (unchanged).

Findings: 7 confirmed / 2 corrected / 0 invalidated / 1 new. WLD-RABBIT-01 re-graded Medium -> High to match the identical defect in the crow/deer/goose reports, and NEW-01 adds the 79-day band/window mismatch. See `findings-and-fixes.md#Enhancement pass summary` and the appended section in `verification.md`.
