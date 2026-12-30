# 10 — Crop and enterprise interaction

## Scope

Verify that mulching/cover termination moves real cover state, biomass N, residue and the
mulch-bonus fields; that `buildObservation` reports the before/after N and residue; and that
a termination on the wrong field, before biomass accrual, or after the planting window is
consequential or refused.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| `terminate_cover` completion moves cover state | Pass | source-verified | `applyFieldOperationCompletion` → `applyCoverTermination` (`engine/crop-operations.ts:1496–1571`); stand removed, N added, residue added, history stamped |
| Cover-mix biomass N credit is real | Pass | source-verified | `cover_mix` catalog `nitrogen_credit_lb_ac: 38`; credit = 38 × 1.12085 × `biomassFraction` (`crop-operations.ts:1527–1536`); biomass clamped by full-biomass ceiling |
| Residue returned | Pass | source-verified | `residueKgHa += biomassKgHa × 0.6` (`crop-operations.ts:1560–1563`) |
| Cash service credit posts once per field-year | Pass | source-verified | 5,000 c/ac `soil_service_credit_cents_ac`; balanced `cash`/`other_income` post keyed by `serviceCreditPostedYearIndex` (`crop-operations.ts:1572–1615`) |
| `terminateIntercrop` moves companion state and N/residue | Pass | source-verified | `engine/intercropping.ts#terminateIntercrop` 424–472 (N credit by profile, residue += biomass×0.6, marks terminated); tool `terminate_intercrop` at order 153 |
| Intercrop termination requires age ≥ 30 days | Pass | source-verified | `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` (`intercropping.ts:88`, checked in `terminateIntercrop` 438–444) |
| Mulch-before-till +2.5% establishment leg | Pass | source-verified | `applyCropWorkOrderCompletion` computes `mulchBeforeTill` from `lastMulchYearIndex/Day` vs `lastTillageYearIndex/Day` (`crop-completion.ts:984–1010`); `MULCH_BONUS_LEG = 0.025` (`yield.ts:503`) |
| `mulch` completion reduces residue and stamps mulch date | Pass | source-verified | `crop-operations.ts:2150–2205` (`residueKgHa * factor`, `lastMulchYearIndex/Day`) |
| Observation reports soil N and residue before/after | Pass | source-verified | `observe-views.ts:5267–5278` publishes `residueKgHa` and `intercropCompanion`; `soilNitrogenKgHa` at line 4331; `intercropAlerts` at `observe-views.ts:7616` and the `cover_ready` alert (`observe-alerts.ts:2327–2338`) |
| Mulch carry / bonus eligibility disclosed | Pass | source-verified | `mulchCarryStateForField` (`timing-curves.ts:1182–1215`) consumed at `observe-alerts.ts:1444–1462` |
| Termination before biomass accrual is consequential | Pass | source-verified | cover-mix credit scales with `biomassFraction`, so an immature stand banks near-zero N; intercrop termination is refused before 30 days |
| Termination on wrong field refused | Pass | source-verified | `createTerminateWorkOrder` refuses `NO_CROP` and `NOT_A_COVER`; zoned path checks each zone; `terminate_intercrop` refuses a field without a stand (`ENABLING_TOOL_REQUIRED`) |
| Termination after the planting window | **No explicit gate** | source-verified | `createTerminateWorkOrder` has no planting-window check; a late termination still banks the credit. Consequential only via the reduced next-crop leg. Documented, not flagged as a defect |
| Effect persists through `runTick` | Pass | source-verified | all writes are on `field.soil`/`field.residueKgHa`/`fieldHistory`; tick only carries state forward |

## End-to-end trace

- **Exposed:** `terminate_crop` (order 15.2) creates the `terminate_cover` work order;
  `start_work_order {operation:'mulch'}` creates the mulching order; `terminate_intercrop`
  handles companion crops.
- **Reachable:** requires a standing cover/failed stand; the mulcher/tractor binding gates
  in stage 03.
- **Executed:** `createSchedulerSystem` completes the order, calls
  `applyFieldOperationCompletion` → `applyCoverTermination` (or the `mulch` branch), and
  `applyCropWorkOrderCompletion` (which clears any residual stand for `terminate_crop` and
  priced the mulch-before-till leg at next planting).
- **Effective:** soil N increases, residue increases, the stand is cleared, `fieldHistory`
  records the cover_mix credit once per crop year, and the +2.5% establishment leg is
  applied at the next planting only when mulch precedes tillage.
- **Observable:** `get_field_status`/`get_observation` show `soilNitrogenKgHa`,
  `residueKgHa`, `intercropCompanion`, the `cover_ready` alert and the mulch carry alert.
- **Settled:** the 5,000 c/ac service credit posts once (cash/other_income), keyed by the
  field-year watermark; `SOIL_SERVICE_CREDIT_MEMO` is read by scoring.
- **Repeatable:** next crop year resets the watermark and permits a new cover.

## Findings

- Note only: `terminate_intercrop` requires no machine, so an agent can bank companion N
  without the mulcher. This is a distinct mechanism from the `terminate_cover` work order
  and is consistent with the design (`lat.md/crops.md#Intercropping and polyculture`); not
  scored as a defect.
- **MULCHER-H-01** (from stage 03) also removes the need for the mulcher on this path.

## Outcome

Cover/mulch state, N, residue, service credit and mulch-bonus are real and observable.
**Functional** (except the capability bypass inherited from stage 03).
