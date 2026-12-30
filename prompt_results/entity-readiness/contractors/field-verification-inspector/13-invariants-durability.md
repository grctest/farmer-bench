# 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Partial.** Most guard paths fail safely before mutation and the verification state is validated by `assertVerificationState`; the year boundary does not corrupt or reset the verification ledger. However the `stand_count` issue path produces state that fails `assertStateInvariants` after the handler (FVI-02), and the clean-audit credit gate is permanently false (FVI-01/FVI-06). No fixed-seed 365-day run was executed.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | Registry/schema as above | source-verified |
| Reachable | Pass | Guards for phase, work order complete, machine, operator, capacity, zone | source-verified |
| Executed | Partial | Guards execute; stand_count issue state fails invariant post-check | source-verified (no runtime probe) |
| Effective | Partial | Invariants validate verification shape and credit/gate agreement; the credit gate never opens | source-verified |
| Observable and recoverable | Partial | Specific codes; dispatcher returns `INVARIANT_VIOLATION` for the stand_count issue state and discards it | source-verified |
| Settled and durable | Partial | Outcomes/credit marker persist across ticks/years; replacement replant order never persists | source-verified |
| Repeatable and economical | Partial | 365-day terminal-state claim not probed; source-derived gate blocks credit | source-verified |

## Trace

- **Invariant hub.** `assertStateInvariants` (invariants.ts:256) runs domain checks including `assertOperationsLogState` and `assertVerificationState`; it is called after each tick in `runTick` (`tick.ts`) and after each mutating tool by `dispatcher.ts`. `assertVerificationState` validates check kinds, integer `reworkHours`, year/day bounds, finding enum, non-empty keys, unique records, and that `traceabilityCreditCents === cleanAuditCreditCents(state)` when outcomes exist.
- **State-shape test for provided fixtures.** Verification state is optional in `ExtendedSystemsState`; `assertVerificationState` treats an absent `outcomes` as an empty ledger for counterfactual patches, and skips the credit/gate check if outcomes are not an array.
- **Guard paths.**
  - wrong phase: `verify_field` is phase M/A/E only (`isToolAvailableInPhase`); not registered at night/reflection.
  - incomplete work: `WORK_ORDER_NOT_COMPLETE`; unknown id: `UNKNOWN_WORK_ORDER`; bad check kind: `VALIDATION_ERROR` + `validCheckKinds`.
  - low condition: does not reject; yields `worn_machine` on the outcome (by design, with rework hours).
  - low skill: yields `low_skill_setup` on `dig_check`/`stand_count` (but effect is from verifier, FVI-03).
  - wet bin: yields `high_moisture_storage` if persisted lot moisture > 15 (but lot not field-scoped, FVI-07).
  - missing evidence: `NO_MOISTURE_READING` / `NO_RATION_RECORD` / `missing_record:*`; ecosystem missing evidence → `REJECTED`.
  - machine out of service → `MACHINE_OUT_OF_SERVICE`; fatigue → `OPERATOR_EXHAUSTED`; capacity → `OVER_CAPACITY`.
- **Year boundary.** `clock.yearIndex` drives verification key and `yearMissingRecords`; verification records persist across the boundary. `creditSettlementYearIndex` is not reset; the credit is one-per-run. Because `currentVerificationOutcomes` spans all years while `openIssue` is year-scoped, an old-year issue can still suppress `auditReady` via the `outcomes.every(PASS)` clause (FVI-06/FVI-12).
- **Fixed-seed 365-day run.** Declared coordinates only: seed `audit-fvi-2026-12-28`, ruleset `realism_v1`, opening `standard`, horizon 365 days. No runtime probe was performed; no claim of terminal-state success is made. Source-derived conclusion: the clean-audit credit cannot be reached because `chainAuditReport.traceable` is permanently false; a `stand_count` issue would be rejected by the invariant gate, which could manifest as a `VALIDATION_ERROR/INVARIANT_VIOLATION` envelope rather than a clean outcome.
- **Money minting.** No path can mint the clean-audit credit twice (`creditSettlementYearIndex` guard, single writer) and the branch is currently unreachable; no caller-settable credit. Ecosystem credits are protected by settlement once-keys; not a clean-audit mint.
- **Harness faults.** `stand_count` issue → invalid `plant_crop` (`seedUnits: 0`) → `assertStateInvariants` throws in the dispatcher post-tool guard; the tool result is rejected, not committed. No other verification path was found that returns an invalid state; not runtime-probed.
- **Findings.** FVI-01, FVI-02, FVI-03, FVI-04, FVI-06, FVI-12.
- **Runtime status.** Not re-probed.
