# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/workforce.ts#workforceToolEntries, tools/registry/labor.ts#laborToolEntries; schema: gaps/read take no caller scores | source-verified |
| Reachable | Partially functional | workforce/labor domain; M/A/E mutations | source-verified |
| Executed | Partially functional | worker seams, worker seams gaps, performance seam; Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only | source-verified |
| Observable and recoverable | Partially functional | buildObservation; source symbols: tools/registry/workforce.ts#workforceToolEntries, tools/registry/labor.ts#laborToolEntries | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Worker seams persisted | source-verified |
| Repeatable and economical | Partially functional | Worker ids/roles/skills/certs/spend limits/duties/scores are visible in state; hire market helpers have live registry callers (labor.ts:373,:558,:922) but no quote id binds a read to a hire (CW-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_hire_market (*), get_worker_performance (*), manage_workforce action=gaps (M/A/E), observation readiness view | source-verified |
| Exact schema (aliases / required / alternatives) | gaps/read take no caller scores | source-verified |
| Registration entry (exactly one) | tools/registry/workforce.ts#workforceToolEntries, tools/registry/labor.ts#laborToolEntries | source-verified |
| Availability predicate | workforce/labor domain; M/A/E mutations | source-verified |
| Handler | worker seams, worker seams gaps, performance seam | source-verified |
| Engine mutation | Read-only | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Worker seams persisted | source-verified |
| Observation / alert | buildObservation | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Worker ids/roles/skills/certs/spend limits/duties/scores are visible in state; hire market helpers have live registry callers (labor.ts:373,:558,:922) but no quote id binds a read to a hire (CW-04). source-verified.

## Findings touching this stage

- **CW-04 [Low, OPEN]** — Hire-market read and hire action share no quote id

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
