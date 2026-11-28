# Stage 4 — Spend authority

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/workforce.ts#workforceToolEntries, tools/registry/delegation.ts#delegationToolEntries; schema: limitCents; APPROVAL_REQUIRED flag | source-verified |
| Reachable | Partially functional | employed-worker prerequisite | source-verified |
| Executed | Partially functional | setSpendLimit (workforce.ts:825), withinSpendAuthority (workforce.ts, delegation.ts, scheduler/index.ts); Night caller: withinSpendAuthority enforced at delegation and scheduler activation | source-verified |
| Effective | Partially functional | Writes spendLimitCents; no published cap or manager-authority check (:829-844) | source-verified |
| Observable and recoverable | Partially functional | Approval-required notice; source symbols: tools/registry/workforce.ts#workforceToolEntries, tools/registry/delegation.ts#delegationToolEntries | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: Spend seam persisted | source-verified |
| Repeatable and economical | Partially functional | setSpendLimit validates only worker existence and finite non-negative limitCents (workforce.ts:829-844); no MAX_SPEND_AUTHORITY_CENTS or owner check. withinSpendAuthority has live callers in delegation.ts and scheduler/index.ts. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_workforce action=spend_limit (M/A/E), delegate_work_order (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | limitCents; APPROVAL_REQUIRED flag | source-verified |
| Registration entry (exactly one) | tools/registry/workforce.ts#workforceToolEntries, tools/registry/delegation.ts#delegationToolEntries | source-verified |
| Availability predicate | employed-worker prerequisite | source-verified |
| Handler | setSpendLimit (workforce.ts:825), withinSpendAuthority (workforce.ts, delegation.ts, scheduler/index.ts) | source-verified |
| Engine mutation | Writes spendLimitCents; no published cap or manager-authority check (:829-844) | source-verified |
| Scheduler / Night caller | withinSpendAuthority enforced at delegation and scheduler activation | source-verified |
| Persisted state and invariants | Spend seam persisted | source-verified |
| Observation / alert | Approval-required notice | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

setSpendLimit validates only worker existence and finite non-negative limitCents (workforce.ts:829-844); no MAX_SPEND_AUTHORITY_CENTS or owner check. withinSpendAuthority has live callers in delegation.ts and scheduler/index.ts. source-verified.

## Findings touching this stage

- **CW-01 [Medium, OPEN]** — setSpendLimit accepts any finite non-negative limit with no bound or owner check

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
