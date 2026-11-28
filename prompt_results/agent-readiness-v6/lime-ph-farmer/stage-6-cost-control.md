# Stage 6 — Cost control

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | observe registry; schema: caller-authored budget figures are assumptions | source-verified |
| Reachable | Partially functional | * | source-verified |
| Executed | Partially functional | no single cost tool; Night caller: Night + work-order settlement | source-verified |
| Effective | Partially functional | Soil-test, lime, spreader/machine/operator, fuel/wear and queued-order costs | source-verified |
| Observable and recoverable | Partially functional | Observation only; source symbols: observe registry | source-verified |
| Settled and durable | Partially functional | postLedgerEntry + computeNav; state/invariants: Cash/receivables/NAV | source-verified |
| Repeatable and economical | Partially functional | Costs settle through ledger and work orders; caller-authored budget figures are treated as assumptions, not proof of return. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_field_budget (*) | source-verified |
| Exact schema (aliases / required / alternatives) | caller-authored budget figures are assumptions | source-verified |
| Registration entry (exactly one) | observe registry | source-verified |
| Availability predicate | * | source-verified |
| Handler | no single cost tool | source-verified |
| Engine mutation | Soil-test, lime, spreader/machine/operator, fuel/wear and queued-order costs | source-verified |
| Scheduler / Night caller | Night + work-order settlement | source-verified |
| Persisted state and invariants | Cash/receivables/NAV | source-verified |
| Observation / alert | Observation only | source-verified |
| Ledger / NAV settlement | postLedgerEntry + computeNav | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Costs settle through ledger and work orders; caller-authored budget figures are treated as assumptions, not proof of return. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
