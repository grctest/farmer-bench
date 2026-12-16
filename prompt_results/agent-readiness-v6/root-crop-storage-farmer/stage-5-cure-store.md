# Stage 5 - Cure and store

Verdict: **Partially functional**.

Goal: optional `build_root_storage`, then `store_root_crop` with `handling_class=root`, curing/storability fields, weight-capacity conversion, structure creation/cost, and Night `advanceStoredCropQuality`. `manage_storage prep_bin` is a bushel-bin action, not root preparation.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `store_root_crop` (`src/farmbench/tools/registry/storage.ts:2784`), phase-gated | source-verified |
| Structure | requires an active root-storage structure (`activeStructure.id` used at `:3034`); may create one and reports `createdStructure` | source-verified |
| Capacity | cwt capacity compared with `rootOccupancyCwt`, `CAPACITY_EXCEEDED` with `enablingTool: 'build_root_storage'` (`:3000-3013`) | source-verified |
| Curing | catalog curing window default 14 days; `clampHoldDays` 10-30 refused with `INVALID_CLAMP_HOLD_DAYS` | source-verified |
| Clamp regime | `clampCondition` read from the caller (`:2832-2838`); `frostProtection: true` maps to `'protected'`; validated to the four values (`:2839`); persisted into `storageQuality` (`:3034,3063`) with **no charge** | source-verified |
| Paid protection | separate `manage_storage action=protect_clamp` (`storage.ts:2381`) charges `protectClampLot` (`:271-332`, +0.1 storability to 0.95 cap) | source-verified |
| Night decay | `advanceStoredCropQuality` (`crop-quality.ts:1264`) from `agronomy.ts:2196` - single shrink path; `market-system.ts:607` skips root units to avoid double shrink | source-verified |
| Clamp loss | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` scales monthly rot by condition (`crop-quality.ts:1483-1485`) | source-verified |
| Bin prep | `binPrepSpoilageMultiplier` applies to bushel bins, not root curing | source-verified |

## Gate Results

- Exposed/reachable/executed: pass - lot stored with structure and capacity checks.
- Effective: **partial** - a caller can choose the protected regime for free instead of buying it.
- Observable: pass - status publishes condition and hold.
- Settled/durable: pass - Night decay and shrink on one path.
- Repeatable: pass.

Finding: F24-01 (High).
