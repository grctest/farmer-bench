# Stage 7 — Profit

**Stage verdict:** Not verifiable. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Not verifiable | observe registry; schema: read-only | source-verified |
| Reachable | Not verifiable | * | source-verified |
| Executed | Not verifiable | no single profit tool; Night caller: Night + harvest settlement | source-verified |
| Effective | Not verifiable | Sufficiency/yield vs spend across a second application cycle | source-verified |
| Observable and recoverable | Not verifiable | Observation only; source symbols: observe registry | source-verified |
| Settled and durable | Not verifiable | postLedgerEntry + computeNav; state/invariants: Cash/receivables/NAV | source-verified |
| Repeatable and economical | Not verifiable | The staleness payback cycle is now within-horizon (LP-01 fixed), but no fixed-seed season was run and the three-season rule still carries an explicit PAYBACK_BEYOND_HORIZON disclosure when requested (soil-grading.ts:366-368). Technical support and economic viability separated; runtime not re-probed. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | terminal NAV reads | source-verified |
| Exact schema (aliases / required / alternatives) | read-only | source-verified |
| Registration entry (exactly one) | observe registry | source-verified |
| Availability predicate | * | source-verified |
| Handler | no single profit tool | source-verified |
| Engine mutation | Sufficiency/yield vs spend across a second application cycle | source-verified |
| Scheduler / Night caller | Night + harvest settlement | source-verified |
| Persisted state and invariants | Cash/receivables/NAV | source-verified |
| Observation / alert | Observation only | source-verified |
| Ledger / NAV settlement | postLedgerEntry + computeNav | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

The staleness payback cycle is now within-horizon (LP-01 fixed), but no fixed-seed season was run and the three-season rule still carries an explicit PAYBACK_BEYOND_HORIZON disclosure when requested (soil-grading.ts:366-368). Technical support and economic viability separated; runtime not re-probed. source-verified.

## Findings touching this stage

- **LP-01 [High, RESOLVED]** — Lime staleness cycle is now reachable inside the 365-day horizon

## Now-fixed items recorded here

- **LP-01 [RESOLVED]** — Lime staleness cycle is now reachable inside the 365-day horizon

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
