# Stage 2 — Ranking

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/observe.ts#observeToolEntries; schema: crop required; GDD/frost numeric | source-verified |
| Reachable | Partially functional | observe domain; * | source-verified |
| Executed | Partially functional | rankVarieties (engine/varieties.ts:197), rankVarietiesCanonical (:278); Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only advisory output | source-verified |
| Observable and recoverable | Partially functional | Observation only; source symbols: tools/registry/observe.ts#observeToolEntries | source-verified |
| Settled and durable | Partially functional | None; state/invariants: No persisted ranking decision | source-verified |
| Repeatable and economical | Partially functional | Maturity/cold-risk tradeoffs are computed, but per-field stress (soil class/compaction/stone) and market price are never consumed; no ranking decision is persisted. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_variety_ranking with crop/cropId/crop_id, remainingGdd, frostRisk | source-verified |
| Exact schema (aliases / required / alternatives) | crop required; GDD/frost numeric | source-verified |
| Registration entry (exactly one) | tools/registry/observe.ts#observeToolEntries | source-verified |
| Availability predicate | observe domain; * | source-verified |
| Handler | rankVarieties (engine/varieties.ts:197), rankVarietiesCanonical (:278) | source-verified |
| Engine mutation | Read-only advisory output | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | No persisted ranking decision | source-verified |
| Observation / alert | Observation only | source-verified |
| Ledger / NAV settlement | None | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Maturity/cold-risk tradeoffs are computed, but per-field stress (soil class/compaction/stone) and market price are never consumed; no ranking decision is persisted. source-verified.

## Findings touching this stage

- **VS-01 [Medium, OPEN]** — get_variety_ranking cannot consume field stress or market destination

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
