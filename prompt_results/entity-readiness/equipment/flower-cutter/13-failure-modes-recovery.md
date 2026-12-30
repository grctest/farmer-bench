# 13 — Failure modes and recovery

## Verdict for this stage

**Partially functional.** Most guards are specific, non-destructive and name a next
enabling tool. The crew path can strand a genuine cut (FC-F1, FC-F2, FC-F7).

## Evidence matrix

| Guard | Source | Code / remedy | Evidence |
|---|---|---|---|
| Seven-day lead not cleared | `buy_machine` / `lease_machine` | `LEAD_TIME_EXCEEDS_HORIZON`; `enablingTool` set | source-verified |
| Lead still in flight | `machineDelivered` / `machineCapabilityVerdict` | order stays queued; `availableDay` | source-verified |
| Out-of-scope crop | `machineCapabilityVerdict` | `CROP_SCOPE_MISMATCH` | source-verified |
| Combine / header on flower | `flowerHarvestHeaderAllowed` + flower branch | `IMPLEMENT_INCOMPATIBLE` with `configure_machine` | source-verified |
| Mud / untrafficable | `harvestGateOutcome` | `FIELD_NOT_TRAFFICABLE`; trafficOverride priced | source-verified |
| Frost | `harvestFrostOutcome` | refusal unless override; override quality risk | source-verified |
| Rain on bloom | `flower-quality` / rain damage | grade effect or refusal | source-verified |
| Full cooler | `flowerCoolerCapacityGate` | `COOLER_FULL` at `hold_flowers` (not at cut; FC-F4) | source-verified |
| Missing / unqualified crew | `handHarvestCrewCovers` + `operatorQualifiedForOperation` | queued `HAND_HARVEST_CREW_REQUIRED`; specialty gate | source-verified |
| Dry tank | scheduler fuel gate | refuel path | source-verified |
| Grounded machine | `machineGrounded` | dispatch refused; `repair_machine` | source-verified |
| Overdue service | `machineServiceOverdue` | Night maintenance debit | source-verified |
| Cold start | `coldStartFailureRisk` | breakdown probability uplift capped 0.6 | source-verified |
| Rejected repair quote | `repair_machine` | `VALIDATION_ERROR`, no ledger write | source-verified |
| Rejected sale | `sell_machine` / auction | leased barred, reserve failed, no cash mint | source-verified |
| No cooling | `flowerCoolingGate` | `COOLING_REQUIRED`, queued, stand intact | source-verified |
| Missing PPE | `postFlowerCutLabour` | `PPE_REQUIRED`, `buy_ppe` | source-verified |
| Exhausted operator | `postFlowerCutLabour` | `OPERATOR_EXHAUSTED`, `hire_worker` | source-verified |
| Invariants | `assertStateInvariants` | post-invoke in dispatcher | source-verified |

## Trace of the crew failure (the direct guard gap)

A booked flower cut that passes trafficability, window, frost and cooler checks can
still fail at settlement because the per-cut worker lookup is empty (FC-F1) and
there is no `flower_cutter` operator gate (FC-F2). In that case the harvest either
refuses with `WORKER_NOT_EMPLOYED` (when no employed crew exists) or posts a cash
labour fallback. The order is non-destructive (stand/snapshot untouched), but the
worker-hour path can be stranded for a legitimate player.

## Recovery analysis

- Each rejection leaves the field stand, cash and cut counter intact.
- `activate_work_order` re-attempts a queued order; `resume_work_order` rebinds the
  operator and re-checks qualifications.
- `lay_up_machine` rejects a second lay-up without a debit (`ALREADY_LAID_UP`);
  repair re-queues paused orders.

## Proposed regression scenarios

- **Forced failure:** cut with no cooler → `COOLING_REQUIRED`, stand intact, order
  queued, `build_structure` remedy.
- **Forced failure:** cut with a combine → `IMPLEMENT_INCOMPATIBLE`.
- **Retry:** a refused cut retried after buying PPE succeeds once; no double posting.
