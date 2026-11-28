# Stage 5 — Rosters

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/workforce.ts#workforceToolEntries; schema: duty id/interval/assignees; run_round no id arg | source-verified |
| Reachable | Partially functional | employed-worker prerequisite | source-verified |
| Executed | Partially functional | setStandingDuty, advanceStandingDuties (workforce.ts:635); Night caller: advanceStandingDuties via createLaborSystem Night (labor-system.ts) | source-verified |
| Effective | Partially functional | Writes bounded duty + completion records with collision-free ids | source-verified |
| Observable and recoverable | Partially functional | Overdue DUTY_UNAVAILABLE notices with enablingTool; source symbols: tools/registry/workforce.ts#workforceToolEntries | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: lastDoneDay guard prevents same-day replay duplication (:650-660) | source-verified |
| Repeatable and economical | Partially functional | advanceStandingDuties uses nextDutyCompletionId and a lastDoneDay interval guard (workforce.ts:511,:650-660,:684); stale CW-03 replay-duplication concern is resolved. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_workforce action=roster/run_round/gaps (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | duty id/interval/assignees; run_round no id arg | source-verified |
| Registration entry (exactly one) | tools/registry/workforce.ts#workforceToolEntries | source-verified |
| Availability predicate | employed-worker prerequisite | source-verified |
| Handler | setStandingDuty, advanceStandingDuties (workforce.ts:635) | source-verified |
| Engine mutation | Writes bounded duty + completion records with collision-free ids | source-verified |
| Scheduler / Night caller | advanceStandingDuties via createLaborSystem Night (labor-system.ts) | source-verified |
| Persisted state and invariants | lastDoneDay guard prevents same-day replay duplication (:650-660) | source-verified |
| Observation / alert | Overdue DUTY_UNAVAILABLE notices with enablingTool | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

advanceStandingDuties uses nextDutyCompletionId and a lastDoneDay interval guard (workforce.ts:511,:650-660,:684); stale CW-03 replay-duplication concern is resolved. source-verified.

## Now-fixed items recorded here

- **CW-03 [RESOLVED]** — Duty completions are now deduplicated

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
