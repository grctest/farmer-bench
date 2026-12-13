# Stage 5: Interaction with the enterprise

Entities `crop protection SKUs`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Pest/weed pressure reaches stand | Agronomy prices pest pressure after reading the completed pass and the per-mode resistance (`src/farmbench/engine/agronomy.ts:500-530, 650-730`). | source-verified |
| Quality reaches yield | The daily quality product accumulates on the stand and `biologicalYield` applies it (`src/farmbench/engine/phenology.ts:740-752`; `src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Residues reach harvest | Withdrawal/PHI stamps gate harvest and sale (`src/farmbench/engine/food-safety.ts#residueTestOutcome`; `src/farmbench/engine/crop-operations.ts:1329-1364`). | source-verified |
| Dependent reads | Field status reads persisted residues, resistance and carryover, not caller labels (`src/farmbench/engine/observe-views.ts`; `src/farmbench/engine/observe-alerts.ts`). | source-verified |
| Herd state | No direct herd path from crop protection; no herd claim is made. | source-verified (N/A) |

## Trace

- Public tools: `spray_field`, `get_field_status`, `get_crop_protection_label`.
- Engine mutation: pest/weed pressure, resistance stamp, residue (`src/farmbench/engine/agronomy.ts`; `src/farmbench/engine/crop-operations.ts:209, 1329-1364`).
- Scheduler/Night caller: scheduler completion; agronomy pass.
- Persisted state: resistance factors, residues, plant-back stamps.
- Ledger/NAV: expense at completion.

## Findings

None at this stage.

## Stage verdict

**Pass.**
