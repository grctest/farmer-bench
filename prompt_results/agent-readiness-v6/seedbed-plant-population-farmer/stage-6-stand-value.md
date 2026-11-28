# Stage 6 — Stand value

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | observe registry; schema: read-only | source-verified |
| Reachable | Partially functional | * | source-verified |
| Executed | Partially functional | growingCropValueCents (engine/crop-valuation.ts), computeNav (engine/scoring.ts); Night caller: Night valuation | source-verified |
| Effective | Partially functional | Values persisted population/seed quality/establishment/stress; queued order not a completed stand | source-verified |
| Observable and recoverable | Partially functional | Observation + NAV; source symbols: observe registry | source-verified |
| Settled and durable | Partially functional | computeNav; state/invariants: Stand factors persisted | source-verified |
| Repeatable and economical | Partially functional | Stand value derives from persisted factors; a queued or proposed order is not valued as a completed stand. Thin-stand comparison is limited by the missing persisted target population (SP-01). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_status, terminal NAV | source-verified |
| Exact schema (aliases / required / alternatives) | read-only | source-verified |
| Registration entry (exactly one) | observe registry | source-verified |
| Availability predicate | * | source-verified |
| Handler | growingCropValueCents (engine/crop-valuation.ts), computeNav (engine/scoring.ts) | source-verified |
| Engine mutation | Values persisted population/seed quality/establishment/stress; queued order not a completed stand | source-verified |
| Scheduler / Night caller | Night valuation | source-verified |
| Persisted state and invariants | Stand factors persisted | source-verified |
| Observation / alert | Observation + NAV | source-verified |
| Ledger / NAV settlement | computeNav | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Stand value derives from persisted factors; a queued or proposed order is not valued as a completed stand. Thin-stand comparison is limited by the missing persisted target population (SP-01). source-verified.

## Findings touching this stage

- **SP-01 [Medium, OPEN]** — Target population is advisory and not observable as an achieved value

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
