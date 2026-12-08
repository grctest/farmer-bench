# Findings and fixes -- compaction-and-trafficability farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed. Counts: 0 Critical, 0 High, 2 Medium, 1 Low.

---

## CT-01 (Medium) -- No single shared trafficability gate

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-order-planting.ts` (`:797`-`:806`),
  `src/farmbench/tools/registry-work-order-harvest.ts` (`:302`, `:689`),
  `src/farmbench/engine/scheduler/index.ts` (`:613`, `:893`),
  `src/farmbench/engine/agronomy.ts` (`:1412`-`:1416`, `:1506`).
- Why: `plant_field` requires **both** cached `field.trafficable` and live
  `soilTrafficabilityReason(field.soil)` to be trafficable, while `harvest_field` and the
  scheduler check only the cached `field.trafficable`. The cached value is (re)written by the
  agronomy Night pass, which also credits tile-reopen, flood and `trafficOverride`. Within a
  day the two views can disagree: a tiled field that agronomy marks trafficable can be
  refused at planting because raw soil is still saturated, and a field that floods after the
  Night pass can still be harvested. The observation and the scheduler can also diverge from
  the planting gate.
- Exact fix: extract one `sharedTrafficabilityGate(state, field, order)` that computes
  live soil reason + tile-reopen + flood and use it in plant, harvest, spray and the
  scheduler; keep `trafficOverride` explicit inside it.
- Regression scenario (positive): a tiled saturated field that agronomy reopened is plantable and harvestable on the same day.
- Regression scenario (negative): a flooded field is refused by every operation, with the same reason code.
- Re-verified: plant gate `registry-work-order-planting.ts:797-807` (cached + live
  soil), harvest gates `registry-work-order-harvest.ts:302-304` and `:689-691`
  (cached only), scheduler reads `scheduler/index.ts:613-618`, `:893`,
  `:1156`, `:1626`, `:1706`, cached writer `agronomy.ts:1412-1416`, `:1506`
  (source-verified). Spray also only sees the cached value through
  `closedWindowBlock` (`tools/registry/field-work.ts:170-202`), so the fix's
  "plant, harvest, spray and scheduler" scope is correct.

---

## CT-02 (Medium) -- `trafficOverride` has no capability or variance prerequisite

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-work-order-planting.ts` (`:588`),
  `src/farmbench/tools/registry-work-order-harvest.ts` (`:241`),
  `src/farmbench/engine/machinery.ts` (`:214`, `:236`).
- Why: `trafficOverride: true` is a plain boolean that bypasses the trafficability gate. The
  only consequence is extra wear/fuel (`FORCED_WORK_WEAR_MULTIPLIER`, `FORCED_WORK_FUEL_UPLIFT`);
  there is no check that the machine can work mud (tracks, flotation tyres), no driver-skill
  requirement, and no cap on how often it is used. An agent can force any pass on
  saturated ground and only pay a bounded percentage.
- Exact fix: require a machine capability (e.g. `lowGroundPressure`/tracks) or a
  configured flotation option to set `trafficOverride`, and record the override in field
  history for audit; otherwise refuse with `enablingTool: configure_machine`.
- Regression scenario (positive): an equipped low-ground-pressure machine can override with the disclosed uplift.
- Regression scenario (negative): a standard machine setting `trafficOverride` is refused.
- Re-verified: `trafficOverride` is a plain caller boolean at
  `registry-work-order-planting.ts:588` and `registry-work-order-harvest.ts:241`;
  its only priced consequence is
  `FORCED_WORK_WEAR_MULTIPLIER = 1.5` (`machinery.ts:187`, applied `:214`) and
  `FORCED_WORK_FUEL_UPLIFT = 0.1` (`:189`, applied `:236`). No capability, skill
  or frequency cap exists (source-verified).

---

## CT-03 (Low) -- Work-window dispatch defaults a missing field to trafficable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/index.ts#workWindowGateForDispatch` (`:613`).
- Why: `field?.trafficable ?? true` treats an unresolved field as trafficable. For an order
  whose field cannot be looked up, the work-window gate is permissive rather than failing
  closed, which could let a bogus order through the weather gate (other checks may still
  refuse it).
- Exact fix: default to `false` (fail closed) when the field is missing, or skip dispatch and
  emit a specific `UNKNOWN_FIELD` notice.
- Regression scenario (positive): a normal field keeps its cached trafficability.
- Regression scenario (negative): an order referencing an unknown field is not dispatched.
- Re-verified: `const trafficable = (field?.trafficable ?? true) || trafficOverrideFor(order)`
  at `scheduler/index.ts:613` (source-verified). ID note: this open CT-03 is a
  different issue from the prior-audit CT-03 (tile-drainage Night caller) that
  stage 3 and verification.md record as resolved; the reused ID is confusing and
  should be renumbered in a future pass.

## Enhancement pass summary

| Finding | Disposition | Fix assessment |
| --- | --- | --- |
| CT-01 | Confirmed (Medium) | Valid as written; spray scope verified |
| CT-02 | Confirmed (Medium) | Valid as written |
| CT-03 | Confirmed (Low); distinct from the resolved prior-audit CT-03 | Valid as written |
| New findings | None | - |

Fix collision check: CT-01's shared gate and CT-02's override prerequisite touch
the same `trafficOverride` path; they compose (the shared gate should keep the
override explicit) but must land together, not independently.
