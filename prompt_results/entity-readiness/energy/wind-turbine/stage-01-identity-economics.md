# Stage 1 — Identity and economics

## Claim under audit

Verify catalog constants, site cap and status exposure.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status` |
| Registration + availability predicate | diversification.ts:488; operations.ts:996 |
| Handler | diversified-enterprises.ts#energyConversionQuote |
| Engine mutation | Catalog read |
| Scheduler / Night caller | None |
| Persisted state + invariants | ENERGY_ECONOMICS :88; METER_PROFILES :99; MAX_ENERGY_SITES :255 |
| Observation / alert | Status exposes state-derived values |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | diversified-enterprises.ts:87-99,255 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Capital/revenue constants | diversified-enterprises.ts:88 | source-verified | PASS |
| 2 | Meter profile 6 kW/acre, PR 0.35 | diversified-enterprises.ts:99 | source-verified | PASS |
| 3 | Site cap 20 shared | diversified-enterprises.ts:255 | source-verified | PASS |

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

Stage 1 verdict: identity and economics are live.
