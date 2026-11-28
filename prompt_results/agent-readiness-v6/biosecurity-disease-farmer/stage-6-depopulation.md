# Stage 6 — Depopulation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/livestock/registry-livestock-followups.ts; schema: head/headCount + reason validated; caller indemnityRate rejected | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E | source-verified |
| Executed | Partially functional | depopulationPlan (engine/livestock-reportable.ts), DEPOPULATION_INDEMNITY_RATE; Night caller: None (synchronous) | source-verified |
| Effective | Partially functional | Removes remaining head/value, posts government payment once | source-verified |
| Observable and recoverable | Partially functional | Notices for disposal obligation; source symbols: tools/livestock/registry-livestock-followups.ts | source-verified |
| Settled and durable | Partially functional | postLedgerEntry government payment + cash; state/invariants: Plan marker guards once-only settlement | source-verified |
| Repeatable and economical | Partially functional | depopulationPlan and DEPOPULATION_INDEMNITY_RATE exist; authorization and once-only settlement markers are present. Caller indemnityRate is not trusted. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_livestock action=depopulate/depopulation/depopulation_order (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | head/headCount + reason validated; caller indemnityRate rejected | source-verified |
| Registration entry (exactly one) | tools/livestock/registry-livestock-followups.ts | source-verified |
| Availability predicate | livestock domain; M/A/E | source-verified |
| Handler | depopulationPlan (engine/livestock-reportable.ts), DEPOPULATION_INDEMNITY_RATE | source-verified |
| Engine mutation | Removes remaining head/value, posts government payment once | source-verified |
| Scheduler / Night caller | None (synchronous) | source-verified |
| Persisted state and invariants | Plan marker guards once-only settlement | source-verified |
| Observation / alert | Notices for disposal obligation | source-verified |
| Ledger / NAV settlement | postLedgerEntry government payment + cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

depopulationPlan and DEPOPULATION_INDEMNITY_RATE exist; authorization and once-only settlement markers are present. Caller indemnityRate is not trusted. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
