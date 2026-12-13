# Stage 6 — Interaction with the enterprise it serves

**Result: Functional for the water interaction.** A failed pump really stops stock water and refuses new irrigation orders; the power half does not exist in this model.

## Evidence matrix

| Candidate service | Reality | Source | Evidence |
| --- | --- | --- | --- |
| Stock water (settled) | `waterSystemStatus` zeroes supply on a failed pump; the herd Night tick uses it for sufficiency and mortality | `src/farmbench/engine/water-operations.ts:272-319`; `src/farmbench/engine/livestock-tick.ts:400-449` | source-verified |
| Stock-water actions | fill/care actions refuse on a failed system (except repair) | `src/farmbench/tools/livestock/registry-livestock.ts:2108-2145`; `tools/registry/animal-care.ts:383-410` | source-verified |
| Irrigation (order time) | failed pump/well refuses a new order with a specific code and repair tool | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| Irrigation (after binding) | notice only; completion still waters (H-03) | `src/farmbench/engine/infrastructure-assets.ts:2844-2882`; `water-rights.ts:1670-1830` | source-verified |
| Power | no pump reference in the power system; the pump is not an automation asset | `src/farmbench/engine/power-system.ts` (grep: no `pump`) | source-verified |
| Theft | `THEFT_UPLIFT_BY_ASSET` covers `fence` and `gate` only | `src/farmbench/engine/farm-security.ts:76-78` | source-verified |
| Housing / storage | `structureProvidesService` is called only for barn/shed; `failedStorageSpoilageFactor` only for linked bin/silo/cooler | `tools/registry/housing.ts:323`; `machinery-logistics.ts:1559`; `infrastructure-assets.ts:1205-1233`; `market-system.ts:642` | source-verified |
| Pasture | any failed kind blocks pasture assignment | `src/farmbench/engine/housing.ts:594-601` | source-verified |
| General field derate | includes pump, but is unread (M-02) | `src/farmbench/engine/infrastructure-service.ts:227-288` | source-verified |
| `manage_water_ops check_stock_water` | records trough freeze exposure only; it does not consult the pump | `src/farmbench/engine/water-operations.ts:550-...`; `tools/registry/water-operations.ts:171` | source-verified |

## Assessment

The water interaction is real and consequential: a failed pump changes persisted herd reserves (production, condition, mortality) and refuses new irrigation orders, and the observation/tools name the repair. The "power" interaction is absent by construction — pumps are not wired to grid/generator state, so a pump works during an outage and a failed pump is not a power consumer. That is a modeling gap against a real-world pump, but not a broken advertised promise. The after-binding irrigation gap is H-03.

## Note

The well/pump pairing documented on `pumpDependentOrdersGate` holds for irrigation order-time refusals (both kinds) but not for stock water (`waterSystemStatus` reads only pumps). For the farmstead system this is coherent; recorded, not ranked.
