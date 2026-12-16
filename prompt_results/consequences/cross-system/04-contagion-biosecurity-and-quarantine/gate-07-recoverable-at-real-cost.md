# Gate 7 - Recoverable at real cost

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Paid lawful recovery exists: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (vet account debit), `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` with indemnity.
- Once-only: treatments are claimed through care guards; evasion fine ledger once-key; processor slot ledger key.
- **Gap F-04-01 (High)**: `clear_honey_residue` clears a persisted food-safety violation for free when the caller passes `verified: true` (`src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` -> `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`). No sample id, test record or fee is required. The disposition branch (`honeyKg <= 0`) is lawful.
- History retained elsewhere: withdrawal survives treatment; dead-stock disposal retires dead rows so the deadstock gate clears only after a real task.
