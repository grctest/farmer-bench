# Findings and fixes - grain trucks and hauling

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-05-01 - Medium - Payload and axle limits always convert bushels at 56 lb, ignoring crop test weight

- File/symbol: `src/farmbench/engine/crop-haul.ts#haulLoadGate`
  (`DEFAULT_BUSHEL_WEIGHT_LB` from `elevator.ts`, lines ~410-440).
- Caller chain: `haul_load` -> `haulLoadGate(machine, bushels, day, equipment)`.
- Before/after: 60 lb/bu winter wheat is loaded to the same bushel cap as
  56 lb/bu corn, so the physical load and per-axle figure are underestimated by
  7.1% (oats at 32 lb/bu are overestimated by 75%). The catalog publishes
  `core/units.ts#BUSHEL_WEIGHT_POUNDS` per crop but it is not used here.
- Ledger/NAV: no cash defect; a compliance/safety gate is weaker than its label.
- Fix: pass the lot's crop id and use its published bushel weight in the
  payload, GVW and axle conversions.
- Regressions:
  - Negative: haul 60 lb/bu wheat at the corn bushel cap -> expect
    `PAYLOAD_EXCEEDED`/`SPRING_FROST_AXLE_LIMIT`.
  - Positive: haul the same bushels of corn -> accepted.

### F-05-02 - Low - GVW gate compares the grain load, not gross vehicle weight

- File/symbol: `src/farmbench/engine/crop-haul.ts#haulLoadGate`
  (`loadLb > MACHINERY_LIMITS.grossVehicleWeightLb`).
- Before/after: the truck's tare is not modelled; the check is effectively a
  second payload cap at 80,000 lb of grain.
- Fix: rename to a load limit or add a published tare weight to the check.
- Regressions: Negative: load + tare above 80,000 lb -> refusal. Positive: a
  legal load passes.
