# Gate 1 — Triggerable and reachable

**Gate verdict: PASS for spray, label, REI/PHI, drift, hygiene cleanout, rinsate,
storage, calibration, breakdown and repair; FAIL for boom spill, machine spill
and residue refusal at outlets.**

## Per-asset verdict

| Asset | Triggerable? | Path |
|---|---|---|
| `sprayer_pull_60ft` | Yes (opening fleet) | `configure_machine` attaches to a ≥75 hp tractor; `spray_field` creates the order ([[src/farmbench/tools/registry/field-work.ts]]); `manage_sprayer register` enables hygiene; `calibrate_equipment {kind:'sprayer'}`. |
| `sprayer_self_propelled` | Yes after acquisition | T3 qualification ([[src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor]]), 35-day catalog lead time, `transport_machine` capability. |

## Reachable consequence triggers (source-verified)

- Wrong rate / product / stage / window / wind / buffer / REI / PHI:
  [[src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer]],
  `checkApplicationLabel` in [[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]].
- Unclean changeover: `changeoverReason` gate in
  [[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]]; override
  via `uncleanOverride`, then the seeded contamination roll in
  [[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]].
- Drift / neighbour complaint:
  [[src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints]].
- Resistance: `resistanceStampAfterPass` / `crossFieldResistanceUplift`
  ([[src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass]]),
  consumed by [[src/farmbench/engine/crop-operations.ts]].
- Rinsate disposal, pollinator notice, pesticide storage, cleanout:
  `manage_sprayer` actions in
  [[src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries]].
- Calibration: `calibrate_equipment`, then `applyCalibrationConsequences` and
  `regimeFuelUplift` in machinery-system.
- Breakdown / fire / repair / sale: shared machinery paths.

## Not reachable

- **Boom spill:** `recordBoomSpill`, `containBoomSpill` and `boomSpillContained`
  ([[src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill]]) have no callers;
  `manage_sprayer` exposes no boom-spill action.
- **Machine spill:** no caller of [[src/farmbench/engine/machinery.ts#recordMachineSpill]].
- **Residue refusal:** [[src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal]]
  is defined but no sale/donation/feed/collateral outlet calls it.

## Evidence

Source-verified. Runtime-probed: none.
