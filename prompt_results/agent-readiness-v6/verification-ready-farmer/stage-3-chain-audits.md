# Stage 3 — Chain audits — verification-ready farmer

## Stage verdict

Partially functional.

## Scope

`record_chain_audit` persists bounded evidence and `get_chain_audit` reports the latest row per duty, missing/waived counts and dates; check duplicate IDs, record-cap eviction, caller-supplied evidence claims and overwrite/double-count with production rows.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `record_chain_audit` `foundation.ts:163`; `get_chain_audit` `:131` | Exposed | source-verified |
| Provider schema / fallback / aliases | `status=complete|missing|waived`, `evidenceTool`, `note` | Admits keys | source-verified |
| Dispatcher validation | chain/duty validation `foundation.ts:753-790` | Enforced | source-verified |
| Handler | `recordChainAudit` `chain-audit.ts:95` | Real handler | source-verified |
| Engine mutation | bounded row append with dedupe | Mutates | source-verified |
| Scheduler / Night caller | Night notice via `events.ts` | Runs | source-verified |
| Persisted state / invariants | bounded chain-audit seam | Guarded | source-verified |
| Observation | `chainAuditReport` summary | Observable | source-verified |
| Ledger / NAV / scoring | chain ratio feeds `stewardshipSignals` `scoring.ts:758` | Settled | source-verified |

## Positive path

`chainAuditReport(state).summary` reports latest row per duty with missing/waived counts; `stewardshipSignals` converts `chainDutiesComplete/chainDutiesTotal` into `auditReadiness`, and `cleanAuditCreditCents` posts a bounded credit once verification fields are clean (`verification.ts:590`).

## Negative / guard path

`evidenceTool` and `note` are caller-supplied claims; the row records the label rather than proving the tool ran. Manual rows and production-driven records can coexist for the same duty, so the "latest row" view can hide a duplicate evidence claim.

## Exact citations

- `src/farmbench/engine/chain-audit.ts#recordChainAudit` (`:95`)
- `src/farmbench/engine/chain-audit.ts#chainAuditReport` (`:35`)
- `src/farmbench/engine/verification.ts#verificationFieldsFor` (`:546`)
- `src/farmbench/engine/verification.ts#cleanAuditCreditCents` (`:590`)
- `src/farmbench/engine/scoring.ts#stewardshipSignals` (`:758`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V-06 | Medium | Caller-supplied `evidenceTool`/`note` are labels, not proof; duplicate manual/production rows can coexist. |
