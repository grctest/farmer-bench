# Stage 11 — Interaction with the crop and enterprise served

**Stage verdict: Partially functional** (the cut books grade, bunch lot, cut labour and field history through a live completion path; observation omits bloom-window dates, rain risk and per-cut labour hours — FC-OBS-FLOWER).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `applyCropWorkOrderCompletion` books the cut | source-verified | `crop-completion.ts#applyCropWorkOrderCompletion` (1738) routes `harvest_crop` to `applyHarvestCompletion`; `crop-completion-harvest.ts:637–646` routes flower ids to `applyFlowerHarvestCompletion` |
| Grade and stem-lot creation are real | source-verified | `applyFlowerHarvestCompletion` 1446–1571 builds `harvestQualityOverlay`, grade, `valueCentsPerUnit`, `harvestToInventory` lot `FL-<order.id>` with `FLOWER_HANDLING_CLASS`, bunch unit, storageQuality |
| Per-cut labour and cooler availability gate the cut | source-verified | `flowerCoolingGate` (1459) and `postFlowerCutLabour` (1497) before any lot mint; refusal returns a notice and leaves the stand intact |
| Field history / cut counter persist across cuts and year boundary | source-verified | `applyFlowerHarvestCompletion` 1613–1644 resets stand to `planted` for a non-final cut or writes history at final cut; `advanceFieldCrop` renews the cycle at day-365 night (1880–1895) |
| Cooler capacity and enterprise budget disclosed | source-verified | `flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`; `observe.ts:4358–4365` publishes it; `observe-alerts.ts#flowerCoolerAlerts` |
| Observation reports bloom window, rain risk, per-cut labour, next enabling tool | partially source-verified | `observe-views.ts:3395–3412` reports `flowerCutting {cutsThisYear, expectedCutsPerYear, gddToNextCut, enablingTool:'harvest_field'}`; bloom-window dates, rain risk and per-cut labour hours are not in that view (FC-OBS-FLOWER) |
| Grade effect survives `runTick` into sale settlement | source-verified | grade stored on `lot.grade`/`lot.storageQuality`; `markets.ts` flower unit map (308–309) and `sellSpotLot` unit gate price the persisted lot, not caller labels |

## Complete trace

- **Public tool/action and exact schema.** `harvest_field` (optionally zone-scoped) books the cut; `hold_flowers` enters the cooler; `sell_direct`/`sell_spot` settle bunches; `get_observation` exposes `flowerCutting`, `flowerEnterprise`, cooler and capacity views.
- **Registration and availability predicate.** `harvest_field` is phase M/A/E; flower-lot channels require an ornamental bunch lot; no hidden flower-only prerequisite beyond a planted flowering stand.
- **Handler → engine mutation.** `applyFlowerHarvestCompletion`: rechecks the cut window/cycle, computes quality/grade from persisted stand and weather, requires a serviceable cooler and a posted cut labour record, mints one graded bunch lot, resets or clears the stand, upserts one harvest summary, posts the owner labour cash line when no worker posted, appends the harvest log, and preserves worker seams from `postFlowerCutLabour.state`.
- **Scheduler/Night caller.** `runScheduler` calls `applyCropWorkOrderCompletion` on completion (index.ts:2689) inside a try/catch that converts an engine throw into `failCropSettlement`; Night flower enterprise delivers expiry/settlement notices and quality decay (`flower-quality.ts#advanceFlowerQuality`, `flower-enterprise.ts#advanceFlowerEnterpriseNight`).
- **Persisted state and invariants.** `field.cropStand.flowerCutting`, `inventory` lot, `harvestSummaries`, `ledger`, `extendedSystems.flowerCutLabour.postings`, `state.harvestLog`; `assertStateInvariants` validates cut counters (invariants.ts:1141–1147) and runs post-invoke.
- **Observation/alert.** Bloom readiness/GDD and enabling tool are shown; cooler outages emit `COOLING_REQUIRED`, labour refusals emit their specific code; full observation detail gap is FC-OBS-FLOWER.
- **Ledger/NAV settlement.** Bunch lot `valueCents` enters inventory NAV; bunch sales post cash/crop-sales once through the florist channel; the cost stack (labour, cooler, packing, cull) is aggregated by `flowerEnterpriseBudget`.
- **Exact source symbols.** `crop-completion.ts#applyFlowerHarvestCompletion`, `#applyCropWorkOrderCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `flower-contract.ts#flowerHarvestReady`; `flower-quality.ts#flowerHarvestGrade`, `#advanceFlowerQuality`; `labor.ts#postFlowerCutLabour`; `infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`; `observe-views.ts` flowerCutting view; `observe.ts:4358–4365`; `flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`.

## Finding in this stage

- **FC-OBS-FLOWER** (Low): the flower-cut observation omits catalog cut-window dates, rain risk and per-cut labour hours even though the engine derives all three. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
