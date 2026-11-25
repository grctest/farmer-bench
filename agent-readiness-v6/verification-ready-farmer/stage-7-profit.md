# Stage 7 — Profit — verification-ready farmer

## Stage verdict

Not verifiable.

## Scope

Trace missing-record rework, verification extras, compliance fines, certification inspection effects and blocked sales into cash and dual-basis NAV; test `compile_audit_packet`, clean-audit signals, a second cycle and year-boundary retention.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `compile_audit_packet` `registry/labor.ts:1288`; sale tools | Exposed | source-verified |
| Provider schema / fallback / aliases | packet args admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `compileInspectionPacket` `labour-management.ts:366` called at `labor.ts:1297` | Real handler | source-verified |
| Engine mutation | priced findings, clean-audit credit `verification.ts:532` | Mutates cash | source-verified |
| Scheduler / Night caller | inspection Night pass | Runs | source-verified |
| Persisted state / invariants | verification seam, `assertStateInvariants` | Guarded | source-verified |
| Observation | audit readiness via `get_records_status` | Observable | source-verified |
| Ledger / NAV / scoring | `cleanAuditCreditCents`/`stewardshipSignals` in `scoring.ts:758-765` | Settled | committed-artifact |

## Positive path

`recordVerificationOutcome` posts a clean-audit credit (`verification.ts:532`), and `scoreFarmRun` includes `cleanAuditCreditCents` and `stewardshipSignals` (`scoring.ts:765`), so a clean inspection changes NAV once.

## Negative / guard path

`compileInspectionPacket` is called with `(state, definitions, state.clock)` and no tickets/chain rows (`labor.ts:1297`), so the packet remains certification-only. No audit-active versus idle fixed-seed A/B was executed; the reference year is negative on seed 1.

## Exact citations

- `src/farmbench/engine/verification.ts#cleanAuditCreditCents` (`:590`)
- `src/farmbench/engine/scoring.ts#stewardshipSignals` (`:758`)
- `src/farmbench/engine/labour-management.ts#compileInspectionPacket` (`:366`)
- `src/farmbench/tools/registry/labor.ts` (`:1297`)
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-04 | High | No audit-active versus idle persona counterfactual; seed 1 reference negative. |
| V-08 | Low | `compile_audit_packet` remains certification-only. |
