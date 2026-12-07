# Findings and fixes — skid loader bucket

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## SLB-02 (Medium) Attachment is functionally redundant with the base loader

- Evidence class: source-verified.
- Exact symbols: `ATTACHMENT_CONSTRUCT_SUITABILITY`
  (`application-constraints.ts:1993-2000`), where `skid_loader` is suitable
  for `['grade','dig','lift','carry']` and `skid_loader_bucket` for
  `['dig','lift','carry']`.
- Why it matters: the base loader can perform every construct sub-task the
  bucket can, so the 150000¢ attachment cannot be shown to add capability.
  Attachments are distinct rows but not economically distinct.
- Exact fix: remove `skid_loader` from the suitability map (or restrict it to a
  basic subset) so a construct order requires a configured attachment.
- Positive regression: a `dig` order with only `skid_loader` bound is refused
  with `WRONG_ATTACHMENT`; binding the bucket succeeds.
- Negative regression: a `grade` order with the bucket is still refused, and a
  `dig` order with the bucket still succeeds.

## SLB-03 (Medium) Configure-before-bind friction

- Evidence class: historical (from the post-remediation notes; not re-probed).
- Exact symbols: `configure_machine` (`machinery-configure.ts:37`) and the
  activation gate (`machine-capability.ts:111`).
- Why it matters: an agent that starts a construct order before configuring
  the attachment is refused at activation; the round trip costs extra days.
- Exact fix: allow `start_work_order` to carry the intended attachment and
  auto-configure at activation, or refuse at start with an explicit
  `configure_machine` next step.
- Positive regression: start-with-attachment then activate succeeds.
- Negative regression: activating without a configured attachment returns a
  specific code naming `configure_machine`.

## SLB-04 (Medium) Construction economics are not evidenced

- Evidence class: committed-artifact / arithmetic.
- Exact symbols: catalog provenance `estimate/low`
  (`equipment.json:462-465`); `applyStructureConstruction` uplift
  (`infrastructure-assets.ts:1508`).
- Why it matters: no calibrated construction value exists to compare against
  the 150000¢ price, fuel, switch time and service. Profitability is unknown.
- Exact fix: calibrate a per-sub-task construction value basis and add a
  fixed-seed benchmark scenario.
- Positive regression: a seeded year with the bucket shows positive net
  construction value.
- Negative regression: an idle bucket shows negative net value.

## SLB-01 (Low) Attachment has no fuel tank of its own

- Evidence class: source-verified.
- Exact symbols: `equipment.json:451` and `:467`
  (`fuel_l_per_hour: null`, `fuel_capacity_l: null`);
  `defaultFuelCapacityL` (`machinery.ts:1448`).
- Why it matters: fuel is debited from the loader power unit, not the
  attachment. The prompt's "5 L/h from the loader's 70 L tank debited against
  the correct machine" is true of the loader, not of the bucket row.
- Exact fix: document the implement-burns-via-power-unit rule in the entity
  doc, or give the bucket a tank if it is meant to be self-powered.
- Positive regression: the loader's tank decreases on a bucket job.
- Negative regression: the bucket row has no independent tank to drain.

## No High or Critical finding

The catalog entry, construct gate, idempotent completion, wear, repair, sale
and NAV are all live in current source.
