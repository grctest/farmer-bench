# Stage 9 — Failure modes and recovery

## Claim under audit

Verify specific non-destructive rejections.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` |
| Registration + availability predicate | tool registry orders 131/132/132.4 |
| Handler | diversified-enterprises.ts:571-602,765-773; diversification.ts:254-270 |
| Engine mutation | Rejections return unchanged state |
| Scheduler / Night caller | Tool invocations |
| Persisted state + invariants | No cash minted |
| Observation / alert | Codes + enablingTool |
| Ledger / NAV settlement | No ledger postings |
| Exact source symbols | diversified-enterprises.ts:571-602,765-773; diversification.ts:259-270 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | FIELD_HAS_CROP + enabling tool | diversified-enterprises.ts:571-577 | source-verified | PASS |
| 2 | Cap/funds guards | diversified-enterprises.ts:582-602 | source-verified | PASS |
| 3 | ALREADY_SETTLED pays nothing | diversified-enterprises.ts:765-773 | source-verified | PASS |
| 4 | Caller kWh ignored | diversification.ts:211-227 | source-verified | PASS |
| 5 | Storm damage discharge | structure condition events | source-verified | PARTIAL — WI-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | WI-01 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **WI-01 (Medium, open)** — Decommission liability has no discharge seam (shared with solar)

## Stage verdict

Stage 9 verdict: fail-closed; decommission discharge absent.
