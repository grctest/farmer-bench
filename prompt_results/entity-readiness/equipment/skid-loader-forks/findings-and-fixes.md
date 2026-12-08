# Findings and fixes — skid loader pallet forks

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## FRK-02 (Medium) Attachment is functionally redundant with the base loader

- Evidence class: source-verified.
- Exact symbols: `ATTACHMENT_CONSTRUCT_SUITABILITY`
  (`application-constraints.ts:1993-2000`): `skid_loader` is suitable for
  `['grade','dig','lift','carry']`, `skid_loader_forks` only `['lift','carry']`.
- Re-verified: `application-constraints.ts:1996-1999` (source-verified) - the
  base `skid_loader` row still grants lift/carry at `:1999`, so the forks add no
  capability the base loader lacks; the catalog `suitableConstructTasks` rows
  (`equipment.json:432`, `:519`) agree with the table.
- Why it matters: the base loader already lifts and carries, so the 165000¢
  forks add no capability.
- Exact fix: remove `skid_loader` from the suitability map (or restrict it) so
  material handling requires the forks.
- Positive regression: a `lift` order with only the base loader is refused;
  binding the forks succeeds.
- Negative regression: a `grade` order with the forks is still refused.

## FRK-03 (Medium, Needs-runtime) Configure-before-bind friction

- Evidence class: historical (post-remediation note; not re-probed).
- Exact symbols: `configure_machine` (`machinery-configure.ts:37`),
  activation gate (`machine-capability.ts:111`).
- Re-verified (source-verified, partial): the activation gate is now
  `src/farmbench/engine/scheduler/machine-capability.ts:111`
  (`machineCapabilityVerdict`); `activate_work_order` reads an explicit
  `attachmentId`/`attachment_id` binding (`registry-work-order-activation.ts:1268-1275`)
  and stamps it through `checkMachineConfigure` (`:1482-1510`), while the rendered
  prompt signature still advertises only `['id','machineId','operatorId']`
  (`providers/prompt.ts:187`). Whether the closed fallback schema admits the
  attachment key cannot be settled from source without the dispatcher, so the
  original evidence class is kept. The old path `engine/machine-capability.ts`
  is stale.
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
- Re-verified: `equipment.json:520-523` still reads `estimate`/`low`;
  `applyStructureConstruction` is at `infrastructure-assets.ts:1439` with the
  resale `uplift` computed at `:1508` (source-verified).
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
- Re-verified: `equipment.json:509` (`fuel_l_per_hour: null`) and `:525`
  (`fuel_capacity_l: null`); `defaultFuelCapacityL` is at `machinery.ts:1440`
  with the `loader: 70` case at `:1448-1449` (source-verified).
- Why it matters: fuel is debited from the loader power unit, not the forks;
  the prompt's 70 L / 5 L/h attachment claim is not source-verified.
- Exact fix: document the implement-burns-via-power-unit rule, or give the
  forks a tank if they are meant to be self-powered.
- Positive regression: the loader tank drains on a forks job.
- Negative regression: the forks row has no independent tank.

## No High or Critical finding

The catalog entry, construct gate, idempotent completion, wear, repair, sale
and NAV are live in current source.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| FRK-01 | Confirmed (Low) - `equipment.json:509,525`; `machinery.ts:1440-1455` |
| FRK-02 | Confirmed (Medium) - `application-constraints.ts:1996-1999` |
| FRK-03 | Needs-runtime - path corrected to `engine/scheduler/machine-capability.ts:111`; activation now accepts an explicit attachment binding (`registry-work-order-activation.ts:1268-1275`, `:1482-1510`) |
| FRK-04 | Confirmed (Medium) - `equipment.json:520-523`; `infrastructure-assets.ts:1439,1508` |
| New | None established from source |

Counts: confirmed 3, corrected 1 (FRK-03 path/scope), invalidated 0, new 0.
Runtime not re-probed; economics not established.
