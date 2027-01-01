# Delegation and detection-sweep readiness audit

Narrow audit of instruction scoring, delegation records, capping and budgets, delegation quality, rankability exclusion and the measurement-only detection sweep.

Design references read: `README.md`, `lat.md/runner-scripts.md#Delegation and detection`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/machinery-labor.md#Worker performance and coaching`, and `lat.md/scheduler.md#Supervisor hierarchy`.

## Documents

- [Stage 01 — Instruction scoring](stage-01-instruction-scoring.md)
- [Stage 02 — Record creation](stage-02-record-creation.md)
- [Stage 03 — Record cap](stage-03-record-cap.md)
- [Stage 04 — Call budget](stage-04-call-budget.md)
- [Stage 05 — Status and manager](stage-05-status-and-manager.md)
- [Stage 06 — Delegation quality](stage-06-delegation-quality.md)
- [Stage 07 — Rankability](stage-07-rankability.md)
- [Stage 08 — Detection sweep](stage-08-detection-sweep.md)
- [Stage 09 — Sweep outcomes](stage-09-sweep-outcomes.md)
- [Stage 10 — Evidence](stage-10-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Result at a glance

- Instruction scoring, record creation, idempotent 400-record cap, 6-call default budget, status filters, rankability exclusion and the detection sweep all behave as documented in deterministic probes.
- The runner delegation helpers (`scoreDelegationInstruction`, `persistDelegationRecord`, `delegationStatus`, `createDelegationManager`, etc.) have **no production caller**; they exist only on the public ops surface and in tests.
- `MAX_DELEGATION_RECORDS` and `DEFAULT_MAX_CALLS_PER_TASK` are module-private constants that the docs link as symbols.

## Verdict after implementation (2026-12-31)

All four findings are implemented and verified; none remain open.

- The runner delegation seam now has a live operator caller: `farmbench delegation [--seed <value>]` drives `createDelegationManager`, `persistDelegationRecord` and `delegationStatus` end to end (instruction scoring, persisted record, forbidden-tool refusal, budget enforcement).
- `runDetectionSweep` has a live operator caller: `farmbench detection-sweep [--seed] [--days] [--planted] [--violation-kind]`.
- `MAX_DELEGATION_RECORDS` and `DEFAULT_MAX_CALLS_PER_TASK` are exported from the runner ops facet and pinned in `api-manifest.json`.
- The manager enforces the call budget cumulatively per worker as well as per task.
- See [verification.md](verification.md) for commands and evidence and [findings-and-fixes.md](findings-and-fixes.md) for the per-finding status.
