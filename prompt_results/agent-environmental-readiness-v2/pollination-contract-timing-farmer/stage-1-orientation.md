# Stage 1 — Orientation (pollination-contract timing)

**Intent.** See offer windows and crop bloom stages via `manage_bees offers`, `inspect_contracts` and `get_field_status` (`lat.md/livestock.md#Apiary`, `lat.md/crops.md#Crop development`).

**Source-verified.** `manageApiaryContracts` (`registry-apiary-contracts.ts:220`) handles `offers` (`:234-262`, returns derived `startDay/endDay`, `settlementRisk`, `requiredHives`, `acres`, `observationOnly`) and `inspect_contracts` (`:227-232`). `get_field_status` is registered (`tools/registry/observability.ts:435`) and publishes crop stand stage, `predictedFloweringDay` and pollination factor (`lat.md/crops.md#Crop development`; `observe-alerts.ts:2092-2102`). `ApiaryObservation` (`observe.ts:948`) carries `bloomOverlapDays` and `deliveryBasis` once a contract is accepted. `get_apiary_quality` reports live colonies via `apiaryQuality` (`foundation.ts:563`).

**Finding (Low).** `get_apiary_quality` does not publish `bloomOverlapDays`/`deliveryBasis`, so the agent must use `get_observation` to see whether a rental is actually delivering. **Fix:** include them in the quality row.

**Verdict:** all three read paths are registered and return live timing; no blocker.
