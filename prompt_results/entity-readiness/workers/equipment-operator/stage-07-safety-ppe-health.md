# Stage 7 — Safety, PPE and health

The Night injury roll can injure an operator, `workerAvailable` then removes it from binding, spray work requires the WPS handler certification before booking, and cold starts or overdue calibration are real pre-bind or application penalties. The roll is a private Night helper.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Injury roll | `rollInjury` (`labor-system.ts:253-323`, private) |
| Injury gate | `workerAvailable` (`labor.ts:465-476`) at binding (`scheduler/index.ts:312-327`), delegation (`delegation.ts:715-721`) and chores (`tools/registry/labor.ts:1186-1210`) |
| Spray certs before work | `scheduler/index.ts:373-398` (both `sprayer_applicator` and `wps_handler`) |
| Cold start | `coldStartFailureRisk` (`machinery.ts:1654-1664`) via `machine-capability.ts:262-290` → `COLD_START_REFUSED` |
| Overdue calibration | `calibrationOverdue`/`calibrationFuelUpliftPct` (`machinery-system.ts:997-1035`, `1229-1350`) → over-application / population error notices |
| Recovery | injury days decremented at Night (`labor-system.ts:727-750`) |
| Queued work | order stays queued while the operator is unavailable; re-delegation available (`delegation.ts:705-743`) |

## Trace

- Public action: Night pass; spray/plant activation.
- Handler/engine: labour Night; machinery capability; machinery-system.
- Engine mutation: `injury`, wear, calibration errors.
- Scheduler/Night: injury roll, recovery, cold-start gate.
- Persisted state/invariants: `WorkerInjuryState`, machine calibration stamps.
- Observation/alert: `WORKER_INJURY`, calibration notices with enabling `calibrate_equipment`.
- Ledger/NAV: comp premium/claims, input waste.
- Evidence: source-verified.

## Findings

- **OPE-04 (Low):** `rollInjury` is module-private (`labor-system.ts:253`), so deterministic injury auditing requires driving a full Night.

## Verdict

**Fully functional.**
