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

Re-verified: `application-constraints.ts:1997` still gives the blade `['grade']` and `:1999` gives `skid_loader` all four; `machinery.ts:879` gates only when an attachment id is known, and activation falls back to the bound loader row (`machine-capability.ts:435`). (source-verified)

Collision note: same root cause as `skid-loader` SL-01 and `skid-loader-bucket` SLB-02. The shared fix (remove the `skid_loader` key) must be applied once and regression-tested against all three attachments; applied separately it would be reverted or duplicated.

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

Needs-runtime (mechanism now source-verified, day cost not): `machine-capability.ts:380-418` refuses only when the construct order stamps `requiredAttachmentId` or `attachmentKind`, returning `IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'`. Because the base loader passes the suitability gate without any attachment (BLF-02/SL-01), an order with no attachment requirement is not refused at all. The "costs extra days" part still needs a dispatcher probe; the original historical class is kept for it.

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

Needs-runtime: the catalog provenance remains `estimate/low` (`equipment.json:491-494`) and `applyStructureConstruction` still returns the resale uplift (`infrastructure-assets.ts:1508`), but source alone cannot price the blade's construction value. No fixed-seed run was executed, so economic viability stays not established rather than invalidated.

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

Re-verified: `equipment.json:480` (`fuel_l_per_hour: null`) and `:496` (`fuel_capacity_l: null`); `defaultFuelCapacityL` (`machinery.ts:1440-1455`) only supplies a tank when the catalog is silent for a bound machine, so the blade contributes none and fuel settles on the power unit. (source-verified)

## No High or Critical finding

The catalog entry, construct gate, idempotent completion, wear, repair, sale
and NAV are live in current source.

## Enhancement pass summary

| ID | Disposition | Evidence |
|----|-------------|----------|
| BLF-02 | Confirmed (Medium); same root cause as SL-01 | `application-constraints.ts:1997,1999`; `machine-capability.ts:435` |
| BLF-03 | Needs-runtime (mechanism source-verified) | `machine-capability.ts:380-418` |
| BLF-04 | Needs-runtime (economic) | `equipment.json:491-494`; `infrastructure-assets.ts:1508` |
| BLF-01 | Confirmed (Low) | `equipment.json:480,496`; `machinery.ts:1440-1455` |

No new blade-specific defect met the evidence standard. The BLF-02 fix collides with `skid-loader` SL-01 and `skid-loader-bucket` SLB-02 and must be applied once.
