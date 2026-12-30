# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).**

Sclerotinia propagates through the shared host group
(`ROTATION_PATHOGEN_HOST_GROUPS`: sunflower, dry_bean, canola, sunflower_flowers,
cut_flowers) into `rotationPathogenPressure` → `refinedRotationQualityFactor`
and the rotation-interval inoculum record. Per-outlet refusal propagates the
same persisted moisture/grade truth through `settledLotPriceCents` at every
buyer. Two propagation paths are broken:

- **F4 (High)** — the shared host group does not feed the in-season
  `infectionPressure` inoculum (it counts only `record.cropId === stand.cropId`),
  and no harvest caller passes `sclerotiniaPressure` to the quality overlay, so
  a sunflower predecessor does not raise the dry-bean Sclerotinia grade in-season.
- **F1 (Critical)** — `binMixingSpoilageShare` (wet lot to neighbour spread)
  never fires because no dry-bean lot can be stored in a shared bin.

## Trace tuple

| Link | Evidence |
|---|---|
| Public tool/action & schema | `plant_field`, `harvest_field`, `spray_field`, `sell_spot`, `settle_elevator`. |
| Registration & availability predicate | `registry.ts#TOOL_REGISTRY`. |
| Handler | `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `markets-tool-sell-spot.ts#sellSpot`. |
| Engine mutation | `crop-zones.ts#cropWeatherStress` → `pests.ts#diseaseInfectionPressure`; `crop-quality.ts#refinedRotationQualityFactor`; `crop-completion-harvest.ts#sclerotiniaHarvestSettlement`; `market-system.ts` Night mixing share. |
| Scheduler / Night caller | `tick.ts#runTick` → agronomy + market; `carry-over.ts` writes the unharvested marker. |
| Persisted state | `field.cropStand.infectionPressure`, `field.fieldHistory` crop rows, `harvestReport.diseasePressure`, `lot.grade`, `lot.storageQuality.handlingClass`. |
| Observation / alert | `crop:head_rot` (fires when `infectionPressure >= 0.3`); protectant window alert (`crop:spray_window`). |
| Recovery action | `spray_field` in the flowering window (`CROP_SPRAY_WINDOWS.dry_bean`); 3-year rotation. |
| Buyer / disposal gate | `cropQualityRefusal`, `settledLotPriceCents` at each outlet. |
| Ledger / NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`. |
| Source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`, `#rotationPathogenPressure`, `#diseaseIntervalInoculum`, `#sclerotiniaTimingGrade`, `#refinedRotationQualityFactor`, `#settledLotPriceCents`; `pests.ts#diseaseInfectionPressure`, `#sclerotiniaDiseasePressure`; `storage-logistics.ts#binMixingSpoilageShare`. |
| Evidence class | source-verified (verified by reading `crop-zones.ts` inoculum filter) |

## Propagation paths

| Path | Status |
|---|---|
| Sunflower → dry bean rotation host group in `fieldHistory` | works — `refinedRotationQualityFactor` multiplies by `(1 − 0.08 × pressure)` |
| Sunflower → dry bean in-season `infectionPressure` inoculum | **broken (F4)** — `crop-zones.ts` filters `record.cropId === stand.cropId` |
| `sclerotiniaHarvestSettlement` reading rotation pressure | reads only `stand.infectionPressure` → does not see the host-group rotation |
| Refusal / sample grade propagates to every outlet | works — `settledLotPriceCents` calls `cropQualityRefusal` |
| Wet lot → bin neighbour shrink (`binMixingSpoilageShare`) | **blocked (F1)** — no shared bin is reachable |
| `unharvested_dry_bean` → next-year fitness | works — `unharvestedCarryoverFitnessFactor` scales by host group |
