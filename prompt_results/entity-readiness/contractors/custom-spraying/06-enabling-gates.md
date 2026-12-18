# Stage 6 - Quality of service and enabling-tool gates

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** The later `spray_field` work order does enforce label, PHI/REI, plant-back, buffer, certification, PPE, scouting/resistance and work-window gates, and a hired crew does not waive them because a booked spray is executed as an ordinary farm work order. But the immediate hire path performs a real spray while bypassing most of those gates, and a blocked or queued application leaves the booking on a path to forfeiture rather than to recovery.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| `spray_field` enforces label/PHI/REI/plant-back/buffer | `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:329-500`); blocking set PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED (`:250-257`); `sprayLegalContextWithBuffer` derives state facts (`src/farmbench/tools/work-order-planning.ts:444-539`); `spray_field` entry checks window, drift, threshold, rate, duplicate (`src/farmbench/tools/registry/field-work.ts:382-464`) | source-verified | Pass |
| Certification/specialty/PPE gates at activation | `registry-work-order-activation.ts:317-451` (`sprayer_applicator`, `wps_handler`, `spray_hand`), PPE `:514-516` | source-verified | Pass |
| Hired crew does not waive them | The booked spray is an ordinary order bound to a farm machine/operator; the gates above apply to whoever operates it | source-verified | Pass in form |
| `ENABLING_TOOL_REQUIRED` names the exact next tool | Productless immediate spray returns `enablingTool: 'spray_field'` (`hire-contractor.ts:1014-1021`); `ENABLING_TOOL_REQUIRED` maps to `spray_field` (`observe-alerts.ts:4407`) | source-verified | Pass |
| Immediate contractor spray passes the same gates | It calls `checkStandardSprayBlocks` + `applySprayLabelChecks` with `operatorId: ''` and then `applySprayWorkOrder` directly (`hire-contractor.ts:1094-1168`); it never calls `closedWindowBlock`, `sprayDriftDecision`, `sprayThresholdBlock`, `duplicateSprayForField`, `labelRateExceeded`, `changeoverReason` or `activateOperationWorkOrder` (verified absent by search) | source-verified | Fail (CSP-02) |
| PHI/REI specifically are applied on the immediate path | `applicationViolationReasons` includes PHI/REI (`src/farmbench/engine/application-constraints.ts:1481-1558`) and `checkStandardSprayBlocks` scans all reasons; under the forced strict policy they block (`work-order-label-checks.ts:311-322, 484-500`) | source-verified | Pass (the prompt caveat's "PHI/REI" wording is stale; certification is not) |
| Certification is applied on the immediate path | `applicatorCertified` is true for an empty operator id (`work-order-label-checks.ts:118-121`); the synthetic operator is `CONTRACTOR` and no activation gate runs (`hire-contractor.ts:1140-1161`) | source-verified | Fail (CSP-02) |
| Blocked application leaves the booking recoverable | An unbound spraying booking is forfeited at its due Night (`coop-system.ts:1360-1372`); a queued spray past the window forfeits too (`coop-system.ts:1188-1215`) | source-verified | Fail (CSP-05) |
| Caller-supplied target label cannot bypass the chemical gate | `growthStageAtApplication` must equal the stand stage (`registry-work-orders.ts:1999-2020`); product must be catalog `crop_protection` per L (`:1963-1982`); label table is engine data (`application-constraints.ts:45`) | source-verified | Pass |
| Label policy default matches the description | Description says standard by default and `strict` opts into hard blocks (`field-work.ts:374-375`); `sprayLabelPolicy()` defaults `standard` (`application-constraints.ts:186-201`); but `strictLabelPolicy` returns true when nothing is configured and `strict:false` cannot relax it (`work-order-label-checks.ts:311-322, 433-434`) | source-verified | Fail (CSP-09) |

## Full trace

- **Public tool/action and schema**: `spray_field` (`action: spray`, order 15, `M/A/E`) - `product_id`, `rate_l_ac`, `bookingId`, zone scope, setup, ticket, `strict`/`strictLabelMode`, `expiredStockOverride`, `uncleanOverride`.
- **Registration and availability**: always visible in M/A/E; no prerequisite.
- **Handler**: `spray_field` invoke (`field-work.ts:382-464`) -> `createSprayWorkOrder` (`registry-work-orders.ts:1952-2347`) -> `maybeActivateCropWorkOrder(requireRunnable: true)` (`:2307-2310`).
- **Engine mutation**: inventory consumption and field spray state at completion (`crop-operations.ts:863-1327`); violations recorded by `applySprayLabelChecks` (`work-order-label-checks.ts:64-240`).
- **Scheduler/Night caller**: dispatch through `runScheduler` (machine/operator/certification gates, `scheduler/index.ts:1275-1459`); completion in `applyCropWorkOrderCompletion` (`crop-completion.ts:1766-1768`).
- **Persisted state and invariants**: `workOrders[]`, `fields[].sprayRateByProduct`, `rei`, `plantBack*`, `herbicideCarryover`, `sprayDamage`, `weedSeedbank`, compliance violations; invariants in `assertStateInvariants`.
- **Observation/alert**: spray label readout with `strict: true` (`src/farmbench/engine/observe.ts:432-455`); field decision projection (`observe-alerts.ts`).
- **Ledger/NAV settlement**: product cost debit `crop_protection`, credit `inventory` plus standing cash adjustment (`crop-operations.ts:946-982`); stop-breach rebook debit (`:1278-1302`).
- **Exact symbols**: `applySprayLabelChecks`, `checkStandardSprayBlocks`, `checkZoneSprayBlocks`, `strictLabelPolicy`, `sprayLabelPolicy`, `applySprayWorkOrder`, `activateOperationWorkOrder`.
- **Evidence class**: source-verified.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass for the farm-owned path; the booked contractor path cannot be executed without a farm rig |
| Executed | Pass for the farm order; Fail for a contractor-executed booked pass |
| Effective | Partial - label/state effects are real, but the immediate path skips gate classes |
| Observable/recoverable | Partial - `enablingApplied` visible; no spraying booking alert; forfeiture on failure |
| Settled/durable | Pass |
| Repeatable/economical | Partial - see stage 12 |

## Assessment

The `spray_field` order is the real, gated application path, and the label machinery is substantial. The two material problems are the double standard between the two hire paths (`CSP-02`) and the default label policy (`CSP-09`): the code forces strict blocking, the tool description and the policy readout advertise standard-by-default pricing, and a caller's `strict:false` is silently ineffective. A third is recovery: once a spray is queued or blocked, the booking has no path back - it is forfeited at the due Night (`CSP-05`).
