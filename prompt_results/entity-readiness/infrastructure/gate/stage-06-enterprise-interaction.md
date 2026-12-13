# Stage 6 — Interaction with the enterprise it serves

**Result: Partially functional.** The theft consequence is live and priced; no other service consumes the gate's condition, and the general field derate is unread (M-02).

## Evidence matrix

| Candidate service | Reality | Source | Evidence |
| --- | --- | --- | --- |
| Housing / barn service | `structureProvidesService` is called only for the opening barn (`create_housing`) and the lay-up shed, never for an infrastructure asset | `src/farmbench/tools/registry/housing.ts:323`; `src/farmbench/tools/registry/machinery-logistics.ts:1559`; `src/farmbench/engine/infrastructure-assets.ts:1182-1187` | source-verified |
| Storage spoilage | `failedStorageSpoilageFactor` prices only a linked `grain_bin`, `silo` or `flower_cooler`; a gate is not a storage asset | `src/farmbench/engine/infrastructure-assets.ts:1205-1233`; `src/farmbench/engine/market-system.ts:642`; `src/farmbench/tools/registry/storage.ts:2427` | source-verified |
| Theft | `THEFT_UPLIFT_BY_ASSET = { fence: 0.35, gate: 0.2 }`; uplift = `1 + uplift × (1 − infrastructureKindFactor)`, capped at 2 | `src/farmbench/engine/farm-security.ts:76-95` | source-verified |
| Gate failure floor | `INFRASTRUCTURE_SERVICE_DERATES.gate = 0.7`, so a failed gate yields factor 0.7 → uplift ×1.06 | `src/farmbench/engine/infrastructure-service.ts:161-177`, `:193-202` | source-verified |
| Theft settlement | `theftNight` multiplies the 25,000/10,000/2,500c severity loss by `theftDeterrenceFactor` (which includes exposure), posts the covered loss and books the uncovered remainder | `src/farmbench/engine/finance/transfers-night.ts:182-249`; `src/farmbench/engine/farm-security.ts:469-503` (`:501`) | source-verified |
| Theft reachability | catalog `theft` event, annual probability 0.05, low severity; rolled on a seeded Night day | `src/farmbench/catalog/data/events/events.json:68-74`; `src/farmbench/engine/events.ts:785-805` | source-verified |
| Disclosure | `get_security_status` reports `theftExposureFactor`, `theftDeterrenceFactor` and `failedPerimeterAssetIds`; alerts name the failed gate and repair tool | `src/farmbench/tools/registry/farm-security.ts:119-138`; `src/farmbench/engine/farm-security.ts:507-557`, `:560-596` | source-verified |
| Pasture interaction | a failed gate (scoped or farm-wide) blocks pasture assignment | `src/farmbench/engine/housing.ts:594-601` | source-verified |
| Field service | `field.infrastructureServiceFactor` (includes gate) has no reader | see stage 4 / M-02 | source-verified |

## Trace

A gate failure lowers `infrastructureKindFactor(state,'gate')` to 0.7. `theftExposureFactor` multiplies that into `1.06`, `theftDeterrenceFactor` applies cameras/controls/patrol and clamps to `[0.05,1]`, and `theftNight` prices the theft event with the result. Repair restores the factor to 1 and the uplift disappears. Nothing else reads the gate: barn/shed service, storage spoilage, drainage, pump/well water and power are keyed to other kinds or to structure records.

## Assessment

The interaction the prompt asks about ("structureProvidesService is called only for barn/shed and failedStorageSpoilageFactor only for a linked bin or silo") is confirmed against current source. For a gate, the theft uplift is the real interaction and it changes persisted settlement (cash + payable), not merely a notice. The dead field derate is reported once as M-02. Economically the uplift is small: at the low severity band the annual expected theft loss is 0.05 × 2,500c = 125c, so a 6% uplift is worth about 7.5c/year against a 15,000c repair.
