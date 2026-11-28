# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/livestock/livestock.ts#livestockToolEntries, tools/livestock/registry-livestock-followups.ts; schema: inspect takes herdId; standstill takes herdId/order args | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E mutations, * reads | source-verified |
| Executed | Partially functional | manageLivestock followups, advanceHerdDisease (engine/livestock-disease.ts); Night caller: None for reads | source-verified |
| Effective | Partially functional | Read-only status; standstill writes order state | source-verified |
| Observable and recoverable | Partially functional | buildObservation + herdDecisionProjection (engine/observe-alerts.ts); source symbols: tools/livestock/livestock.ts#livestockToolEntries, tools/livestock/registry-livestock-followups.ts | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Herd disease/quarantine/withdrawal/movement seams persisted | source-verified |
| Repeatable and economical | Partially functional | Status reads are live and name the next containment action; sale gates now consistent. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_herd_status (*), get_livestock_movements (*), manage_livestock action=inspect/standstill_status/standstill (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | inspect takes herdId; standstill takes herdId/order args | source-verified |
| Registration entry (exactly one) | tools/livestock/livestock.ts#livestockToolEntries, tools/livestock/registry-livestock-followups.ts | source-verified |
| Availability predicate | livestock domain; M/A/E mutations, * reads | source-verified |
| Handler | manageLivestock followups, advanceHerdDisease (engine/livestock-disease.ts) | source-verified |
| Engine mutation | Read-only status; standstill writes order state | source-verified |
| Scheduler / Night caller | None for reads | source-verified |
| Persisted state and invariants | Herd disease/quarantine/withdrawal/movement seams persisted | source-verified |
| Observation / alert | buildObservation + herdDecisionProjection (engine/observe-alerts.ts) | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Status reads are live and name the next containment action; sale gates now consistent. source-verified.

## Now-fixed items recorded here

- **BF-01 [RESOLVED]** — Outlets processing inventory rather than live herd no longer bypass the standstill gate

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
