# Findings and fixes — skid loader pallet forks

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## FRK-02 (Medium) Attachment is functionally redundant with the base loader

- Evidence class: source-verified.
- Exact symbols: `ATTACHMENT_CONSTRUCT_SUITABILITY`
  (`application-constraints.ts:1993-2000`): `skid_loader` is suitable for
  `['grade','dig','lift','carry']`, `skid_loader_forks` only `['lift','carry']`.
- Why it matters: the base loader already lifts and carries, so the 165000¢
  forks add no capability.
- Exact fix: remove `skid_loader` from the suitability map (or restrict it) so
  material handling requires the forks.
- Positive regression: a `lift` order with only the base loader is refused;
  binding the forks succeeds.
- Negative regression: a `grade` order with the forks is still refused.

## FRK-03 (Medium) Configure-before-bind friction

- Evidence class: historical (post-remediation note; not re-probed).
- Exact symbols: `configure_machine` (`machinery-configure.ts:37`),
  activation gate (`machine-capability.ts:111`).
- Why it matters: an order started before configuration is refused at
  activation, costing extra days.
- Exact fix: carry the intended attachment on `start_work_order` and
  auto-configure at activation, or refuse at start with a `configure_machine`
  next step.
- Positive regression: start-with-attachment then activate succeeds.
- Negative regression: activate without a configured attachment returns a
  specific code naming `configure_machine`.

## FRK-04 (Medium) Construction economics are not evidenced

- Evidence class: committed-artifact / arithmetic.
- Exact symbols: provenance `estimate/low` (`equipment.json:520-523`);
  `applyStructureConstruction` uplift (`infrastructure-assets.ts:1508`).
- Why it matters: nothing calibrated compares handling value with the 165000¢
  price, fuel and service.
- Exact fix: calibrate a per-sub-task construction value and add a fixed-seed
  benchmark.
- Positive regression: a seeded year with the forks shows positive net value.
- Negative regression: idle forks show negative net value.

## FRK-01 (Low) Attachment has no fuel tank of its own

- Evidence class: source-verified.
- Exact symbols: `equipment.json:509`, `:525`;
  `defaultFuelCapacityL` (`machinery.ts:1448`).
- Why it matters: fuel is debited from the loader power unit, not the forks;
  the prompt's 70 L / 5 L/h attachment claim is not source-verified.
- Exact fix: document the implement-burns-via-power-unit rule, or give the
  forks a tank if they are meant to be self-powered.
- Positive regression: the loader tank drains on a forks job.
- Negative regression: the forks row has no independent tank.

## No High or Critical finding

The catalog entry, construct gate, idempotent completion, wear, repair, sale
and NAV are live in current source.
