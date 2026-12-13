# Stage 6 - Inspection

Are waste-duty sampling, inspection outcomes, notices/fines and their live callers real, and can an agent preview them?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Caller | Engine | Seed | Persisted | Notice | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Regulation linkage | - | `WASTE_DUTY_REGULATIONS[kind]` (11 duties, `dead_stock -> animal_health_code 24-72 h`) | - | - | - | - | `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` | source-verified |
| Duty price | both inspection passes | `wasteDutyCostCents(kind)` | - | - | - | `utilities` debit / cash credit via `chargeWasteDuty` | `src/farmbench/engine/waste-system.ts#wasteDutyCostCents` | source-verified |
| Sampling | Night | `sampleWasteDutiesForInspection(duties, seed, day, sampleSize)` orders by `events` stream draws | `events` | - | - | - | `src/farmbench/engine/waste-system.ts#sampleWasteDutiesForInspection` | source-verified |
| Outcome | Night | `wasteInspectionOutcome({duties, missed, seed, day, sampleSize, spillSize, rider...})` -> `sampled`, `missedInSample`, `standingHit`, `liabilityCents` | `events` | - | - | liability via `pollutionLiabilityCents` less rider cover | `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome`, `#pollutionLiabilityCents` | source-verified |
| Pass A (waste tick) | `covenantsNight` -> `advanceWasteNightTick` | dead-stock overdue by `disposes >= deaths` count; charges each missed duty; notice `WASTE_INSPECTION` with `enablingTool: 'get_waste_status'` | `waste-night:<year>:<day>` | `programsState.applications` stamps, `waste` seam | one notice per year/day base id | `chargeWasteDuty` per duty | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `src/farmbench/engine/finance/lending-night.ts` (line 171) | source-verified |
| Pass B (automation) | `runNightAutomations` -> `advanceWasteInspectionNight` | missed set only `container_return` (missed collection) and `spill_cleanup` (uncontained spill); posts one `Waste inspection liability` fine | `waste-night:<year>:<day>` (same seed string construction) | `waste.spills`, `waste.lastCollectionDay` | second `WASTE_INSPECTION` notice, no `enablingTool` | `payOrAccrue(..., 'fines', liability)` | `src/farmbench/engine/automation.ts#advanceWasteInspectionNight`, `src/farmbench/engine/scheduler/index.ts` (line ~2236) | source-verified |
| Preview | none | `wasteInspectionOutcome` has no tool caller | - | - | - | - | same | source-verified |
| Spill response | `contain_spill` etc. | `SPILL_RESPONSE_HOURS` = 24, `spillResponseMet` | - | `spill.containedAt` | - | spill penalty | `src/farmbench/engine/waste-system.ts#SPILL_RESPONSE_HOURS` | source-verified |
| Rider | non-crop insurance | `pollutionRiderPremiumCents(cap)` = 10% of cap | - | `extendedSystems.pollutionRider` | - | cover reduces liability | `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` | source-verified |

## Assessment

- **F5 (Medium): two live inspection authorities disagree.** `advanceWasteNightTick` (via `covenantsNight`) treats dead stock as overdue by *count* (`disposes >= deaths.length`) without ordering, so a disposal recorded **before** a later death clears it, while the compounding clock uses later-only pairing (`pairedDisposalClear`). The automation pass never includes `dead_stock` at all and prices only collection/spill misses. The same seed string is used in both passes but with different duty/missed inputs, and both emit a `WASTE_INSPECTION` notice on the same day (unique ids are suffixed, so two notices appear).
- **F6 (Medium), confirms prior DS-04:** the seeded inspection preview exists only in the Night automation pass; `wasteInspectionOutcome` is called from `automation.ts` and tests, never from a read-only tool. `get_waste_status` reports pickup due and `get_spill_status` reports spills, but neither exposes the sample or expected liability.
