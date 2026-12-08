# Stage 2 — Lifecycle duties

Executing the tools each duty names, recording audits only with a valid chain/duty pair, and tracing operator-minute/cash costs and Night window notices.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_lifecycle_duties`; `record_chain_audit` (`foundation.ts:200`) |
| Reachable | Pass | duties published from `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts`) |
| Executed | Pass | `recordChainAudit` validates chain+duty and evidence-tool membership (`src/farmbench/engine/chain-audit.ts:117-146`) |
| Effective | Partial | evidence is unscoped by year/field (finding V-A) |
| Observable | Partial | invalid chain/duty/tool is rejected with `VALIDATION_ERROR` (`foundation.ts:1110-1162`); the response readout can echo the requested status (NEW-01) |
| Settled | Pass | records persisted, capped (`chain-audit.ts:183-190`) |
| Repeatable | Pass | same-day duplicate replaces the row (`:148-182`) |

## Per-stage trace

- **Tool / schema:** `get_lifecycle_duties`, `record_chain_audit` (`chainId`, `dutyId`, `status`, optional `evidenceTool`, `note`).
- **Registration / availability:** w3 and foundation registries.
- **Handler:** `recordChainAudit`.
- **Engine mutation:** `state.chainAudit.records`, `lastAuditYearIndex/Day`.
- **Scheduler / Night caller:** `lifecycleChainNotices` via the events system (notices).
- **Persisted state / invariants:** bounded records; `assertStateInvariants` families.
- **Observation / alert:** duty notices; `get_chain_audit` summary.
- **Ledger / NAV:** duty execution tools post their own costs; no separate ledger here.
- **Source symbols:** `[[src/farmbench/engine/chain-audit.ts#recordChainAudit]]`, `[[src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS]]`, `[[src/farmbench/engine/lifecycle-chains.ts#allDuties]]`, `[[src/farmbench/engine/lifecycle-chains.ts#chainTimeCostMinutes]]`.
- **Evidence class:** source-verified.

## Key observations

- The caller's `status=complete` is only accepted when `dutyEvidenceFor` finds a completed matching work order (`chain-audit.ts:138-146`); a caller cannot simply assert completion.
- `waived` requires a non-empty note, else it is recorded as `missing` (`:139-143`).
- `dutyEvidenceFor` matches any completed order whose operation equals the duty id or is in `duty.toolNames`, with **no year or field filter** (`:100-114`).

**Stage verdict: Partially functional.**
