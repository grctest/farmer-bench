# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observe.ts#observeToolEntries; schema: ranking takes only crop/remainingGdd/frostRisk; offers take market args | source-verified |
| Reachable | Partially functional | observe domain; * phase | source-verified |
| Executed | Partially functional | rankVarieties/varietiesForCrop (engine/varieties.ts:197); Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only | source-verified |
| Observable and recoverable | Partially functional | buildObservation + fieldDecisionProjection; source symbols: tools/registry/observe.ts#observeToolEntries | source-verified |
| Settled and durable | Partially functional | None; state/invariants: Field + catalog state | source-verified |
| Repeatable and economical | Partially functional | get_variety_ranking does not take a field or market destination (observe.ts:1501-1505) and rankVarieties has no field/destination parameter; the strategy's fit join is agent-side only. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_status (*), get_variety_ranking (*), get_market_offers (*) | source-verified |
| Exact schema (aliases / required / alternatives) | ranking takes only crop/remainingGdd/frostRisk; offers take market args | source-verified |
| Registration entry (exactly one) | tools/registry/observe.ts#observeToolEntries | source-verified |
| Availability predicate | observe domain; * phase | source-verified |
| Handler | rankVarieties/varietiesForCrop (engine/varieties.ts:197) | source-verified |
| Engine mutation | Read-only | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Field + catalog state | source-verified |
| Observation / alert | buildObservation + fieldDecisionProjection | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

get_variety_ranking does not take a field or market destination (observe.ts:1501-1505) and rankVarieties has no field/destination parameter; the strategy's fit join is agent-side only. source-verified.

## Findings touching this stage

- **VS-01 [Medium, OPEN]** — get_variety_ranking cannot consume field stress or market destination

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
