# Stage 4 — Field blocking and work gating

**Result: Partially functional.** A failed pump refuses new irrigation orders and zeroes stock water, but a pump that fails after an order is bound does not stop that order (H-03), and the general field derate is unread (M-02).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Access block kinds | `DRAINAGE_ASSET_KINDS` exclude `pump`, so `infrastructureBlocksField`/`infrastructureFieldGate` never pause field work for a pump | `src/farmbench/engine/infrastructure-service.ts:180-185`; `infrastructure-assets.ts:1249-1259` | source-verified |
| Irrigation order gate | a failed `well` or `pump` (field-scoped or unscoped) refuses a freshly created irrigation order with `IRRIGATION_ASSET_FAILED`, the failed kinds/ids and `repair_infrastructure_asset` | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| Canonical irrigation tool | `irrigate_field` routes its created order through that gate | `src/farmbench/tools/registry/field-work.ts:466-505` | source-verified |
| Stock-water gate | `waterSystemStatus` sets `failed` when `infrastructureKindFactor(state,'pump') <= 0`, publishes `failedPumpAssetIds`, and zeroes `supplyL` | `src/farmbench/engine/water-operations.ts:250-319` (`:291-306`) | source-verified |
| Herd consequence | the Night tick refuses water sufficiency, posts `STOCK_WATER_PUMP_FAILED` with the ids and repair tool, and drives reserves/mortality | `src/farmbench/engine/livestock-tick.ts:400-449` | source-verified |
| Water actions | `manage_livestock water` and care `water` refuse when the water system is failed (except repair), naming `manage_water_ops` | `src/farmbench/tools/livestock/registry-livestock.ts:2108-2145`; `src/farmbench/tools/registry/animal-care.ts:383-410` | source-verified |
| Pasture | any failed kind, including pump, blocks pasture assignment with `PASTURE_ASSET_FAILED` | `src/farmbench/engine/housing.ts:594-601` | source-verified |
| Night exposure | `applyPumpDependentOrderExposure` only appends a `PUMP_DEPENDENT_ORDER_BLOCKED` notice for active/reserved irrigation orders; it pauses, cancels and mutates nothing | `src/farmbench/engine/infrastructure-assets.ts:2844-2882` | source-verified |
| Completion gate | `applyIrrigateCompletion` checks the burst-pipe gate and well capacity, but never the pump/well infrastructure asset | `src/farmbench/engine/water-rights.ts:1670-1830` | source-verified |
| General derate | `field.infrastructureServiceFactor` (includes pump) is written and never read | `src/farmbench/engine/infrastructure-service.ts:227-288`; grep over `src/` | source-verified |
| Clears on repair | all gates recompute from state; repair sets failed false and condition 100 | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |

## Finding H-03 (High) — the Night pump exposure is notice-only; a bound irrigation order still delivers water

The exposure helper's message says the order "is blocked by N failed pump(s)", but nothing blocks it: the order stays active/reserved and `applyIrrigateCompletion` applies water using the water right and well capacity without consulting the failed pump asset. An agent can dispatch irrigation before a pump fails and still receive the water, with only an inbox notice. Fix: have `applyIrrigateCompletion` consult `pumpDependentOrdersGate` and return without applying water (posting a durable notice), or pause/cancel the order in the scheduler when the pump fails; add a regression that a bound order applies no water after a pump failure.

## Finding M-02 (Medium)

The persisted `field.infrastructureServiceFactor` includes the pump but has no reader. Fix: consume it or remove it and correct `lat.md/land-water.md#Farm utilities`.

## Note

`waterSystemStatus` reads only the `pump` kind, not the paired `well`, even though `pumpDependentOrdersGate` documents them as one unit (`infrastructure-assets.ts:2701-2710`). For the farmstead stock-water system this is coherent (the yard pump serves the yard well structure), but the documented pairing is broader than the stock-water code. Recorded, not ranked.
