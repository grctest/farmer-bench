# Stage 7 — Safety, PPE and health

**Verdict: Partially functional (source-only).**

Injury, illness, fatigue and approved leave all remove a stockperson's availability; `rollInjury` is a live Night hazard driven by hours, fatigue, certification, PPE stock and heat; night-work exposure feeds fatigue; and a real biosecurity breach (undisposed dead stock, active quarantine, material-vector exposure) has concrete herd-health and sale consequences. What is missing is a *per-task* PPE/biosecurity gate on deadstock disposal, quarantine handling or vet visits: PPE is only a farm-wide injury-rate factor, not a task gate.

## Evidence matrix

| Hazard / gate | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Injury removes availability | `rollInjury` (`labor-system.ts:246`, internal) → `worker.injury`; `workerAvailable` (`labor.ts:518`) | Night roll when hours ≥ 6: ergonomic strain at any hours ≥ 6, incident roll at ≥ 8; injury 2 days (minor) / 4 days (serious); `workerAvailable` returns false while injured | source-verified |
| Illness removes availability | `rollWorkerIllness` (`labor-system.ts:345`) | 0.3%/night, 2–4 days, blocks availability | source-verified |
| Fatigue / night-work | `nightFatigueAfterRecovery` (`labor-system.ts:97`) | +5 per outstanding night exposure, −12 recovery, clamped 0..100; `workerAvailable` blocks at fatigue ≥ 90 | source-verified |
| Night-chore exposure | `assign_task` sets `nightWorkExposure` + `nightWorkRecoveryDays` for `night_check`/`lambing_watch` on hired hands | see stage 4 | source-verified |
| PPE effect | `ppeStatus` (`labour-compliance.ts`) → `rollInjury` (`ppeFactor`) | farm-level hazard multiplier on the ergonomic and incident rolls; no per-task check | source-verified — **STK-11** |
| Safety certification | `isSafetyCertified` (`safety.ts:41`) → `rollInjury` / `safetyIncidentRate` | certified hands face lower incident rates | source-verified |
| Biosecurity: undisposed dead stock | `staleDisposalClock`/`disposalCompoundCharge` (`livestock-husbandry.ts:1666`) → `advanceDisposalCompounding` (`livestock-husbandry.ts:1700`) | undisposed death past the 48 h deadline compounds nightly (1,500c × 1.5^late, cap 30,000c), cuts neighbour standing and seeds enteric outbreak pressure; alert `… dead stock undisposed` | source-verified |
| Biosecurity: quarantine | `herdQuarantined` (`livestock-disease.ts:214`), `WITHIN_HERD_QUARANTINE_FACTOR` | quarantine blocks movement/sale, halves within-herd spread; `checkLivestockSaleAllowed` refuses | source-verified |
| Biosecurity: material vector | `transferMaterialVectorExposure` (`livestock-movements.ts`) | 14-day fresh marker blocks sale (`QUARANTINE_BLOCK`) | source-verified |
| Biosecurity: standstill | `arrivalStandstill` (`livestock-husbandry.ts:1416`), alert `biosecurity:standstill:<herd>` | quick resale blocked after purchase; alert names `get_livestock_movements` | source-verified |
| Vet / late-call | `manage_livestock action=call_vet` | pays, clears disease/quarantine (`livestock-disease.ts:440`), no PPE/specialty gate | source-verified — STK-02 |

## Notes

- "Workers are working capacity": no home/injury recovery simulation beyond the injury-until-days-remaining counter and Night fatigue recovery.
- A stockperson with an unhandled deadstock breach cannot be tracked per-worker; the compounding is herd-scoped (as documented).

## Gaps recorded

- STK-11 (Medium): no per-task PPE/biosecurity gate on disposal, quarantine or vet duties; PPE is only an injury-rate modifier.
- STK-02 (High): `manage_livestock` vet/treat actions are un-gated by specialty.