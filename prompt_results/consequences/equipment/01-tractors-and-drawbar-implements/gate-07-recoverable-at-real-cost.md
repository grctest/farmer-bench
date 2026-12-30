# Gate 7 — Recoverable at real cost

**Verdict: Partially functional.** Service, calibration, repair, parts, cleaning,
lay-up, spill containment and fire cleanup are reachable, bounded and charged
once. The quoted custom-hire **repair cover** is observable but cannot be booked
(F-02; `bookCustomHireReplacement` has no caller).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `schedule_maintenance`, `calibrate_equipment`, `clean_implement`, `repair_machine`, `manage_shop` (`order_parts`, `complete_repair_job`), `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`, `hire_contractor`, `cancel_work_order`. |
| Registration / availability predicate | `schedule_maintenance` only when overdue (`SERVICE_NOT_DUE` otherwise); `calibrate_equipment` refuses laid-up or freezing day; `clean_implement` only `tillage`/`planter`; `repair_machine` validates condition gain; `manage_shop` bay (`16 h`, 4 h/job, 12-job cap). |
| Handler | Reducers post `postLedgerEntry` (repair/service/parts/clean/lay-up), stamp a `readyTick`/`readyDay` queue, and leave historic wear record intact (condition gain is additive). |
| Engine mutation | `repairMachine`, `openRepairJob`/`completeRepairJob`, `runScheduledMaintenance`, `calibrateEquipment`, `clean_implement`, `applyMachineLayUp`, `settleMachineSpills`, `settleMachineFireCleanup`. |
| Scheduler / Night caller | Night `completeReadyRepairs`, `runScheduledMaintenance`, `settleMachineSpills`, `settleMachineFireCleanupsAtNight`; `resumeWorkOrder` after repair uses `repairResumeWorkOrderIds`. |
| Persisted state | `condition`, `lastServiceEngineHours`, `lastServiceOdometerKm`, `odometerKm`, `calibrationDays`, `lastCleanoutDay/YearIndex`, `readyTick`, `partsStatus`, `repairVendor`, `shop.jobs`, `ledger`. |
| Observation / alert | Tool result `code` + `data` (cost, ready day, resume ids); `get_machinery_status` (`readyTick`, `repairResumeWorkOrderIds`); `get_upkeep`; `manage_shop` alerts. |
| Recovery action | See the cost table below (service, calibration, repair, parts, clean, lay-up, spill/fire cleanup, contractor hire). |
| Buyer / disposal gate | `sell_machine` reflects the post-repair condition; a repair to 100 does not restore full new value (`USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`, hour-based epitaph). |
| Ledger / NAV settlement | Repair debit to `repairs`/`parts`; NAV uplift via `repairValueGainCents`; `repairNetNavCents` documents that a paid repair is usually NAV-negative. |
| Exact symbols | `src/farmbench/engine/machinery.ts#repairMachine`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairValueGainCents`, `#repairNetNavCents`; `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`. |
| Evidence class | source-verified. |

## Cost and condition-gain table (source-derived)

| Action | Cost | Downtime | Condition gain | Notes |
|---|---|---|---|---|
| `repair_machine` (dealer) | `resale * gain / 100`, ×1.5 express | 2 d (≤20 pts) or 4 d + parts delay (0 / 2 / 5 peak) − 1 express, floor 1 | caller `conditionGain` (1..100) | `dealerRepairQuoteCents` prices on carrying value; a leased machine has no book value. |
| `repair_machine` (yard) | half labour + stocked part | −1 day | same | Yard job must consume a shop bay (16 h, 4 h/job). |
| `schedule_maintenance` (Night) | max(dealer quote, NAV uplift for 100 pts) | same-night | resets to 100 and clears service clocks / odometer | Only when overdue; gated `SERVICE_NOT_DUE`. |
| `calibrate_equipment` | worker hours only (`tyres` 0.5, `cultivator_depth` 1 h) at wage | same day | stamps `calibrationDays` | Refused while laid up / freezing. |
| `clean_implement` | 2500 c + 1 worker hour | same day | stamps `lastCleanoutDay/YearIndex` | Fixes `IMPLEMENT_FOULED` refusal at ≥0.5 fouling. |
| `lay_up_machine` | 8500 c | same day | prevents cold exposure | Needs covered shed; 200 sqft per implement, 3000 sqft opening. |
| Spill contain / clean | 2800 c quote, `3600 + 15 * L` cleanup, spread share 1 / 0.25 / 0 | Night | spill record closed | `settleMachineSpills` once-keyed. |
| Fire cleanup | 4500 c | Night | removes fire damage record | `settleMachineFireCleanupsAtNight`, once-key; condition repair is still a separate `repair_machine`. |
| `hire_contractor` | 8500 c/day (cap 14 d) or 900 c/ac (cap 640) | n/a | none (external capacity) | Consumes `contractorCapacityPct` crew-days. |
| custom-hire repair cover | quoted (`quoteRepairReplacementCover`) | coverDays | none | **Not bookable**: `bookCustomHireReplacement` has no caller (F-02). |

## Idempotency evidence (source-derived)

- `settleMachineSpills` / `settleMachineFireCleanup` use a per-event `onceKey`
  so a replayed Night cannot double-post cleanup.
- `openRepairJob` / `completeRepairJob` gate on `complete` and job readiness
  (`NOT_READY`, `ALREADY_CONTAINED`).
- `repair_machine` posts one ledger entry and schedules one `readyTick`; a
  duplicate request sees the same job / the machine in `outOfService`.
- `schedule_maintenance` returns `MAINTENANCE_ALREADY_SCHEDULED` on a repeat;
  the Night service cannot be forced when not overdue.
- Calibration/clean stamps are idempotent (re-stamping the same day is a no-op
  cost only if invoked again; both are refused/charged per call).
- `repairResumeWorkOrderIds` is a persisted list that `resume_work_order` reads,
  so a retry cannot double-resume or double-charge.
