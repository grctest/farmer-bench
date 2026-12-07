# Gate 2 — Immediate and stateful

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]]`, `[[src/farmbench/engine/crop-haul.ts#recordedHaulDistanceKmBasis]]`, `[[src/farmbench/engine/machinery-system.ts#roadHaulBurnL]]` |
| Persisted state | source lot quantity reduced, received lot `L-<order.id>-ELEV`, order `chargedDistanceKm`, truck `fuelTankL`/condition |
| Observation | notices above |
| Evidence class | source-verified |

Assessment: passes. Receipt is single-shot (returns early if a receipt exists,
`crop-haul.ts:470-471`); partial delivery is recorded with a reduced-quantity
notice (`crop-haul.ts:494-508`); a blocked trailer bed leaves grain on farm and
posts no fee (`crop-haul.ts:509-538`).
