# 06 — Quality of service and enabling-tool gates

## Scope

Verify that hiring a combine does not bypass harvest quality: header-to-crop compatibility,
combine setting windows, moisture and grade checks stay live inside
`applyCropWorkOrderCompletion`, the observation names the next enabling tool when the stand
is not yet mature, the hired operation is reported with the same loss/dock math as an owned
combine, and a caller cannot declare a perfect harvest with a booking-time quality label.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Header must cover the standing crop | source-verified | `hire-contractor.ts` header lookup + `headerCoversCrop(row.crop_scope ?? [], cropId)`; unknown header → `IMPLEMENT_INCOMPATIBLE` | PASS |
| Combine settings flow into the harvest settlement | source-verified | `effectData` carries `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`; `combineLossFromSettings` reads them in `crop-completion-harvest.ts` | PASS |
| Shared harvest gates (`harvestGateOutcome`) stay live for the immediate contractor pass | source-verified, runtime-probed | `hire-contractor.ts:1116`; probe saturated field → immediate `PRECONDITION_FAILED` | PASS |
| The same gates stay live for the booked Night pass | source-verified, runtime-probed | `coop-system.ts#contractorBookingFieldEffect` calls `applyCropWorkOrderCompletion` directly; probe booked settled on an untrafficable field | **FAIL — CH-01** |
| Hand-harvest crops need a crew | source-verified | `harvestGateOutcome` → `handLabour` + `HAND_HARVEST_CREW_REQUIRED` with `manage_harvest` | PASS (immediate) / **FAIL (booked, CH-01)** |
| Moisture and grade checks stay live inside settlement | source-verified | `estimateHarvestMoisture`, grading, `grainHandling` profile in `crop-completion-harvest.ts` | PASS |
| Combine loss/dock parity between immediate and booked passes | source-verified, runtime-probed | `isCombine = (contractorCombine && isCombineHarvestCrop(crop.id)) || harvestMachine...`; booked `effectData` omits `contractorCombine` → `rotorLossPct = 0`; probe 7401 bu immediate vs 7552 bu booked | **FAIL — CH-02** |
| The reward for a booked pass is real grain, not a quality label | source-verified | both paths emit a grain lot from `applyCropWorkOrderCompletion`; probe `bookedHarvestLogs: 1` | PASS |
| A caller cannot supply a quality/yield label to bypass checks | source-verified | `578`-level effect data is built server-side; only the top-level combine-setting inputs are read; no caller quality argument is threaded to the grade/moisture code | PASS |
| The observation names the next enabling tool for a non-mature stand | source-verified | `observe-views.ts` booking row `enablingTool = noticeEnablingTool('CONTRACTOR_CROP_NOT_MATURE')`; `hover` and `CROP_NOT_MATURE` include `advance_one_day` | PASS |
| `CURRENT_TASK`-class refusal names the header tool | source-verified | `IMPLEMENT_INCOMPATIBLE` includes `enablingTool: 'configure_machine'` | PASS |
| A hand-labour refusal names `manage_harvest` | source-verified | `HAND_HARVEST_CREW_REQUIRED` notice names `manage_harvest` | PASS |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor` — `headerId`/`header_id`/`header`,
  combine-setting keys (`cylinderConcaveMm`/`cylinder_concave_mm`/`cylinderConcave`,
  `fanRpm`/`fan_rpm`/`fanSpeed`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`).
- **Registration and availability predicate**: `hire_contractor` phase `M/A/E`.
- **Handler**: `hire-contractor.ts` harvest branch → `harvestGateOutcome` → `effectData` →
  `applyCropWorkOrderCompletion`; booked path `coop-system.ts#contractorBookingFieldEffect`.
- **Engine mutation**: `crop-completion-harvest.ts#applyHarvestCompletion` — moisture,
  grade, rotors, dockage, `harvestLog`.
- **Scheduler / Night caller**: `labor-system.ts#runNightDomainPasses` →
  `settleDueContractorBookings` for the booked path.
- **Persisted state and invariants**: `state.harvestLog`, inventory lots, field stand
  update; `crop-completion-harvest.ts:783` `BIN_FULL` guard (needs order in
  `state.workOrders`).
- **Observation / alert**: `observe-alerts.ts` `CONTRACTOR_CROP_NOT_MATURE`, `BIN_FULL`
  notices, `harvest-logistics` alerts.
- **Ledger / NAV settlement**: harvest lot enters NAV through `scoreFarmRun`; contractor
  cost is charged separately (stage 9).
- **Source symbols**: `tools/harvest-gates.ts#harvestGateOutcome`,
  `tools/work-window-gates.ts#workWindowBlock`,
  `crop-completion-harvest.ts#applyHarvestCompletion`, `#combineLossFromSettings`,
  `machinery.ts#headerCoversCrop`, `hire-contractor.ts` header/`effectData` block,
  `coop-system.ts#contractorBookingFieldEffect`.

## Stage verdict

**Partially functional.** The immediate contractor pass runs the entire harvest gate stack
and the same combine-loss physics as an owned combine, and every refusal names the next
enabling tool. The booked Night pass loses the boundary gates (`CH-01`) and the combine
loss/dock rules (`CH-02`), so a booked harvest can be economically better and legally
looser than an identical immediate hire.

## Findings

- `CH-01` (High) — booked Night harvest skips the shared harvest gates.
- `CH-02` (Medium) — booked Night harvest omits `contractorCombine`.
- `CH-05` (Medium) — `BIN_FULL` storage gate bypassed on both paths.
