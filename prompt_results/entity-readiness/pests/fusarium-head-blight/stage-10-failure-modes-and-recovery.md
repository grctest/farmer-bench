# Stage 10 — Failure modes and recovery

**Verdict: partially functional.** Evidence: **source-verified**.
Finding: FH-06 (Medium) is the only FHB-relevant gap; other modes are correct.

## Evidence matrix

| Failure mode | Refusal code / behavior | Non-destructive? | Recoverable? |
|---|---|---|---|
| Out-of-stage pest | `profileForCropState` stage gate → `infectionPressure 0`, no FHB alert/loss | yes | yes — next susceptible stage |
| Insufficient cash for treatment | **no tool-boundary refusal**; charge posts at completion, cash may go negative into operating line | yes (no mint) | via lending/credit (FH-06) |
| Blocked label/PHI window | `work-order-label-checks.ts` blocking reasons `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED` | yes | wait / change product |
| Weather-washed spray | `PRECONDITION_FAILED`/`WORK_WINDOW_CLOSED`, drift `HOLD`, `driftRecently` caps reset to 0.6/0.9 | yes | re-scout + re-book |
| Untreated outbreak | sample grade / 0.55-0.70 value via `fusariumTimingAdjustment`; no minted lot | yes | next season rotation/timing |
| Caller-forged efficacy/cost | `pestTreatmentDecision` overrides exist but **unused in production**; settlement uses profile constants | yes | n/a (FH-05 latent) |
| Duplicate treatment | `DUPLICATE_SPRAY` within 7 days (`registry-work-orders.ts:1140`) | yes | wait window |

## Complete trace for each mode

- **Out-of-stage:** `cropWeatherStress` (`crop-zones.ts:1915-1946`) selects the
  disease profile with `{stage: stand.stage}`; `profileForCropState`
  (`pests.ts:550-556`) skips profiles whose `susceptibleStages` excludes the
  stage, so `infectionPressure = 0` outside FHB flowering. No state minted.
- **Label/PHI/REI/buffer:** `tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`
  and `STRICT_BLOCKING_LABEL_REASONS`; strict mode adds stage cut-offs, rate,
  pollinator, wind, drift, rainfast, inversion. `checkApplicationLabel`
  (`application-constraints.ts:519`) is the single engine gate;
  `REI_OVERRIDE_MODES` admits only `blocked`/`supervisor_override`.
- **Weather/drift:** `spray_field` `closedWindowBlock`, `sprayDriftDecision`
  (`PRECONDITION_FAILED`, `get_drift_risk`), `manage_work_windows` alerts; a
  drifted completed spray loses reset efficacy (`driftBlown` cap in
  `fieldPestQuality:1083-1085`).
- **Untreated outbreak:** `fusariumTimingAdjustment` sample grade; sale gate
  `effectiveGradeForLot` refuses/pays less; no cash or lot is minted by a
  rejection.
- **Duplicate:** `duplicateSprayForField` (`registry-work-orders.ts:2161`) and
  `DUPLICATE_SPRAY_WINDOW_DAYS = 7` (`application-constraints.ts:1140`);
  `weedCompletionCharges` dedupes ledger tags via `withWeedOrderTags`.
- **Generic dispatcher safety:** `invokeToolCore` guards call-id length, JSON
  serializability, arg bytes (64 KiB), three-strike lock, undefined values,
  prerequisites, bankruptcy, then `validateToolArgs` (`tools.md#Dispatcher sessions`);
  a rejected call returns `{state, code, data}` unchanged. `invokeBatch`
  applies calls independently with no batch rollback, so one refusal cannot
  discard another call's effect.
- **Cash gap (FH-06):** `createSprayWorkOrder` (`registry-work-orders.ts:1952-2280`)
  has no `cashCents` check; `weedCompletionCharges`/`settleAgronomyCharges`
  (`agronomy.ts:2213-2237`) debits cash at completion with no refusal. Recovery
  is through `finance`/`credit` (operating line), which is non-destructive but
  not the specific, enabling-tool-bearing rejection the prompt asks for.

## Recovery paths observed in source

- Work orders stuck as `proposed`/`queued`/`paused` surface alerts naming
  `activate_work_order`, `repair_machine`, `refuel`, `rest_worker`,
  `delegate_work_order`, `resume_work_order` (`observe-views.ts:4922-4940`).
- `scout_field` `SCOUT_REQUIRED` refusal names `scout_field`/`scout_field_visit`
  (`field-work-resistance.ts:96-97`).
- Alert/notice enabling-tool hints pass `enabling-tool-integrity.ts` validation
  against the live registry (`tools.md#Tool contracts and perception`).
