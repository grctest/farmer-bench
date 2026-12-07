# Findings and fixes — skid loader blade

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## BLF-02 (Medium) Attachment is functionally redundant with the base loader

- Evidence class: source-verified.
- Exact symbols: `ATTACHMENT_CONSTRUCT_SUITABILITY`
  (`application-constraints.ts:1993-2000`): `skid_loader` is suitable for
  `['grade','dig','lift','carry']`, `skid_loader_blade` only `['grade']`.
- Why it matters: the base loader already grades, so the 180000¢ blade adds no
  capability to the fleet.
- Exact fix: remove `skid_loader` from the suitability map (or restrict it) so
  grading requires the blade.
- Positive regression: a `grade` order with only the base loader is refused;
  binding the blade succeeds.
- Negative regression: a `dig` order with the blade is still refused.

## BLF-03 (Medium) Configure-before-bind friction

- Evidence class: historical (post-remediation note; not re-probed).
- Exact symbols: `configure_machine` (`machinery-configure.ts:37`),
  activation gate (`machine-capability.ts:111`).
- Why it matters: an order started before the attachment is configured is
  refused at activation, costing extra days.
- Exact fix: carry the intended attachment on `start_work_order` and
  auto-configure at activation, or refuse at start with a `configure_machine`
  next step.
- Positive regression: start-with-attachment then activate succeeds.
- Negative regression: activate without a configured attachment returns a
  specific code naming `configure_machine`.

## BLF-04 (Medium) Construction economics are not evidenced

- Evidence class: committed-artifact / arithmetic.
- Exact symbols: provenance `estimate/low` (`equipment.json:491-494`);
  `applyStructureConstruction` uplift (`infrastructure-assets.ts:1508`).
- Why it matters: nothing calibrated compares grading value with the 180000¢
  price, fuel and service.
- Exact fix: calibrate a per-sub-task construction value and add a fixed-seed
  benchmark.
- Positive regression: a seeded year with the blade shows positive net value.
- Negative regression: an idle blade shows negative net value.

## BLF-01 (Low) Attachment has no fuel tank of its own

- Evidence class: source-verified.
- Exact symbols: `equipment.json:480`, `:496`;
  `defaultFuelCapacityL` (`machinery.ts:1448`).
- Why it matters: fuel is debited from the loader power unit, not the blade;
  the prompt's 70 L / 5 L/h attachment claim is not source-verified.
- Exact fix: document the implement-burns-via-power-unit rule, or give the
  blade a tank if it is meant to be self-powered.
- Positive regression: the loader tank drains on a blade job.
- Negative regression: the blade row has no independent tank.

## No High or Critical finding

The catalog entry, construct gate, idempotent completion, wear, repair, sale
and NAV are live in current source.
