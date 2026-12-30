# 09 — Interaction with fields, herds, machines and staff

**Stage verdict: Partial.** Verification reads persisted field/harvest effect data, machine and ration/inventory state, and does not directly rewrite crop stand or livestock state. It does create verify work orders (and consumes machine/operator capacity for field checks), writes a replant order on stand_count issues (currently invariant-invalid), and applies indirect consequences to inventory value and neighbour standing. It also pays a verifier wage when a hired worker is used.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | Tools registered; check kinds read effect data | source-verified |
| Reachable | Pass | Complete orders and state readings accessible | source-verified |
| Executed | Pass | Reads `prior.effectData`, `state.inventory`, herd/ration state, machine/operator state | source-verified (no runtime probe) |
| Effective | Partial | It reads real records; but reads the verifier's machine/skill rather than the work's (FVI-03); bin moisture unscoped (FVI-07); writes inventory value (bin probe) and neighbour standing (spray card) | source-verified |
| Observable and recoverable | Partial | `get_verification_status`/`get_records_status`/work-order readouts expose outcomes and created orders | source-verified |
| Settled and durable | Partial | New verify work order persisted; stand_count replant order rejected by invariant; inventory rounding dock persisted | source-verified |
| Repeatable and economical | Partial | Creates new work orders; consumes capacity for field checks; standalone bypasses capacity (FVI-09) | source-verified |

## Trace

- **Fields.** `verify_field` reads the prior order's `effectData` (`plant_crop`, `spray_field`, `harvest_crop`) and `prior.fieldId`; it does not mutate `field.cropStand` or soil directly. It can create a `plant` work order on `stand_count` issue (invalid, FVI-02).
- **Herds / rations.** `verificationReadingsForOrder` for `feed_audit` scans `state.livestock` for a herd with `feedLot.components`/`rationId`, reads `state.rationSpecs`; it does not mutate the herd. It picks the first qualifying herd, not a caller-named herd.
- **Machines.** Handler resolves the caller `machineId` for non-standalone checks (condition > 0, not out-of-service, capacity via `activateOperationWorkOrder`) and reads `machine.calibrationDays` when present. It does not use `lastMachineId` (FVI-03). `calibration_check` never resolves a machine (FVI-05).
- **Staff.** Operator must exist and be employed (or `W-owner`), fatigue < 90. For hired workers the handler adds `verifyPay = (0.5 + issue reworkHours?) * hourlyWageCents` to `worker.payAccruedCents` and adds 2 fatigue; it does not increase `wagesPayableCents`. `workerSkill` is used for the gate — as the verifier's skill (FVI-03).
- **Work orders.** Every call allocates an id and creates a complete `verify_field` work order (`effectData.kind: 'verify_field'`). Non-standalone binds a machine/operator through activation; standalone uses `STANDALONE-AUDIT` without capacity. This contradicts the prompt's "binds no new work order, labour or machine capacity".
- **Crop/livestock mutation.** No direct crop stand or herd mutation. Indirect: bin_probe reduces matching inventory `valueCents` by 5%; spray_card reduces a neighbour's standing by 5 and increments complaints; feed_audit books a cash cost; calibration_check books a cash cost; stand_count creates a plant order.
- **Reads real records / not caller labels.** `evaluateVerificationCheck` reads `effectData` and state-derived readings; caller `rationComponentsFed`/`grainMoisturePct` are unused. `verify_ecosystem_credits` calls `ecosystemEvidenceValid(..., state)` and `ecosystemFieldPracticeEligible`, which corroborate against completed work orders and log entries.
- **Findings.** FVI-02, FVI-03, FVI-07, FVI-09.
- **Runtime status.** Not re-probed.
