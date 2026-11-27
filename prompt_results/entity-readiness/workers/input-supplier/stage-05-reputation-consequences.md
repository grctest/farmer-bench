# Stage 5: Reputation consequences

## Claim under audit

Verify `recordInputSupplierStanding` writes the right key on settle/cancel and later orders read it.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `withSupplierSettlementStanding` (`input-supplier-standing.ts:24-52`) credits once per order using marker `input_supplier_settled:<orderId>`; `input-market.ts:392-411` docks −1 once per cancellation marker. | source-verified | Single writer; two live callers with one-shot markers. |
| Readers at `input-market.ts:622-625` consume the same key on every order. | source-verified | Write→read loop is closed. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Write→read | purchase / cancel tool | registry gated | `recordInputSupplierStanding` writes via `adjustReputation` | order-time synchronous | score + marker persist; `assertReputation` | delta echoed in tool data | ledger posting independent of standing | `input-supplier-standing.ts#withSupplierSettlementStanding`, `input-market.ts:913-925` | source-verified |

## Verdict

**Fully functional (consequences).** Source-verified one-shot write→read loop. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: settle once → +1/+2; re-deliver → +0. Negative: two settlements credit twice; test must fail.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
