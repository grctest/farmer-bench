# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-work.ts#herdWorkToolEntries; schema: status takes no id; track_condition mode=start/stop | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E mutations | source-verified |
| Executed | Partially functional | herdWorkAlerts (engine/herd-work.ts:...), buildObservation; Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only status | source-verified |
| Observable and recoverable | Partially functional | herdDecisionProjection + namedDeadlines; source symbols: tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Herd-work sessions/resistance/fridge efficacy persisted | source-verified |
| Repeatable and economical | Partially functional | Status names sessions, resistance, fridge temperature/excursions and vaccine efficacy. Caller skill arguments are echoed in ignoredArgs only on the OPERATOR_NOT_QUALIFIED path (tools/registry/herd-work.ts:106-125), not on a successful call (HW-02). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_herd_work action=status (M/A/E), get_herd_status (*), get_welfare_report (*), track_condition (*/M-A-E) | source-verified |
| Exact schema (aliases / required / alternatives) | status takes no id; track_condition mode=start/stop | source-verified |
| Registration entry (exactly one) | tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Availability predicate | livestock domain; M/A/E mutations | source-verified |
| Handler | herdWorkAlerts (engine/herd-work.ts:...), buildObservation | source-verified |
| Engine mutation | Read-only status | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Herd-work sessions/resistance/fridge efficacy persisted | source-verified |
| Observation / alert | herdDecisionProjection + namedDeadlines | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Status names sessions, resistance, fridge temperature/excursions and vaccine efficacy. Caller skill arguments are echoed in ignoredArgs only on the OPERATOR_NOT_QUALIFIED path (tools/registry/herd-work.ts:106-125), not on a successful call (HW-02). source-verified.

## Findings touching this stage

- **HW-02 [Medium, OPEN]** — Operator qualification echoes caller skill only on rejection

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
