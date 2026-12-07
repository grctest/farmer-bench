# Stage 7 — Profit

Missing-record rework, verification extras, compliance fines, certification inspection effects and blocked sales into cash and dual-basis NAV; `compile_audit_packet`, stewardship signals, a second audit cycle, year-boundary retention, invariants and terminal settlement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `compile_audit_packet` (`src/farmbench/tools/registry/labor.ts:1837`), `get_verification_status` |
| Reachable | Pass | via labor/documents registries |
| Executed | Partial | source wiring only |
| Effective | Not verifiable | no run |
| Observable | Partial | packet and status reads |
| Settled | Not verifiable | no runtime evidence |
| Repeatable / economical | Not verifiable | no 365-day run |

## Per-stage trace

- **Tool / schema:** `compile_audit_packet`.
- **Registration / availability:** labor registry.
- **Handler:** `compileInspectionPacket` (`src/farmbench/engine/labour-management.ts`).
- **Engine mutation:** none on compile; credit posting on clean audit (`verification.ts:805-838`).
- **Scheduler / Night caller:** Night settlement of penalties.
- **Persisted state / invariants:** verification outcomes, chain audit, operations log.
- **Observation / alert:** packet contents.
- **Ledger / NAV:** `cleanAuditCreditCents` (5000c once), compliance fines, `stewardshipSignals`, `scoreFarmRun`.
- **Source symbols:** `[[src/farmbench/engine/verification.ts#cleanAuditCreditCents]]`, `[[src/farmbench/engine/scoring.ts#stewardshipSignals]]`, `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]`, `[[src/farmbench/engine/certifications.ts#certificationRecordsComplete]]`.
- **Evidence class:** source wiring only; economics **not re-probed**.

**Stage verdict: Not verifiable.**
