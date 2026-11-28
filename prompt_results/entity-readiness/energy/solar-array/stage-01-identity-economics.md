# Stage 1 — Identity and economics

## Claim under audit

Verify ENERGY_TECHNOLOGIES/ECONOMICS/METER_PROFILES and MAX_ENERGY_SITES = 20.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status` |
| Registration + availability predicate | diversification.ts:488; operations.ts:996 |
| Handler | diversified-enterprises.ts#energyConversionQuote / catalog constants |
| Engine mutation | Catalog read; no mutation |
| Scheduler / Night caller | None |
| Persisted state + invariants | ENERGY_ECONOMICS :87-88; METER_PROFILES :98-99; MAX_ENERGY_SITES :255 |
| Observation / alert | Status tools expose state-derived values |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | diversified-enterprises.ts:87-99,255,264-266,280 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Capital/revenue constants | diversified-enterprises.ts:87 | source-verified | PASS |
| 2 | Meter profile 12 kW/acre, PR 0.8 | diversified-enterprises.ts:98 | source-verified | PASS |
| 3 | Site cap 20 | diversified-enterprises.ts:255 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 1 verdict: identity and economics are fully catalog-backed.
