# Stage 1 - Identity and state

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| State shape | Persisted field soil state | `readonly herbicideCarryover?: number` | `src/farmbench/engine/state/field-state.ts` (118) |
| Bounded | 0..1 | `assertFieldChemicalState` throws outside the band | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` (629-650) |
| Default | Opening value | `DEFAULT_HERBICIDE_CARRYOVER = 0` | `src/farmbench/engine/application-constraints.ts` (879) |
| Engine-derived | Written by engine paths only | Spray completion and decay; no tool accepts a carryover argument | `src/farmbench/engine/crop-operations.ts` (1158-1163); `src/farmbench/engine/agronomy.ts` (1465-1469) |
| Exposed | `get_field_status` | `herbicideCarryover: field.herbicideCarryover ?? null` | `src/farmbench/tools/registry/observability.ts` (975) |
| Threshold | Decision band published | Carryover alert at >= 0.4 with `get_crop_guide` as the enabling tool | `src/farmbench/engine/observe-alerts.ts` (2328-2342) |

## Trace

`herbicideCarryover` is an optional persisted number on the field. It is never caller-supplied: the spray completion path stamps it from the applied rate against the label maximum, and the agronomy tick decays it. The invariant validates the band every tick. The plant-back gate and the two yield paths read the same persisted value.

## Findings

None.
