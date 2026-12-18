# Stage 7 - Daily chores: best and worst

**Verdict: partial.** Every bee chore is dispatched through one `manage_bees` tool, is worker-availability-gated, is capped at 8 direct-charge chores per colony-phase with a priced overtime path, and mutates persisted colony state. But no chore ever binds a qualified worker or records hours against one (HB-01), most chores post no wage at all, and the `sell_honey`/`sell`/`trade` actions the wrapper recognises have no handler (HB-05).

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Chore router | `registry-livestock-bees.ts#manageBees` / `manageBeesCore` | source-verified | 20+ actions route to distinct handlers
| Direct-charge set | `registry-livestock-bees.ts#DIRECT_CHARGE_CHORE_ACTIONS` (place, feed, water, treat, requeen, split, reposition, harvest, clean_storage, ventilate_storage) | source-verified | these record `choreCount`
| Phase cap | `apiary-gates.ts#APIARY_CHORE_PHASE_CAP:8`; `registry-livestock-bees.ts#withApiaryChoreCount` | source-verified | 9th chore posts `apiaryChoreOvertimeCost` (900¢ = 0.5 h × 1,800¢) once per colony-phase key, `CHORE_CAP_EXCEEDED` notice
| Worker gate | `src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable` | source-verified | owner-only farm: owner fatigue <90; with crew: any worker available for the chore hours
| Worker binding | none - no `planChore`/`recordOperatorHoursWorked` call in any bee handler | source-verified | hours are never reserved or recorded (HB-01)
| Wage posting | only harvest posts `apiaryExtractionLabour` (labour/cash); feed/water/treat/requeen/split post supplies only | source-verified | "charges wages once" is not met for most chores
| Chore hours table | `labor-system.ts#BEE_CHORE_HOURS` (place 1, feed 1, water 0.5, treat 2, requeen 1, split 2, reposition 2, harvest 4, extraction 3, clean_storage 1) | source-verified | published, used only for availability/extraction pricing
| Blocked chore recovery | `beeChoreBlocked` returns `WORKER_UNAVAILABLE` with `enablingTool:'rest_worker'` and employed ids | source-verified | specific, non-destructive
| Chore economy | `manageBeesWater` (utilities), `manageBeesPlace`/`manageBeesReposition` (professional_fees, caller rate), `manageBeesCleanStorage` (storage 1,200¢), harvest (labour)
| Dead sale actions | `src/farmbench/tools/livestock/apiary.ts:29-36` intercepts `sell_honey`/`sell`/`trade`, then `manageBeesCore` returns `VALIDATION_ERROR` (HB-05) | source-verified | no state change

## Complete trace

- **Tool/schema.** `manage_bees` (order 82, M/A/E), `get_bee_treatment_guard` (order 41, `*`).
- **Handler.** `manageBees` wraps `manageBeesCore`; the chore counter is applied to the result, the chosen colony defaults to `apiary[0]` when `colonyId` is absent.
- **Engine mutation.** Colony health/water/honey/queen/mite/reserve fields plus `chorePhaseKey`/`choreCount`.
- **Scheduler/Night caller.** No scheduler work order is created for any chore; the Night apiary system settles the consequences.
- **Persisted state/invariants.** `choreCount` non-negative safe integer, `chorePhaseKey` string (`invariants-livestock.ts:712-715`).
- **Observation.** `manage_bees inspect` returns condition plus the live `apiaryObservationProjection`; `get_apiary_quality` publishes `choreCount`/`choreCapacityBound`/`directChargeChores`.
- **Ledger/NAV.** Per-action postings above; colony value moves with health.

## Stage findings

- **HB-01 (Medium, preserved):** chores are availability-checked but never bound or recorded against a worker; extraction wages use the roster average without charging a worker's hours.
- **HB-05 (Low):** recognised sale actions have no handler.
- **HB-13 (Low):** `stand_upkeep` stamps `waterCheckPassed:true` and +1 health for a fee with no actual water check or worker gate.
