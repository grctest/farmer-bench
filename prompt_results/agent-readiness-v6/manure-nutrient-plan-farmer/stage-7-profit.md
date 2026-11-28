# Stage 7 — Profit

**Stage verdict:** Not verifiable. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Not verifiable | observe registry; schema: read-only reconciliation | source-verified |
| Reachable | Not verifiable | * | source-verified |
| Executed | Not verifiable | no single profit tool; Night caller: Night settlement + harvest settlement | source-verified |
| Effective | Not verifiable | Filing/permit fees, storage overflow fines, haul freight, nutrient value via yield | source-verified |
| Observable and recoverable | Not verifiable | Observation only; source symbols: observe registry | source-verified |
| Settled and durable | Not verifiable | postLedgerEntry + computeNav; state/invariants: Cash/receivables/NAV through computeNav (engine/scoring.ts) | source-verified |
| Repeatable and economical | Not verifiable | Filing fees ($250 initial, $15/AU with $15 min/$500 cap), overflow fines and freight are modeled, but no manure profitability band is published and no fixed-seed run was executed. A repeat storage-application-compost cycle is structurally supported; crossing a year boundary depends on the anniversary day. Technical support and economic viability reported separately; runtime not re-probed. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | terminal NAV reads, get_mmp_status, get_field_status | source-verified |
| Exact schema (aliases / required / alternatives) | read-only reconciliation | source-verified |
| Registration entry (exactly one) | observe registry | source-verified |
| Availability predicate | * | source-verified |
| Handler | no single profit tool | source-verified |
| Engine mutation | Filing/permit fees, storage overflow fines, haul freight, nutrient value via yield | source-verified |
| Scheduler / Night caller | Night settlement + harvest settlement | source-verified |
| Persisted state and invariants | Cash/receivables/NAV through computeNav (engine/scoring.ts) | source-verified |
| Observation / alert | Observation only | source-verified |
| Ledger / NAV settlement | postLedgerEntry + computeNav | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Filing fees ($250 initial, $15/AU with $15 min/$500 cap), overflow fines and freight are modeled, but no manure profitability band is published and no fixed-seed run was executed. A repeat storage-application-compost cycle is structurally supported; crossing a year boundary depends on the anniversary day. Technical support and economic viability reported separately; runtime not re-probed. source-verified.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
