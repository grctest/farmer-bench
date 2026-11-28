# Stage 6 — Export meter and power

## Claim under audit

Verify quote/settle agreement and lien block.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_power_export` (alias `settle_power_export`) |
| Registration + availability predicate | diversification.ts:245-359; alias canonical mapping |
| Handler | power-system.ts#creditPowerExportMeter:369 / #powerExportQuoteCents:441 / #settlePowerExport:464 |
| Engine mutation | Export meter and payable/receivable post once |
| Scheduler / Night caller | Market tool invocation |
| Persisted state + invariants | Meter balance; last export settlement stamp |
| Observation / alert | Quote published in result; enabling tools |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | power-system.ts:369,441,464; diversification.ts:245-300; diversified-enterprises.ts:280,816 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Export share 0.5 | diversified-enterprises.ts:280,816 | source-verified | PASS |
| 2 | Caller price/quantity args reported as ignored | diversification.ts:254-258,282 | source-verified | PASS |
| 3 | Lien block guards settlement | diversification.ts:259-270 | source-verified | PASS |
| 4 | Same metered truth for quote and settlement | powerExportQuoteCents + settlePowerExport both read state | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 6 verdict: export sale is caller-proof and once-only.
