# Stage 5 — Early threats

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observability.ts + field-work registry; schema: replant requires failed-stand gating | source-verified |
| Reachable | Partially functional | *; M/A/E mutation | source-verified |
| Executed | Partially functional | createAgronomySystem (engine/agronomy.ts), frostKillFactor/crustingEmergenceLossFraction/replantTriggered (engine/timing-curves.ts); Night caller: Night crop tick | source-verified |
| Effective | Partially functional | Stand loss from frost/crusting; replant feasibility from remaining GDD | source-verified |
| Observable and recoverable | Partially functional | get_replant_advice + notices; source symbols: tools/registry/observability.ts + field-work registry | source-verified |
| Settled and durable | Partially functional | Replant seed cost via ledger; state/invariants: Stand loss persisted | source-verified |
| Repeatable and economical | Partially functional | timing-curves.ts:224-238 retains the deprecated crustingStandFactor wrapper hardcoded to 'loam', but it is now annotated deprecated and live callers in crop-zones.ts pass actual texture; advisory only (SP-03). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_replant_advice, get_field_status, plant_field replant:true, terminate_crop | source-verified |
| Exact schema (aliases / required / alternatives) | replant requires failed-stand gating | source-verified |
| Registration entry (exactly one) | tools/registry/observability.ts + field-work registry | source-verified |
| Availability predicate | *; M/A/E mutation | source-verified |
| Handler | createAgronomySystem (engine/agronomy.ts), frostKillFactor/crustingEmergenceLossFraction/replantTriggered (engine/timing-curves.ts) | source-verified |
| Engine mutation | Stand loss from frost/crusting; replant feasibility from remaining GDD | source-verified |
| Scheduler / Night caller | Night crop tick | source-verified |
| Persisted state and invariants | Stand loss persisted | source-verified |
| Observation / alert | get_replant_advice + notices | source-verified |
| Ledger / NAV settlement | Replant seed cost via ledger | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

timing-curves.ts:224-238 retains the deprecated crustingStandFactor wrapper hardcoded to 'loam', but it is now annotated deprecated and live callers in crop-zones.ts pass actual texture; advisory only (SP-03). source-verified.

## Findings touching this stage

- **SP-03 [Low, RESOLVED]** — Legacy loam crusting wrapper is now annotated deprecated

## Now-fixed items recorded here

- **SP-03 [RESOLVED]** — Legacy loam crusting wrapper is now annotated deprecated

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
