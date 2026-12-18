# Stage 10 — Failure modes and recovery

**Verdict: Fully functional** for the enumerated aphid failure modes (all refusals
are specific, non-destructive and recoverable; no lot or cash is minted on a
rejection). Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Failure mode | Result / code | Non-destructive evidence | Class |
|---|---|---|---|
| Out-of-stage pest | `profileForCropState` excludes stage (`pests.ts:550–556`); `fieldPestQuality` value 0 (`agronomy.ts:974–984`); advisory `stageSusceptible` zero (`pests.ts:1092,1163`) | No state write; profile selection is pure | source-verified |
| Insufficient cash for treatment | `beneficials.ts:172–174` → `INSUFFICIENT_FUNDS`; spray order creation checks cash via capacity/binding gates | Returns before ledger post | source-verified |
| Blocked label / PHI window | `field-work.ts:425–439` `LABEL_RATE_EXCEEDED`; `work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED); `closedWindowBlock` (385–388) | Returns `{state,...}` unchanged before `createSprayWorkOrder` | source-verified |
| Weather-washed spray (drift/rain) | `sprayDriftDecision` (`application-constraints.ts:40`, `community.ts:1037`) → `PRECONDITION_FAILED` with `enablingTool:'get_drift_risk'` (`field-work.ts:403–416`); drift flag lowers deposit (`agronomy.ts:864–886,1083–1085`) | No charge on refusal; deposit effect only on completed pass | source-verified |
| Untreated outbreak | No refusal — loss persists via `pestQualityFloor` (`pests.ts:287–293`) and `stand.cumulativeQuality`; alert points to `spray_field` / `release_beneficials` | Scouting history and alerts disclose; no minted lot | source-verified |
| Caller-forged efficacy / cost | `pestTreatmentDecision` overrides exist but no tool caller supplies them (`field-work-advisory.ts:176`, `info-economy.ts:744`, `pests.ts:785`); treatment charge uses profile (`pests.ts:295–303`); `pestCropValueCentsPerAcre` state-derived (`701–711`) | Only engine-owned cost reaches ledger | source-verified |
| Duplicate treatment | `field-work.ts:440–460` `DUPLICATE_SPRAY` (7-day window, `application-constraints.ts:1138–1172`); `DUPLICATE_RELEASE` (`field-work.ts:1745–1759`) | Refusal before order/release write | source-verified |
| Missing/stale scouting | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` (`field-work-resistance.ts:22,165–193`); `BELOW_ACTION_THRESHOLD` (196–218) | Refusal with `enablingTool:'scout_field'`, no state change | source-verified |
| Extreme resistance | `RESISTANCE_LIMIT` (`field-work-resistance.ts:25,256–...`) | Refusal before order creation | source-verified |

## Complete trace

- **Public tool/action and schema:** `spray_field`, `scout_field`,
  `release_beneficials`, `activate_work_order`; result codes registered in
  `tool-codes.ts#TOOL_RESULT_CODES` (`DUPLICATE_SPRAY:219/741`,
  `LABEL_RATE_EXCEEDED:669/908`); canonical status via `toolStatusForCode`
  (`lat.md/tool-domains.md:33–39`).
- **Registration and availability:** single registrations; dispatcher guard chain
  (`lat.md/tools.md:23`) validates schema, dry-run, bankruptcy, idempotency before
  handler; thrown agent errors become `VALIDATION_ERROR` (`harness:false`), real
  faults `HARNESS_ERROR`.
- **Handler:** refusal branches in `field-work.ts#spray_field.invoke:382–464`
  return the original `state` object with a code and specific `data`; no handler
  mutates before all gates pass.
- **Engine mutation:** on success only — work order / release record / ledger
  posting; on refusal none.
- **Scheduler/Night caller:** queued orders carry `workOrderId`, `workOrderStatus`
  and `enablingTool:'activate_work_order'` (`lat.md/tool-domains.md:45`), giving an
  actionable activation path; a paused operator surfaces `repair_machine` +
  `activate_work_order` (`lat.md/tools.md:33`).
- **Persisted state and invariants:** no lot mint on any refusal; idempotency key
  combines `callId` with content hash of tool/args/phase/round (`lat.md/tools.md:21`);
  three-strike lock on identical failing calls prevents Hammering.
- **Observation/alert:** `BELOW_ACTION_THRESHOLD`, `SCOUT_REQUIRED`,
  `RESISTANCE_LIMIT`, `DUPLICATE_SPRAY` all name enabling tools or reasons.
- **Ledger/NAV settlement:** refusals post no ledger entry; cash and inventory
  unchanged; a completed pass posts exactly once by order id.
- **Exact source symbols:** `field-work.ts:385–460,1745–1759`;
  `field-work-resistance.ts#sprayThresholdBlock:118`, `#SCOUT_REQUIRED:22`,
  `#SPRAY_RESISTANCE_GATE:25`; `application-constraints.ts#sprayDriftDecision:40`,
  `#DUPLICATE_SPRAY:1138`, `#LABEL_RATE_EXCEEDED:1136`; `beneficials.ts:145–174`;
  `pests.ts#pestTreatmentDecision:1065`, `#pestTreatmentChargeCents:295`.

## Note

SA-01/SA-03 reduce the *quality* of the agent's decision (misleading threshold,
possible masked pressure) but do not make a rejection destructive or mint state.
The failure/recovery gates themselves are intact.
